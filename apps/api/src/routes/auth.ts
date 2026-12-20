import { randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { loginSchema, registerSchema } from '@playverse/shared';
import { hashPassword, verifyPassword } from '../auth/password.js';
import {
  clearSessionCookie,
  createSession,
  destroySession,
  getSessionUser,
  setSessionCookie,
  toSessionUser,
} from '../auth/session.js';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { env } from '../env.js';
import { HttpError } from '../lib/errors.js';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';
const GOOGLE_STATE_COOKIE = 'pv_google_state';

interface GoogleUserInfo {
  sub: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
}

async function exchangeGoogleCode(code: string): Promise<string> {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.googleClientId,
      client_secret: env.googleClientSecret,
      redirect_uri: env.googleRedirectUri,
      grant_type: 'authorization_code',
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Google token exchange failed (${response.status}).`);
  const tokens = (await response.json()) as { access_token?: string };
  if (!tokens.access_token) throw new Error('Google token exchange returned no access token.');
  return tokens.access_token;
}

async function fetchGoogleUserInfo(accessToken: string): Promise<GoogleUserInfo> {
  const response = await fetch(GOOGLE_USERINFO_URL, {
    headers: { authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Google userinfo failed (${response.status}).`);
  return (await response.json()) as GoogleUserInfo;
}

export async function authRoutes(app: FastifyInstance) {
  app.post(
    '/register',
    { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const input = registerSchema.parse(request.body);
      const email = input.email.toLowerCase();

      const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
      if (existing.length > 0) {
        throw new HttpError(409, 'An account with that email already exists.');
      }

      const user = (
        await db
          .insert(users)
          .values({
            id: crypto.randomUUID(),
            email,
            displayName: input.displayName,
            passwordHash: await hashPassword(input.password),
          })
          .returning()
      )[0]!;

      setSessionCookie(reply, await createSession(user.id));
      return reply.status(201).send({ user: toSessionUser(user) });
    },
  );

  app.post(
    '/login',
    { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
    async (request, reply) => {
      const input = loginSchema.parse(request.body);
      const user = (
        await db.select().from(users).where(eq(users.email, input.email.toLowerCase())).limit(1)
      )[0];

      if (!user || !(await verifyPassword(user.passwordHash, input.password))) {
        throw new HttpError(401, 'Email or password is incorrect.');
      }

      setSessionCookie(reply, await createSession(user.id));
      return { user: toSessionUser(user) };
    },
  );

  app.post('/logout', async (request, reply) => {
    await destroySession(request);
    clearSessionCookie(reply);
    return { ok: true };
  });

  app.get('/me', async (request) => {
    const user = await getSessionUser(request);
    return { user: user ? toSessionUser(user) : null };
  });

  /* ---------------------------------------------------------------- */
  /* Google sign-in (OAuth 2.0 authorization code flow)               */
  /* ---------------------------------------------------------------- */

  app.get('/google/status', async () => ({ enabled: env.googleEnabled }));

  app.get('/google', async (request, reply) => {
    const fail = (message: string) =>
      reply.redirect(`${env.webOrigin}/login?error=${encodeURIComponent(message)}`);

    if (!env.googleEnabled) return fail('Google sign-in is not configured yet.');

    const state = randomBytes(24).toString('base64url');
    reply.setCookie(GOOGLE_STATE_COOKIE, state, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: env.isProduction,
      signed: true,
      maxAge: 600,
    });

    const params = new URLSearchParams({
      client_id: env.googleClientId,
      redirect_uri: env.googleRedirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });
    return reply.redirect(`${GOOGLE_AUTH_URL}?${params.toString()}`);
  });

  app.get('/google/callback', async (request, reply) => {
    const fail = (message: string) =>
      reply.redirect(`${env.webOrigin}/login?error=${encodeURIComponent(message)}`);
    const query = request.query as { code?: string; state?: string; error?: string };
    const rawState = request.cookies[GOOGLE_STATE_COOKIE];
    const unsigned = rawState ? request.unsignCookie(rawState) : null;
    reply.clearCookie(GOOGLE_STATE_COOKIE, { path: '/' });

    if (query.error) return fail('Google sign-in was cancelled.');
    if (!env.googleEnabled) return fail('Google sign-in is not configured yet.');
    if (!query.code || !query.state || !unsigned?.valid || unsigned.value !== query.state) {
      return fail('Google sign-in could not be verified. Please try again.');
    }

    let info: GoogleUserInfo;
    try {
      info = await fetchGoogleUserInfo(await exchangeGoogleCode(query.code));
    } catch (error) {
      request.log.warn({ err: error }, 'Google sign-in failed');
      return fail('Google sign-in failed. Please try again.');
    }

    if (!info.sub || !info.email) return fail('Google did not share an email address.');
    const email = info.email.toLowerCase();
    const verified = info.email_verified !== false;

    const byGoogle = (
      await db.select().from(users).where(eq(users.googleSub, info.sub)).limit(1)
    )[0];
    let user = byGoogle;

    if (!user && verified) {
      const byEmail = (
        await db.select().from(users).where(eq(users.email, email)).limit(1)
      )[0];
      if (byEmail) {
        if (byEmail.googleSub && byEmail.googleSub !== info.sub) {
          return fail('That email is already linked to another Google account.');
        }
        user = (
          await db
            .update(users)
            .set({ googleSub: info.sub, avatarUrl: byEmail.avatarUrl ?? info.picture ?? null })
            .where(eq(users.id, byEmail.id))
            .returning()
        )[0];
      }
    }

    if (!user) {
      user = (
        await db
          .insert(users)
          .values({
            id: crypto.randomUUID(),
            email,
            displayName: info.name?.trim() || email.split('@')[0] || 'Player',
            passwordHash: await hashPassword(randomBytes(32).toString('base64url')),
            avatarUrl: info.picture ?? null,
            googleSub: info.sub,
          })
          .returning()
      )[0]!;
    }

    setSessionCookie(reply, await createSession(user.id));
    return reply.redirect(env.webOrigin);
  });
}
