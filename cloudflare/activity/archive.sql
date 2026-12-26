-- Apply after schema.sql. Only aggregate counts go into the private archive.
-- Contributions mean calendar contributions on GitHub and commits on Bitbucket.
CREATE TABLE IF NOT EXISTS activity_daily (
  platform TEXT NOT NULL CHECK(platform IN ('github','bitbucket')),
  day TEXT NOT NULL CHECK(date(day) IS NOT NULL AND day = date(day)),
  contributions INTEGER NOT NULL CHECK(contributions >= 0),
  added INTEGER NOT NULL CHECK(added >= 0),
  removed INTEGER NOT NULL CHECK(removed >= 0),
  PRIMARY KEY (platform, day)
) STRICT, WITHOUT ROWID;

-- A commit on a branch can change lines without appearing on GitHub's calendar.
CREATE VIEW IF NOT EXISTS github_daily_snapshot AS
SELECT 'github' AS platform, day, sum(contributions) AS contributions,
       sum(added) AS added, sum(removed) AS removed
FROM (
  SELECT j.key AS day, j.value AS contributions, 0 AS added, 0 AS removed
  FROM github_activity, json_each(payload,'$.totals') AS j
  UNION ALL
  SELECT j.key, 0, json_extract(j.value,'$.added'), json_extract(j.value,'$.removed')
  FROM github_activity, json_each(payload,'$.changes') AS j
)
GROUP BY day;

CREATE VIEW IF NOT EXISTS bitbucket_daily_snapshot AS
SELECT 'bitbucket' AS platform, json_extract(j.value,'$.date') AS day,
       json_extract(j.value,'$.commits') AS contributions,
       json_extract(j.value,'$.added') AS added, json_extract(j.value,'$.removed') AS removed
FROM bitbucket_activity, json_each(days) AS j;

-- Snapshot writes already reject stale timestamps. Run in the same statement so
-- failed refreshes cannot partially update the archive. Never delete absent days.
CREATE TRIGGER IF NOT EXISTS github_archive_insert AFTER INSERT ON github_activity
BEGIN
  INSERT INTO activity_daily SELECT * FROM github_daily_snapshot WHERE true
  ON CONFLICT(platform,day) DO UPDATE SET contributions=excluded.contributions,
    added=excluded.added, removed=excluded.removed;
END;

CREATE TRIGGER IF NOT EXISTS github_archive_update AFTER UPDATE OF payload ON github_activity
BEGIN
  INSERT INTO activity_daily SELECT * FROM github_daily_snapshot WHERE true
  ON CONFLICT(platform,day) DO UPDATE SET contributions=excluded.contributions,
    added=excluded.added, removed=excluded.removed
  WHERE (contributions,added,removed) <> (excluded.contributions,excluded.added,excluded.removed);
END;

CREATE TRIGGER IF NOT EXISTS bitbucket_archive_insert AFTER INSERT ON bitbucket_activity
BEGIN
  INSERT INTO activity_daily SELECT * FROM bitbucket_daily_snapshot WHERE true
  ON CONFLICT(platform,day) DO UPDATE SET contributions=excluded.contributions,
    added=excluded.added, removed=excluded.removed;
END;

CREATE TRIGGER IF NOT EXISTS bitbucket_archive_update AFTER UPDATE OF days ON bitbucket_activity
BEGIN
  INSERT INTO activity_daily SELECT * FROM bitbucket_daily_snapshot WHERE true
  ON CONFLICT(platform,day) DO UPDATE SET contributions=excluded.contributions,
    added=excluded.added, removed=excluded.removed
  WHERE (contributions,added,removed) <> (excluded.contributions,excluded.added,excluded.removed);
END;

-- Initialize from existing installations. Reapplying never clears older history.
INSERT INTO activity_daily SELECT * FROM github_daily_snapshot WHERE true
ON CONFLICT(platform,day) DO NOTHING;
INSERT INTO activity_daily SELECT * FROM bitbucket_daily_snapshot WHERE true
ON CONFLICT(platform,day) DO NOTHING;
