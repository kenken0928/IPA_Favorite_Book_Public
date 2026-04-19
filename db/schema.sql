PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS beers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  brewery TEXT,
  style TEXT,
  thumb_key TEXT NOT NULL,
  main_key TEXT NOT NULL,
  bitterness_rating INTEGER,
  overall_rating INTEGER,
  aroma_tags TEXT,
  memo TEXT,
  drank_date TEXT,
  place TEXT,
  is_public INTEGER NOT NULL DEFAULT 1,
  is_gacha_enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (bitterness_rating IS NULL OR bitterness_rating BETWEEN 1 AND 5),
  CHECK (overall_rating IS NULL OR overall_rating BETWEEN 1 AND 5),
  CHECK (is_public IN (0, 1)),
  CHECK (is_gacha_enabled IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_beers_public_updated
  ON beers (is_public, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_beers_public_gacha
  ON beers (is_public, is_gacha_enabled);

CREATE INDEX IF NOT EXISTS idx_beers_name
  ON beers (name);

CREATE INDEX IF NOT EXISTS idx_beers_brewery
  ON beers (brewery);

CREATE INDEX IF NOT EXISTS idx_beers_style
  ON beers (style);
