import Fastify from 'fastify';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { ZodError } from 'zod';
import { env } from './env.js';
import { HttpError } from './lib/errors.js';
import { authRoutes } from './routes/auth.js';
import { animeRoutes } from './routes/anime.js';
import { catalogRoutes } from './routes/catalog.js';
import { dashboardRoutes } from './routes/dashboard.js';
import { gameRoutes } from './routes/games.js';
import { mangaRoutes } from './routes/manga.js';
import { mediaRoutes } from './routes/media.js';
import { newsRoutes } from './routes/news.js';
import { settingsRoutes } from './routes/settings.js';

export async function buildApp() {
  const app = Fastify({
    logger: { level: env.isProduction ? 'info' : 'warn' },
    trustProxy: true,
  });

  await app.register(cookie, { secret: env.sessionSecret });
  await app.register(cors, { origin: env.webOrigin, credentials: true });
  await app.register(rateLimit, {
    max: 240,
    timeWindow: '1 minute',
    errorResponseBuilder: () => ({ error: 'Too many requests. Slow down and try again shortly.' }),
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
