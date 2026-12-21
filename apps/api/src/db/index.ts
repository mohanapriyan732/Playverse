import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { env } from '../env.js';
import * as schema from './schema.js';

/**
 * Two database modes, one query surface:
 *  - DATABASE_URL set: hosted PostgreSQL (Supabase) through a pooled pg client.
 *  - otherwise: embedded PGlite for local development.
 * Both speak standard PostgreSQL, so routes and Drizzle queries are identical.
 */
const pglite: PGlite | null = env.isHosted
  ? null
  : (() => {
      fs.mkdirSync(env.dataDir, { recursive: true });
      return new PGlite(path.join(env.dataDir, 'playverse-db'));
    })();

const pool: Pool | null = env.isHosted
  ? new Pool({
      connectionString: env.databaseUrl,
      max: Number(process.env.DATABASE_POOL_MAX ?? 5),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
      // A stalled connection or query must fail instead of hanging the function.
      statement_timeout: 20_000,
      query_timeout: 20_000,
      // Supabase terminates TLS with a chain Node does not trust by default.
      ssl: { rejectUnauthorized: false },
    })
  : null;

export { pglite, pool };

export const db = (
  env.isHosted
    ? drizzlePg(pool!, { schema })
    : drizzlePglite(pglite!, { schema })
) as unknown as NodePgDatabase<typeof schema>;

export async function closeDatabase(): Promise<void> {
  await pglite?.close();
  await pool?.end();
}

export type Database = typeof db;
export { schema };
