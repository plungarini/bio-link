-- The D1 database `evenhub-stats` as it is in production. Reference only: it is not applied by the deploy.
CREATE TABLE app_snapshots (taken_at TEXT NOT NULL, package_id TEXT NOT NULL, json TEXT NOT NULL, PRIMARY KEY (taken_at, package_id));
CREATE TABLE metrics (taken_at TEXT NOT NULL, package_id TEXT NOT NULL, metric TEXT NOT NULL, value REAL, PRIMARY KEY (taken_at, package_id, metric));
CREATE TABLE snapshots (taken_at TEXT PRIMARY KEY, ok INTEGER NOT NULL, partial INTEGER NOT NULL, total INTEGER, app_count INTEGER NOT NULL, received_at TEXT NOT NULL);
CREATE INDEX idx_metrics_series ON metrics (package_id, metric, taken_at);
