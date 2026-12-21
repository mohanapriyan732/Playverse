import { createHash, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  clearSessionCookie,
  createSession,
  destroySession,
  getSessionUser,
  setSessionCookie,
} from '../auth/session.js';
import { env } from '../env.js';
import { HttpError } from '../lib/errors.js';
import { getProfile, toProfile } from '../profile.js';

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Constant-time comparison of the submitted password with the owner secret. */
function passwordMatches(candidate: string): boolean {
  if (!env.ownerPassword) return false;
  const submitted = digest(candidate);
  const expected = digest(env.ownerPassword);
  return submitted.length === expected.length && timingSafeEqual(submitted, expected);
}

export async function authRoutes(app: FastifyInstance) {
  app.get('/status', async () => ({
    configured: Boolean(env.ownerPassword),
    hosted: env.isHosted,
  }));

  app.post(
    '/login',
    { config: { rateLimit: { max: 8, timeWindow: '1 minute' } } },
    async (request, reply) => {
      if (!env.ownerPassword) {
        throw new HttpError(503, 'Owner password is not configured. Set OWNER_PASSWORD.');
      }
      const input = loginSchema.parse(request.body);
      const profile = await getProfile();
      const emailMatches = input.email.toLowerCase() === profile.email.toLowerCase();
      const passwordOk = passwordMatches(input.password);
      if (!emailMatches || !passwordOk) {
        throw new HttpError(401, 'Email or password is incorrect.');
      }
      setSessionCookie(reply, await createSession(profile.id));
      return { profile: toProfile(profile) };
    },
  );

  app.post('/logout', async (request, reply) => {
    await destroySession(request);
    clearSessionCookie(reply);
    return { ok: true };
  });

  app.get('/me', async (request) => {
    const user = await getSessionUser(request);
    return { profile: user ? toProfile(user) : null };
  });
}
