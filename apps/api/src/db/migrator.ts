import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pglite } from './index.js';

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

/**
 * Applies every pending SQL migration exactly once, each inside a
 * transaction, and records it in schema_migrations.
 */
export async function runMigrations(): Promise<string[]> {
  await pglite.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  const applied: string[] = [];
  const files = fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of files) {
    const existing = await pglite.query<{ id: string }>(
      'SELECT id FROM schema_migrations WHERE id = $1',
      [file],
    );
    if (existing.rows.length > 0) continue;

    const sqlText = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    await pglite.transaction(async (tx) => {
      await tx.exec(sqlText);
      await tx.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
    });
    applied.push(file);
  }

  return applied;
}
