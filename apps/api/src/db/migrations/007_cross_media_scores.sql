-- Cross-media updates: external scores, player-logged journey totals and
-- completed-anime progress.

ALTER TABLE games ADD COLUMN IF NOT EXISTS external_score numeric(5,1);
ALTER TABLE games ADD COLUMN IF NOT EXISTS external_score_source text;

ALTER TABLE anime ADD COLUMN IF NOT EXISTS external_score numeric(5,1);
ALTER TABLE anime ADD COLUMN IF NOT EXISTS external_score_source text;

ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS anime_hours_logged numeric(8,1);
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS game_hours_logged numeric(8,1);
ALTER TABLE user_settings ADD COLUMN IF NOT EXISTS game_hours_estimated boolean NOT NULL DEFAULT true;

-- Player-supplied journey totals (not inferred from ownership).
UPDATE user_settings
SET anime_hours_logged = 2650,
    game_hours_logged = 516,
    game_hours_estimated = true,
    updated_at = now()
WHERE anime_hours_logged IS NULL
  AND game_hours_logged IS NULL;

-- Completed anime have watched their full known episode count.
UPDATE anime
SET episodes_watched = episodes_total,
    updated_at = now()
WHERE status = 'completed'
  AND episodes_total IS NOT NULL
  AND episodes_watched <> episodes_total;
