CREATE TABLE IF NOT EXISTS coop_public_rooms (
  room_code TEXT PRIMARY KEY,
  host_name TEXT NOT NULL,
  player_count INTEGER NOT NULL DEFAULT 1,
  max_players INTEGER NOT NULL DEFAULT 4,
  phase TEXT NOT NULL DEFAULT 'staging',
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_coop_public_rooms_updated
  ON coop_public_rooms (phase, updated_at DESC);
