-- Use the high-resolution Steam library hero for records that hold Steam artwork.
UPDATE games
SET hero_url = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || steam_app_id || '/library_hero.jpg'
WHERE steam_app_id IS NOT NULL
  AND hero_url IS DISTINCT FROM 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/' || steam_app_id || '/library_hero.jpg';
