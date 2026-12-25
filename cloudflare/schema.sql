CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  total INTEGER NOT NULL CHECK (total >= 0)
);

INSERT OR IGNORE INTO visits (id, total) VALUES (1, 1082);

-- A minute-specific HMAC is the only client key. Never store the address.
CREATE TABLE IF NOT EXISTS visit_limits (
  minute INTEGER NOT NULL,
  token TEXT NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY (minute, token)
) WITHOUT ROWID;

-- Only the scheduled Worker writes this row. The visitor counter is independent.
CREATE TABLE IF NOT EXISTS github_activity (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  refreshed_at TEXT NOT NULL,
  site_cache TEXT NOT NULL,
  payload TEXT NOT NULL
);
