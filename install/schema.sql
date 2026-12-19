-- Tracy (Collecto Blueprint) — Only 2 tables + JSON views!
CREATE TABLE IF NOT EXISTS docs (
  col        VARCHAR(48)  NOT NULL,
  id         VARCHAR(80)  NOT NULL,
  owner_id   VARCHAR(64)  NULL,
  data       LONGTEXT     NOT NULL,
  created_at DATETIME(3)  NOT NULL,
  updated_at DATETIME(3)  NOT NULL,
  PRIMARY KEY (col, id),
  KEY k_owner (col, owner_id, created_at),
  KEY k_created (col, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS changes (
  rev BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  col VARCHAR(48) NOT NULL,
  at  DATETIME(3) NOT NULL,
  KEY k_at (at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
