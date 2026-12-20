import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { env } from '../env.js';
import * as schema from './schema.js';

fs.mkdirSync(env.dataDir, { recursive: true });

/**
 * Embedded PostgreSQL (PGlite) for local development.
 * The SQL dialect and Drizzle migrations are standard PostgreSQL, so a real
 * server can be used later without changing application code.
 */
export const pglite = new PGlite(path.join(env.dataDir, 'playverse-db'));

export const db = drizzle(pglite, { schema });

export type Database = typeof db;
export { schema };
