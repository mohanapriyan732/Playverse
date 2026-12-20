-- PLAYVERSE initial schema
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS games (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  normalized_title text NOT NULL,
  steam_app_id integer,
  source text NOT NULL DEFAULT 'manual',
  description text,
  cover_url text,
  hero_url text,
  logo_url text,
  screenshots jsonb NOT NULL DEFAULT '[]'::jsonb,
  trailer_url text,
  developer text,
  publisher text,
  release_date text,
  genres jsonb NOT NULL DEFAULT '[]'::jsonb,
  platforms jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'backlog',
  playtime_hours numeric(8,1),
  rating numeric(3,1),
  completion_date date,
  difficulty text,
  ng_plus_count integer NOT NULL DEFAULT 0,
  notes text,
  favorite boolean NOT NULL DEFAULT false,
  asset_source text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS games_user_title_unique ON games(user_id, normalized_title);
CREATE UNIQUE INDEX IF NOT EXISTS games_user_steam_unique ON games(user_id, steam_app_id) WHERE steam_app_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS games_user_status_idx ON games(user_id, status);

CREATE TABLE IF NOT EXISTS news_articles (
  id uuid PRIMARY KEY,
  external_id text NOT NULL UNIQUE,
  title text NOT NULL,
  url text NOT NULL,
  image_url text,
  source text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  summary text,
  published_at timestamptz NOT NULL,
  related_game_title text,
  steam_app_id integer,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS news_published_idx ON news_articles(published_at);

CREATE TABLE IF NOT EXISTS news_bookmarks (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  article_id uuid NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, article_id)
);
