import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(here, '..');
const repoRoot = path.resolve(apiRoot, '../..');

// Load the repo-level .env first, then an optional api-local override.
dotenv.config({ path: path.join(repoRoot, '.env') });
dotenv.config({ path: path.join(apiRoot, '.env'), override: true });

const port = Number(process.env.PORT ?? 8787);
const databaseUrl = (process.env.DATABASE_URL ?? '').trim();

export const env = {
  port,
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  dataDir: process.env.DATA_DIR ?? path.join(apiRoot, '.data'),
  isProduction: process.env.NODE_ENV === 'production',
  sessionSecret: process.env.SESSION_SECRET ?? 'dev-only-insecure-secret-change-me',
  /** Hosted PostgreSQL (Supabase). When empty, local PGlite is used. */
  databaseUrl,
  isHosted: databaseUrl.length > 0,
  /** Single-owner password. Set it in .env locally and in Vercel secrets. */
  ownerPassword: process.env.OWNER_PASSWORD ?? '',
};

if (env.isProduction && env.sessionSecret.startsWith('dev-only')) {
  throw new Error('SESSION_SECRET must be set in production.');
}
