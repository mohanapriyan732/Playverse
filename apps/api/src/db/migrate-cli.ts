import { closeDatabase } from './index.js';
import { runMigrations } from './migrator.js';

const applied = await runMigrations();
console.log(
  applied.length
    ? `Applied migrations: ${applied.join(', ')}`
    : 'Database is up to date.',
);
await closeDatabase();
