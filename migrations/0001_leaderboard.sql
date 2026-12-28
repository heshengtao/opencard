CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  board_key TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('daily', 'endless')),
  daily_date TEXT,
  identity_key TEXT NOT NULL,
  auth_type TEXT NOT NULL CHECK (auth_type IN ('guest', 'github')),
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  github_login TEXT,
  character_id TEXT NOT NULL,
  victory INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL,
  loop_num INTEGER NOT NULL DEFAULT 1,
  act_num INTEGER NOT NULL DEFAULT 1,
  floor_num INTEGER NOT NULL DEFAULT 0,
  total_floors INTEGER NOT NULL DEFAULT 0,
  turns_played INTEGER NOT NULL DEFAULT 0,
  duration_sec INTEGER NOT NULL DEFAULT 0,
  hp INTEGER NOT NULL DEFAULT 0,
  max_hp INTEGER NOT NULL DEFAULT 1,
  elites_defeated INTEGER NOT NULL DEFAULT 0,
  bosses_defeated INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 1,
  relics_json TEXT NOT NULL DEFAULT '[]',
  deck_json TEXT NOT NULL DEFAULT '{"total":0,"upgraded":0,"topCards":[]}',
  score_breakdown_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(board_key, identity_key)
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_rank
  ON leaderboard_entries (board_key, score DESC, total_floors DESC, turns_played ASC, updated_at ASC);

CREATE INDEX IF NOT EXISTS idx_leaderboard_daily_date
  ON leaderboard_entries (daily_date);
