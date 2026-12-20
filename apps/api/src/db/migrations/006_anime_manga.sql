-- Anime and manga collections, kept fully separate from games.

CREATE TABLE IF NOT EXISTS anime (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  normalized_title text NOT NULL,
  provider text,
  provider_id text,
  cover_url text,
  banner_url text,
  description text,
  genres jsonb NOT NULL DEFAULT '[]'::jsonb,
  format text,
  release_year integer,
  studio text,
  episodes_total integer,
  episodes_watched integer NOT NULL DEFAULT 0,
  seasons integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'plan',
  start_date date,
  completion_date date,
  rating numeric(3,1),
  rewatch_count integer NOT NULL DEFAULT 0,
  favorite boolean NOT NULL DEFAULT false,
  notes text,
  trailer_url text,
  needs_review boolean NOT NULL DEFAULT false,
  asset_source text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS anime_user_title_unique ON anime(user_id, normalized_title);
CREATE UNIQUE INDEX IF NOT EXISTS anime_user_provider_unique ON anime(user_id, provider, provider_id) WHERE provider_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS anime_user_status_idx ON anime(user_id, status);

CREATE TABLE IF NOT EXISTS manga (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  normalized_title text NOT NULL,
  provider text,
  provider_id text,
  cover_url text,
  banner_url text,
  description text,
  genres jsonb NOT NULL DEFAULT '[]'::jsonb,
  author text,
  artist text,
  publication_status text,
  release_year integer,
  chapters_total integer,
  chapters_read integer NOT NULL DEFAULT 0,
  volumes integer,
  status text NOT NULL DEFAULT 'plan',
  start_date date,
  completion_date date,
  rating numeric(3,1),
  favorite boolean NOT NULL DEFAULT false,
  notes text,
  needs_review boolean NOT NULL DEFAULT false,
  asset_source text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS manga_user_title_unique ON manga(user_id, normalized_title);
CREATE UNIQUE INDEX IF NOT EXISTS manga_user_provider_unique ON manga(user_id, provider, provider_id) WHERE provider_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS manga_user_status_idx ON manga(user_id, status);

CREATE TABLE IF NOT EXISTS media_links (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  anime_id uuid REFERENCES anime(id) ON DELETE CASCADE,
  manga_id uuid REFERENCES manga(id) ON DELETE CASCADE,
  relation text NOT NULL DEFAULT 'adaptation',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS media_links_unique ON media_links(anime_id, manga_id) WHERE anime_id IS NOT NULL AND manga_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS metadata_cache (
  id uuid PRIMARY KEY,
  provider text NOT NULL,
  media_type text NOT NULL,
  provider_id text NOT NULL,
  payload jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS metadata_cache_unique ON metadata_cache(provider, media_type, provider_id);

-- Transmission now carries both gaming and anime stories.
ALTER TABLE news_articles ADD COLUMN IF NOT EXISTS media_type text NOT NULL DEFAULT 'gaming';
CREATE INDEX IF NOT EXISTS news_media_type_idx ON news_articles(media_type);
