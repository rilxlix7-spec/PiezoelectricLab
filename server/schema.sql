-- PiezoLab database schema (SQLite)
CREATE TABLE IF NOT EXISTS designs (
  id          TEXT PRIMARY KEY,
  client_id   TEXT NOT NULL,               -- anonymous per-browser id (X-Client-Id)
  name        TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  params_json TEXT NOT NULL,               -- validated SI parameters
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_designs_client ON designs(client_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS submissions (
  id         TEXT PRIMARY KEY,
  client_id  TEXT NOT NULL,
  title      TEXT NOT NULL,
  authors    TEXT NOT NULL,
  year       INTEGER NOT NULL,
  type       TEXT NOT NULL,
  venue      TEXT,
  url        TEXT,
  abstract   TEXT,
  name       TEXT,
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at INTEGER NOT NULL,
  reviewed_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_sub_status ON submissions(status, created_at);
CREATE INDEX IF NOT EXISTS idx_sub_client ON submissions(client_id);
