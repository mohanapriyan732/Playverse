-- Google sign-in: link an external Google account to a Playverse user.
-- password_hash stays NOT NULL: Google-only accounts store an unusable random hash.

ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub text;

CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_unique
  ON users (google_sub)
  WHERE google_sub IS NOT NULL;
