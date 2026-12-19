<?php
/**
 * Tracy (Collecto Blueprint) — Document Store on MySQL (`docs` + `changes` tables).
 * Gracefully falls back to protected JSON files if MySQL is not yet configured.
 */
declare(strict_types=1);

define('TRACY_DATA_DIR', dirname(__DIR__) . '/api/data');
if (!is_dir(TRACY_DATA_DIR)) {
    @mkdir(TRACY_DATA_DIR, 0750, true);
    @file_put_contents(TRACY_DATA_DIR . '/.htaccess', "Require all denied\nOptions -Indexes\n");
}

/**
 * Create the Collecto `docs` + `changes` InnoDB schema idempotently.
 *
 * `docs` stores JSON records partitioned by `(col, id)` with optional `owner_id`.
 * `changes` logs an incrementing `rev` on every write to power 6s polling sync.
 */
function ensure_schema(PDO $pdo): void
{
    $pdo->exec("CREATE TABLE IF NOT EXISTS docs (
      col        VARCHAR(48)  NOT NULL,
      id         VARCHAR(80)  NOT NULL,
      owner_id   VARCHAR(64)  NULL,
      data       LONGTEXT     NOT NULL,
      created_at DATETIME(3)  NOT NULL,
      updated_at DATETIME(3)  NOT NULL,
      PRIMARY KEY (col, id),
      KEY k_owner (col, owner_id, created_at),
      KEY k_created (col, created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS changes (
      rev BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      col VARCHAR(48) NOT NULL,
      at  DATETIME(3) NOT NULL,
      KEY k_at (at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}

function json_store_path(): string
{
    return TRACY_DATA_DIR . '/docs-store.json';
}

function json_store_load(): array
{
    $p = json_store_path();
    if (!file_exists($p)) return ['rev' => 0, 'changes' => [], 'docs' => []];
    $d = json_decode((string)file_get_contents($p), true);
    return is_array($d) ? $d : ['rev' => 0, 'changes' => [], 'docs' => []];
}

function json_store_save(array $store): void
{
    @file_put_contents(json_store_path(), json_encode($store, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
}

function now_dt(): string
{
    $t = microtime(true);
    $ms = sprintf('%03d', (int)(($t - floor($t)) * 1000));
    return gmdate('Y-m-d H:i:s', (int)$t) . '.' . $ms;
}

/**
 * Read a single JSON document by collection name and document ID.
 * Falls back transparently to the protected local JSON file when `$pdo` is null.
 *
 * @return array<string,mixed>|null
 */
function doc_get(?PDO $pdo, string $col, string $id): ?array
{
    if ($pdo) {
        $st = $pdo->prepare('SELECT data FROM docs WHERE col = :c AND id = :i LIMIT 1');
        $st->execute([':c' => $col, ':i' => $id]);
        $row = $st->fetch();
        if (!$row) return null;
        $decoded = json_decode((string)$row['data'], true);
        return is_array($decoded) ? $decoded : null;
    }
    $store = json_store_load();
    return $store['docs'][$col][$id]['data'] ?? null;
}

/**
 * Upsert a JSON document and append a monotonic revision row to `changes`.
 * Returns the latest global sync revision (`rev`).
 *
 * @param array<string,mixed> $data
 */
function doc_set(?PDO $pdo, string $col, string $id, array $data, ?string $ownerId = null): int
{
    $now = now_dt();
    if ($pdo) {
        $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        $st = $pdo->prepare('INSERT INTO docs (col, id, owner_id, data, created_at, updated_at)
            VALUES (:c, :i, :o, :d, :ca, :ua)
            ON DUPLICATE KEY UPDATE owner_id = VALUES(owner_id), data = VALUES(data), updated_at = VALUES(updated_at)');
        $st->execute([':c' => $col, ':i' => $id, ':o' => $ownerId, ':d' => $json, ':ca' => $now, ':ua' => $now]);
        $cs = $pdo->prepare('INSERT INTO changes (col, at) VALUES (:c, :at)');
        $cs->execute([':c' => $col, ':at' => $now]);
        return (int)$pdo->lastInsertId();
    }
    $store = json_store_load();
    $store['rev'] = (int)($store['rev'] ?? 0) + 1;
    $store['docs'][$col][$id] = ['owner_id' => $ownerId, 'data' => $data, 'updated_at' => $now];
    $store['changes'][] = ['rev' => $store['rev'], 'col' => $col, 'at' => $now];
    $store['changes'] = array_slice($store['changes'], -200);
    json_store_save($store);
    return $store['rev'];
}

/**
 * Return up to `$limit` most-recently-updated documents in a collection.
 *
 * @return array<int,array<string,mixed>>
 */
function doc_list(?PDO $pdo, string $col, int $limit = 100): array
{
    if ($pdo) {
        $st = $pdo->prepare('SELECT id, data FROM docs WHERE col = :c ORDER BY updated_at DESC LIMIT ' . (int)$limit);
        $st->execute([':c' => $col]);
        $out = [];
        foreach ($st->fetchAll() as $row) {
            $d = json_decode((string)$row['data'], true);
            if (is_array($d)) {
                $d['id'] = $d['id'] ?? $row['id'];
                $out[] = $d;
            }
        }
        return $out;
    }
    $store = json_store_load();
    $items = $store['docs'][$col] ?? [];
    $out = [];
    foreach ($items as $id => $entry) {
        if (is_array($entry['data'] ?? null)) {
            $d = $entry['data'];
            $d['id'] = $d['id'] ?? $id;
            $out[] = $d;
        }
    }
    return array_slice($out, 0, $limit);
}

function doc_count(?PDO $pdo, string $col): int
{
    if ($pdo) {
        $st = $pdo->prepare('SELECT COUNT(*) FROM docs WHERE col = :c');
        $st->execute([':c' => $col]);
        return (int)$st->fetchColumn();
    }
    $store = json_store_load();
    return count($store['docs'][$col] ?? []);
}

/**
 * Return the latest sync revision and distinct collections changed after `$sinceRev`.
 *
 * @return array{rev:int,changedCols:array<int,string>}
 */
function changes_since(?PDO $pdo, int $sinceRev): array
{
    if ($pdo) {
        $max = (int)$pdo->query('SELECT COALESCE(MAX(rev), 0) FROM changes')->fetchColumn();
        if ($sinceRev <= 0 || $sinceRev >= $max) {
            return ['rev' => $max, 'changedCols' => []];
        }
        $st = $pdo->prepare('SELECT DISTINCT col FROM changes WHERE rev > :r');
        $st->execute([':r' => $sinceRev]);
        return ['rev' => $max, 'changedCols' => array_column($st->fetchAll(), 'col')];
    }
    $store = json_store_load();
    $max = (int)($store['rev'] ?? 0);
    $cols = [];
    foreach ($store['changes'] ?? [] as $c) {
        if (($c['rev'] ?? 0) > $sinceRev) $cols[$c['col']] = true;
    }
    return ['rev' => $max, 'changedCols' => array_keys($cols)];
}

function seed_default_users(?PDO $pdo): void
{
    if (!doc_get($pdo, 'users', 'user')) {
        doc_set($pdo, 'users', 'user', [
            'id' => 'user',
            'username' => 'user',
            'name' => 'Tracy Demo User',
            'role' => 'user',
            'passwordHash' => password_hash('mainpass@007', PASSWORD_DEFAULT),
            'active' => true,
            'createdAt' => gmdate('c'),
        ], 'user');
    }
    if (!doc_get($pdo, 'users', 'admin')) {
        doc_set($pdo, 'users', 'admin', [
            'id' => 'admin',
            'username' => 'admin',
            'name' => 'Tracy Administrator',
            'role' => 'admin',
            'passwordHash' => password_hash('admin@007', PASSWORD_DEFAULT),
            'active' => true,
            'createdAt' => gmdate('c'),
        ], 'admin');
    }
}
