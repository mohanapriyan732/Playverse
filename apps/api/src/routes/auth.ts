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
import { HttpError } from '../lib/errors.js';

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
}
