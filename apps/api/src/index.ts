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

const applied = await runMigrations();
await configureApp(app);

if (applied.length) app.log.warn(`Applied migrations: ${applied.join(', ')}`);

await app.listen({ port: env.port, host: '127.0.0.1' });

const shutdown = async () => {
  await app.close();
  await closeDatabase();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
