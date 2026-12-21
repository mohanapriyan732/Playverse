import type { FastifyInstance } from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { ZodError } from 'zod';
import { requireSession } from './auth/session.js';
import { env } from './env.js';
import { HttpError } from './lib/errors.js';
import { animeRoutes } from './routes/anime.js';
import { authRoutes } from './routes/auth.js';
import { catalogRoutes } from './routes/catalog.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { gameRoutes } from './routes/games.js';
import { mangaRoutes } from './routes/manga.js';
import { mediaRoutes } from './routes/media.js';
import { newsRoutes } from './routes/news.js';
import { profileRoutes } from './routes/profile.js';
import { settingsRoutes } from './routes/settings.js';

export async function configureApp(app: FastifyInstance): Promise<FastifyInstance> {
  await app.register(cookie, { secret: env.sessionSecret });
  await app.register(cors, {
    origin: env.webOrigin,
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });
  await app.register(rateLimit, {
    max: 240,
    timeWindow: '1 minute',
    // request.ip can be undefined for torn-down or proxied requests; never crash on it.
    keyGenerator: (request) => request.ip || request.socket?.remoteAddress || 'unknown',
    errorResponseBuilder: () => ({ error: 'Too many requests. Slow down and try again shortly.' }),
  });

  // Single-owner gate: every /api route except health and auth needs a session.
  app.addHook('onRequest', async (request) => {
    const pathname = (request.raw.url ?? '').split('?')[0] ?? '';
    if (!pathname.startsWith('/api/')) return;

    // Simple CSRF guard for state-changing requests from other origins.
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      const origin = request.headers.origin;
      if (origin && origin !== env.webOrigin) {
        throw new HttpError(403, 'Origin not allowed.');
      }
    }

    if (pathname === '/api/health' || pathname.startsWith('/api/auth/')) return;
    await requireSession(request);
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof HttpError) {
      return reply.status(error.status).send({ error: error.message, details: error.details });
    }
    if (error instanceof ZodError) {
      return reply.status(400).send({ error: 'Invalid request.', details: error.flatten() });
    }
    if ((error as { statusCode?: number }).statusCode === 429) {
      return reply.status(429).send({ error: 'Too many requests. Slow down and try again shortly.' });
    }
    request.log.error({ err: error }, 'Unhandled request error');
    return reply.status(500).send({ error: 'Something went wrong on our side. Please try again.' });
  });

  app.get('/api/health', async () => ({ ok: true, service: 'playverse-api' }));

  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(profileRoutes, { prefix: '/api/profile' });
  await app.register(dashboardRoutes, { prefix: '/api/dashboard' });
  await app.register(gameRoutes, { prefix: '/api/games' });
  await app.register(animeRoutes, { prefix: '/api/anime' });
  await app.register(mangaRoutes, { prefix: '/api/manga' });
  await app.register(mediaRoutes, { prefix: '/api/media' });
  await app.register(catalogRoutes, { prefix: '/api/catalog' });
  await app.register(newsRoutes, { prefix: '/api/news' });
  await app.register(settingsRoutes, { prefix: '/api/settings' });

  return app;
}
