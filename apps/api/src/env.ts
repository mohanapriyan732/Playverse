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
const googleClientId = process.env.GOOGLE_CLIENT_ID ?? '';
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET ?? '';

export const env = {
  port,
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  sessionSecret: process.env.SESSION_SECRET ?? 'dev-only-insecure-secret-change-me',
  dataDir: process.env.DATA_DIR ?? path.join(apiRoot, '.data'),
  isProduction: process.env.NODE_ENV === 'production',
  googleClientId,
  googleClientSecret,
  googleRedirectUri:
    process.env.GOOGLE_REDIRECT_URI ?? `http://localhost:${port}/api/auth/google/callback`,
  googleEnabled: Boolean(googleClientId && googleClientSecret),
};

if (env.isProduction && env.sessionSecret.startsWith('dev-only')) {
  throw new Error('SESSION_SECRET must be set in production.');
}
