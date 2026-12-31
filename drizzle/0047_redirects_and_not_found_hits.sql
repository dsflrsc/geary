-- SEOnator: automatic legacy redirect & 404 discovery tables
CREATE TABLE IF NOT EXISTS redirects (
  source_path TEXT PRIMARY KEY,
  target_path TEXT,
  status_code INTEGER NOT NULL DEFAULT 301 CHECK (status_code IN (301, 410)),
  reason TEXT,
  hit_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS redirects_target_path_idx ON redirects (target_path);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS not_found_hits (
  path TEXT PRIMARY KEY,
  hit_count INTEGER NOT NULL DEFAULT 1,
  last_seen_at INTEGER NOT NULL,
  sample_referrer TEXT
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS not_found_hits_count_idx ON not_found_hits (hit_count DESC);
--> statement-breakpoint
INSERT OR IGNORE INTO redirects (source_path, target_path, status_code, reason, hit_count, created_at, updated_at)
VALUES
  ('/guides/latin-honors-and-gwa', '/guides/can-i-graduate-with-honors', 301, 'backfill-gsc', 0, unixepoch() * 1000, unixepoch() * 1000),
  ('/articles/latin-honors-and-gwa', '/guides/can-i-graduate-with-honors', 301, 'backfill-gsc', 0, unixepoch() * 1000, unixepoch() * 1000),
  ('/guides/institutional-scholarships', '/guides/complete-guide-to-scholarships-at-bulsu', 301, 'backfill-gsc', 0, unixepoch() * 1000, unixepoch() * 1000),
  ('/articles/institutional-scholarships', '/guides/complete-guide-to-scholarships-at-bulsu', 301, 'backfill-gsc', 0, unixepoch() * 1000, unixepoch() * 1000),
  ('/guides/requesting-tor-and-transfer-credentials', '/documents/transcript-of-records', 301, 'backfill-gsc', 0, unixepoch() * 1000, unixepoch() * 1000),
  ('/articles/requesting-tor-and-transfer-credentials', '/documents/transcript-of-records', 301, 'backfill-gsc', 0, unixepoch() * 1000, unixepoch() * 1000);
--> statement-breakpoint
INSERT OR IGNORE INTO redirects (source_path, target_path, status_code, reason, hit_count, created_at, updated_at)
SELECT '/articles/' || legacy_article_slug, '/documents/' || slug, 301, 'backfill-document-legacy', 0, unixepoch() * 1000, unixepoch() * 1000
FROM documents
WHERE legacy_article_slug IS NOT NULL AND trim(legacy_article_slug) != '';
--> statement-breakpoint
INSERT OR IGNORE INTO redirects (source_path, target_path, status_code, reason, hit_count, created_at, updated_at)
SELECT '/guides/' || legacy_article_slug, '/documents/' || slug, 301, 'backfill-document-legacy', 0, unixepoch() * 1000, unixepoch() * 1000
FROM documents
WHERE legacy_article_slug IS NOT NULL AND trim(legacy_article_slug) != '';
--> statement-breakpoint
INSERT OR IGNORE INTO redirects (source_path, target_path, status_code, reason, hit_count, created_at, updated_at)
SELECT '/articles/' || legacy_article_slug, '/directories/' || slug, 301, 'backfill-directory-legacy', 0, unixepoch() * 1000, unixepoch() * 1000
FROM directory_collections
WHERE legacy_article_slug IS NOT NULL AND trim(legacy_article_slug) != '';
--> statement-breakpoint
INSERT OR IGNORE INTO redirects (source_path, target_path, status_code, reason, hit_count, created_at, updated_at)
SELECT '/guides/' || legacy_article_slug, '/directories/' || slug, 301, 'backfill-directory-legacy', 0, unixepoch() * 1000, unixepoch() * 1000
FROM directory_collections
WHERE legacy_article_slug IS NOT NULL AND trim(legacy_article_slug) != '';
