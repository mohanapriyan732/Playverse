-- Grand Theft Auto VI has no Steam listing. Attach Rockstar's official
-- GTA VI key art only where no artwork exists, preserving any user choice.
UPDATE games
SET
  cover_url = 'https://www.rockstargames.com/VI/_next/static/media/meta.0t8ty~nlmxq2s.jpg?F4FJbw2R5zU8m64tFK9Tz',
  hero_url = 'https://www.rockstargames.com/VI/_next/static/media/meta.0t8ty~nlmxq2s.jpg?F4FJbw2R5zU8m64tFK9Tz',
  asset_source = 'Rockstar Games official GTA VI artwork (rockstargames.com/VI), retrieved 2026-12-20'
WHERE normalized_title = 'grand theft auto vi'
  AND cover_url IS NULL;
