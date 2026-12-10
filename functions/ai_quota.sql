CREATE TABLE IF NOT EXISTS ai_daily_quota (
  bucket TEXT PRIMARY KEY,
  day INTEGER NOT NULL,
  used INTEGER NOT NULL CHECK (used > 0)
);
CREATE INDEX IF NOT EXISTS ai_daily_quota_day ON ai_daily_quota (day);
