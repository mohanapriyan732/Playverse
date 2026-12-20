import { buildApp } from './app.js';
import { pglite } from './db/index.js';
import { runMigrations } from './db/migrator.js';
import { env } from './env.js';

const applied = await runMigrations();
const app = await buildApp();

if (applied.length) app.log.warn(`Applied migrations: ${applied.join(', ')}`);

await app.listen({ port: env.port, host: '127.0.0.1' });

const shutdown = async () => {
  await app.close();
  await pglite.close();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
