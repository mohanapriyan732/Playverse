import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../env.js';
import { pglite, pool } from './index.js';

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');

function migrationFiles(): string[] {
  return fs
    .readdirSync(migrationsDir)
    .filter((file) => file.endsWith('.sql'))
    .sort();
}

async function runHostedMigrations(files: string[]): Promise<string[]> {
  const client = await pool!.connect();
  const applied: string[] = [];
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id text PRIMARY KEY,
        applied_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    const existing = await client.query<{ id: string }>('SELECT id FROM schema_migrations');
    const done = new Set(existing.rows.map((row) => row.id));

    for (const file of files) {
      if (done.has(file)) continue;
      const sqlText = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sqlText);
        await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
        await client.query('COMMIT');
        applied.push(file);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    client.release();
  }
  return applied;
}

async function runEmbeddedMigrations(files: string[]): Promise<string[]> {
  const database = pglite!;
  await database.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  const applied: string[] = [];
  for (const file of files) {
    const existing = await database.query<{ id: string }>(
      'SELECT id FROM schema_migrations WHERE id = $1',
      [file],
    );
    if (existing.rows.length > 0) continue;

    const sqlText = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    await database.transaction(async (tx) => {
      await tx.exec(sqlText);
      await tx.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
    });
    applied.push(file);
  }
  return applied;
}

/**
 * Applies every pending SQL migration exactly once, each inside a
 * transaction, and records it in schema_migrations.
 */
export async function runMigrations(): Promise<string[]> {
  const files = migrationFiles();
  return env.isHosted ? runHostedMigrations(files) : runEmbeddedMigrations(files);
}
