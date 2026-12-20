-- Seasonal atmosphere preferences, stored per user.
CREATE TABLE IF NOT EXISTS user_settings (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  season_mode text NOT NULL DEFAULT 'auto',
  season_override text,
  effects_enabled boolean NOT NULL DEFAULT true,
  intensity text NOT NULL DEFAULT 'medium',
  region_profile text NOT NULL DEFAULT 'northern',
  month_map jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
