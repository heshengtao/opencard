-- Player career statistics & manual/exit cloud save (1 row per OAuth user).
-- Note: Do NOT wrap in explicit transactions; Cloudflare D1 executes each migration inside one.

CREATE TABLE IF NOT EXISTS player_profiles (
  identity_key TEXT PRIMARY KEY,
  auth_type TEXT NOT NULL CHECK (auth_type IN ('github', 'google')),
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  total_runs INTEGER NOT NULL DEFAULT 0,
  victories INTEGER NOT NULL DEFAULT 0,
  standard_clears INTEGER NOT NULL DEFAULT 0,
  daily_clears INTEGER NOT NULL DEFAULT 0,
  endless_clears INTEGER NOT NULL DEFAULT 0,
  endless_best_loop INTEGER NOT NULL DEFAULT 0,
  enemies_defeated INTEGER NOT NULL DEFAULT 0,
  elites_defeated INTEGER NOT NULL DEFAULT 0,
  bosses_defeated INTEGER NOT NULL DEFAULT 0,
  gold_earned INTEGER NOT NULL DEFAULT 0,
  cards_acquired INTEGER NOT NULL DEFAULT 0,
  cards_played INTEGER NOT NULL DEFAULT 0,
  turns_played INTEGER NOT NULL DEFAULT 0,
  damage_dealt INTEGER NOT NULL DEFAULT 0,
  last_run_id TEXT,
  cloud_save_json TEXT,
  cloud_save_summary_json TEXT,
  cloud_save_updated_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_player_profiles_updated
  ON player_profiles (updated_at DESC);
