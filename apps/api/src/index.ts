import Fastify from 'fastify';
import { configureApp } from './create-app.js';
import { closeDatabase } from './db/index.js';
import { runMigrations } from './db/migrator.js';
import { env } from './env.js';

// Vercel's Fastify preset requires this entry file to import fastify itself.
const app = Fastify({
  logger: { level: env.isProduction ? 'info' : 'warn' },
  trustProxy: true,
});

// Migrations are a deploy-time step for hosted databases (npm run db:migrate).
// Locally the embedded database migrates itself on boot.
if (!env.isHosted) {
  const applied = await runMigrations();
  if (applied.length) app.log.warn(`Applied migrations: ${applied.join(', ')}`);
}

await configureApp(app);

// Same shape as Vercel's Fastify example: call listen without blocking the
// module on top-level await.
app.listen({ port: env.port, host: '127.0.0.1' }).catch((error) => {
  app.log.error(error);
  process.exit(1);
});

const shutdown = async () => {
  await app.close();
  await closeDatabase();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
