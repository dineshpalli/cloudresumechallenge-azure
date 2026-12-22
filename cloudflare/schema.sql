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
