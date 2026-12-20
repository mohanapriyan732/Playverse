-- Resident Evil Requiem has no library portrait cover on the Steam CDN yet.
-- Use its working library hero as the cover instead of a broken image.
UPDATE games
SET cover_url = hero_url
WHERE normalized_title = 'resident evil requiem'
  AND hero_url IS NOT NULL
  AND (cover_url IS NULL OR cover_url LIKE '%library_600x900.jpg');
