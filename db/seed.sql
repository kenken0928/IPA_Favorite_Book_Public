INSERT INTO beers (
  id, name, brewery, style, thumb_key, main_key,
  bitterness_rating, overall_rating, aroma_tags, memo,
  drank_date, place, is_public, is_gacha_enabled, created_at, updated_at
) VALUES (
  'sample-ipa-001',
  'Sunset Haze IPA',
  'Open Brew Lab',
  'Hazy IPA',
  'sample-ipa-001-thumb.webp',
  'sample-ipa-001-main.webp',
  3,
  4,
  'citrus,tropical,juicy',
  '最初の動作確認用サンプルデータ',
  '2026-04-18',
  'Tokyo',
  1,
  1,
  '2026-04-18T00:00:00.000Z',
  '2026-04-18T00:00:00.000Z'
);
