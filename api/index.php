<?php
/**
 * Tracy — Zero-dependency PHP 8+ Backend for cPanel (tracy.hickter.com)
 * Handles:
 *   - MySQL (PDO) with automatic schema install & graceful JSON fallback
 *   - Gemini Interactions REST API (v1beta/interactions)
 *   - /adminpanel secure session auth, API key storage, connection test, logs
 *   - /api/share public-safe redacted snapshot publishing & retrieval
 */

declare(strict_types=1);

// Secure session cookie defaults
if (session_status() === PHP_SESSION_NONE) {
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_set_cookie_params([
        'lifetime' => 86400 * 7,
        'path' => '/',
        'httponly' => true,
        'samesite' => 'Lax',
        'secure' => $isHttps,
    ]);
    session_start();
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');

define('TRACY_DATA_DIR', __DIR__ . '/data');
if (!is_dir(TRACY_DATA_DIR)) {
    @mkdir(TRACY_DATA_DIR, 0750, true);
    @file_put_contents(TRACY_DATA_DIR . '/.htaccess', "Require all denied\nOptions -Indexes\n");
}

$AVAILABLE_MODELS = [
    ['id' => 'gemini-4-hydrogen', 'label' => 'Gemini 4 Hydrogen (Recommended)', 'note' => 'Fast, balanced reasoning'],
    ['id' => 'gemini-4-neon', 'label' => 'Gemini 4 Neon', 'note' => 'Frontier intelligence'],
    ['id' => 'gemini-4-carbon', 'label' => 'Gemini 4 Carbon', 'note' => 'Deepest analysis'],
    ['id' => 'gemini-3.5-flash-lite', 'label' => 'Gemini 3.5 Flash-Lite', 'note' => 'Fastest & lowest cost'],
    ['id' => 'gemini-3.1-flash-lite', 'label' => 'Gemini 3.1 Flash-Lite', 'note' => 'Ultra lightweight'],
];

$DEFAULT_SYSTEM_PROMPT = "You are Tracy, an honest, evidence-backed year-in-review analyst.\nEvery single claim must cite specific filenames and line numbers from the provided sources.\nExplicitly flag when evidence is thin or months are missing. Never invent citations.\nRespect user pushbacks and reframed conclusions as ground truth.";

// Load config (local gitignored takes priority over example)
$cfgFile = file_exists(__DIR__ . '/config.local.php')
    ? __DIR__ . '/config.local.php'
    : __DIR__ . '/config.example.php';
$appCfg = require $cfgFile;

// Connect MySQL gracefully
$pdo = null;
$dbError = '';
try {
    if (!empty($appCfg['db_name']) && $appCfg['db_name'] !== 'YOUR_CPANEL_DB_NAME') {
        $dsn = sprintf(
            'mysql:host=%s;dbname=%s;charset=%s',
            $appCfg['db_host'] ?? 'localhost',
            $appCfg['db_name'],
            $appCfg['db_charset'] ?? 'utf8mb4'
        );
        $pdo = new PDO($dsn, $appCfg['db_user'] ?? '', $appCfg['db_pass'] ?? '', [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_TIMEOUT => 4,
        ]);
        ensureSchema($pdo);
    } else {
        $dbError = 'Database placeholders detected in config.example.php — upload api/config.local.php.';
    }
} catch (Throwable $e) {
    $pdo = null;
    $dbError = $e->getMessage();
}

function ensureSchema(PDO $pdo): void
{
    $pdo->exec("CREATE TABLE IF NOT EXISTS tracy_settings (
      setting_key VARCHAR(64) NOT NULL PRIMARY KEY,
      setting_value LONGTEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS tracy_workspaces (
      id VARCHAR(64) NOT NULL PRIMARY KEY,
      payload LONGTEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS tracy_shares (
      slug VARCHAR(64) NOT NULL PRIMARY KEY,
      snapshot_json LONGTEXT NOT NULL,
      stripped_count INT NOT NULL DEFAULT 0,
      published_at DATETIME NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS tracy_logs (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      action VARCHAR(48) NOT NULL,
      engine VARCHAR(64) NOT NULL,
      status VARCHAR(32) NOT NULL,
      latency_ms INT NOT NULL DEFAULT 0,
      note VARCHAR(255) NOT NULL DEFAULT '',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}

function jsonOut(int $status, array $payload): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function loadSettings(?PDO $pdo, string $defaultPrompt): array
{
    $defaults = [
        'adminPasswordHash' => '',
        'apiKey' => '',
        'model' => 'gemini-4-hydrogen',
        'apiRevision' => '2026-05-20',
        'systemPrompt' => $defaultPrompt,
        'allowPublicDemo' => true,
        'defaultCurrency' => '₹',
        'customBlockedTerms' => ['therapy', 'salary', 'medical', 'password'],
    ];

    if ($pdo) {
        try {
            $stmt = $pdo->prepare("SELECT setting_value FROM tracy_settings WHERE setting_key = 'app_config' LIMIT 1");
            $stmt->execute();
            $row = $stmt->fetch();
            if ($row && !empty($row['setting_value'])) {
                $parsed = json_decode($row['setting_value'], true);
                if (is_array($parsed)) return array_merge($defaults, $parsed);
            }
        } catch (Throwable $e) {
            // Fall through to file
        }
    }

    $file = TRACY_DATA_DIR . '/config.json';
    if (file_exists($file)) {
        $parsed = json_decode((string)file_get_contents($file), true);
        if (is_array($parsed)) return array_merge($defaults, $parsed);
    }
    return $defaults;
}

function saveSettings(?PDO $pdo, array $settings): void
{
    $json = json_encode($settings, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($pdo) {
        $stmt = $pdo->prepare("INSERT INTO tracy_settings (setting_key, setting_value) VALUES ('app_config', :v)
            ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)");
        $stmt->execute([':v' => $json]);
    }
    @file_put_contents(TRACY_DATA_DIR . '/config.json', $json, LOCK_EX);
}

function loadWorkspace(?PDO $pdo): ?array
{
    if ($pdo) {
        try {
            $stmt = $pdo->prepare("SELECT payload FROM tracy_workspaces WHERE id = 'default' LIMIT 1");
            $stmt->execute();
            $row = $stmt->fetch();
            if ($row && !empty($row['payload'])) {
                $parsed = json_decode($row['payload'], true);
                if (is_array($parsed)) return $parsed;
            }
        } catch (Throwable $e) {}
    }
    $file = TRACY_DATA_DIR . '/workspace.json';
    if (file_exists($file)) {
        $parsed = json_decode((string)file_get_contents($file), true);
        if (is_array($parsed)) return $parsed;
    }
    return null;
}

function saveWorkspace(?PDO $pdo, ?array $ws): void
{
    if ($ws === null) {
        if ($pdo) {
            try { $pdo->exec("DELETE FROM tracy_workspaces WHERE id = 'default'"); } catch (Throwable $e) {}
        }
        @unlink(TRACY_DATA_DIR . '/workspace.json');
        return;
    }
    $json = json_encode($ws, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($pdo) {
        $stmt = $pdo->prepare("INSERT INTO tracy_workspaces (id, payload) VALUES ('default', :p)
            ON DUPLICATE KEY UPDATE payload = VALUES(payload)");
        $stmt->execute([':p' => $json]);
    }
    @file_put_contents(TRACY_DATA_DIR . '/workspace.json', $json, LOCK_EX);
}

function logEvent(?PDO $pdo, string $action, string $engine, string $status, int $latencyMs, string $note): void
{
    $note = mb_substr($note, 0, 240);
    if ($pdo) {
        try {
            $stmt = $pdo->prepare("INSERT INTO tracy_logs (action, engine, status, latency_ms, note)
                VALUES (:a, :e, :s, :l, :n)");
            $stmt->execute([':a' => $action, ':e' => $engine, ':s' => $status, ':l' => $latencyMs, ':n' => $note]);
            return;
        } catch (Throwable $e) {}
    }
    $file = TRACY_DATA_DIR . '/logs.json';
    $logs = file_exists($file) ? (json_decode((string)file_get_contents($file), true) ?: []) : [];
    array_unshift($logs, [
        'id' => 'log-' . (int)(microtime(true) * 1000),
        'timestamp' => gmdate('c'),
        'action' => $action,
        'engine' => $engine,
        'status' => $status,
        'latencyMs' => $latencyMs,
        'note' => $note,
    ]);
    @file_put_contents($file, json_encode(array_slice($logs, 0, 40)), LOCK_EX);
}

function getLogs(?PDO $pdo): array
{
    if ($pdo) {
        try {
            $stmt = $pdo->query("SELECT id, action, engine, status, latency_ms, note, created_at FROM tracy_logs ORDER BY id DESC LIMIT 30");
            $out = [];
            foreach ($stmt->fetchAll() as $r) {
                $out[] = [
                    'id' => (string)$r['id'],
                    'timestamp' => date('c', strtotime((string)$r['created_at'])),
                    'action' => $r['action'],
                    'engine' => $r['engine'],
                    'status' => $r['status'],
                    'latencyMs' => (int)$r['latency_ms'],
                    'note' => $r['note'],
                ];
            }
            return $out;
        } catch (Throwable $e) {}
    }
    $file = TRACY_DATA_DIR . '/logs.json';
    return file_exists($file) ? (json_decode((string)file_get_contents($file), true) ?: []) : [];
}

function getDbStatus(?PDO $pdo, array $appCfg, string $dbError): array
{
    $tables = [];
    if ($pdo) {
        foreach (['tracy_settings', 'tracy_workspaces', 'tracy_shares', 'tracy_logs'] as $t) {
            try {
                $cnt = (int)$pdo->query("SELECT COUNT(*) FROM `{$t}`")->fetchColumn();
                $tables[] = ['name' => $t, 'rows' => $cnt];
            } catch (Throwable $e) {
                $tables[] = ['name' => $t, 'rows' => 0];
            }
        }
    }
    return [
        'connected' => $pdo !== null,
        'storageMode' => $pdo ? 'mysql' : 'json',
        'database' => $appCfg['db_name'] ?? 'hickter_tracych',
        'host' => $appCfg['db_host'] ?? 'localhost',
        'error' => $dbError ?: null,
        'tables' => $tables,
    ];
}

function maskKey(string $k): string
{
    if ($k === '') return '';
    if (strlen($k) <= 8) return '••••';
    return substr($k, 0, 4) . '••••' . substr($k, -4);
}

function configView(array $cfg, array $models): array
{
    return [
        'hasApiKey' => !empty($cfg['apiKey']),
        'apiKeyMasked' => maskKey((string)($cfg['apiKey'] ?? '')),
        'model' => $cfg['model'] ?? 'gemini-4-hydrogen',
        'apiRevision' => $cfg['apiRevision'] ?? '2026-05-20',
        'systemPrompt' => $cfg['systemPrompt'] ?? '',
        'allowPublicDemo' => (bool)($cfg['allowPublicDemo'] ?? true),
        'defaultCurrency' => $cfg['defaultCurrency'] ?? '₹',
        'customBlockedTerms' => array_values($cfg['customBlockedTerms'] ?? []),
        'availableModels' => $models,
    ];
}

function metaOf(array $cfg, ?PDO $pdo): array
{
    return [
        'engine' => !empty($cfg['apiKey']) ? 'gemini' : 'local',
        'model' => $cfg['model'] ?? 'gemini-4-hydrogen',
        'geminiConfigured' => !empty($cfg['apiKey']),
        'dbConnected' => $pdo !== null,
        'storageMode' => $pdo ? 'mysql' : 'json',
    ];
}

function callGemini(string $apiKey, string $model, string $revision, string $systemInstruction, string $input): array
{
    $url = 'https://generativelanguage.googleapis.com/v1beta/interactions';
    $payload = json_encode([
        'model' => $model ?: 'gemini-4-hydrogen',
        'system_instruction' => $systemInstruction,
        'input' => $input,
    ], JSON_UNESCAPED_UNICODE);

    $ch = curl_init($url);
    $t0 = microtime(true);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'x-goog-api-key: ' . $apiKey,
            'Content-Type: application/json',
            'Api-Revision: ' . ($revision ?: '2026-05-20'),
        ],
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_TIMEOUT => 45,
        CURLOPT_CONNECTTIMEOUT => 10,
    ]);
    $raw = curl_exec($ch);
    $curlErr = curl_error($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $latencyMs = (int)round((microtime(true) - $t0) * 1000);
    curl_close($ch);

    if ($raw === false) {
        return ['ok' => false, 'status' => 0, 'latencyMs' => $latencyMs, 'error' => 'cURL error: ' . $curlErr];
    }
    $data = json_decode((string)$raw, true);
    if ($status < 200 || $status >= 300) {
        $msg = $data['error']['message'] ?? ('Gemini HTTP ' . $status . ': ' . substr((string)$raw, 0, 160));
        return ['ok' => false, 'status' => $status, 'latencyMs' => $latencyMs, 'error' => $msg];
    }

    // Extract text from trailing model_output steps
    $steps = $data['steps'] ?? [];
    $text = '';
    for ($i = count($steps) - 1; $i >= 0; $i--) {
        if (($steps[$i]['type'] ?? '') === 'model_output') {
            $parts = [];
            foreach (($steps[$i]['content'] ?? []) as $part) {
                if (($part['type'] ?? '') === 'text' && isset($part['text'])) {
                    $parts[] = (string)$part['text'];
                }
            }
            $joined = implode("\n", $parts);
            $text = $text === '' ? $joined : $joined . "\n" . $text;
        } elseif ($text !== '') {
            break;
        }
    }
    return ['ok' => true, 'status' => $status, 'latencyMs' => $latencyMs, 'text' => trim($text)];
}

function buildCompactEvidence(array $ws): string
{
    $chunks = [];
    foreach (array_slice($ws['sources'] ?? [], 0, 8) as $s) {
        $lines = explode("\n", (string)($s['content'] ?? ''));
        $numbered = [];
        foreach (array_slice($lines, 0, 45) as $idx => $line) {
            $numbered[] = 'L' . ($idx + 1) . ': ' . $line;
        }
        $tag = !empty($s['isPrivate']) ? ', PRIVATE' : '';
        $chunks[] = "=== {$s['name']} (id:{$s['id']}{$tag}) ===\n" . implode("\n", $numbered);
    }
    return implode("\n\n", $chunks);
}

function localAnswer(string $question, array $ws): array
{
    $q = strtolower($question);
    $monthly = $ws['monthly'] ?? [];
    $nonThin = array_values(array_filter($monthly, fn($m) => empty($m['thinEvidence'])));
    usort($nonThin, fn($a, $b) => ($a['energy'] ?? 0) <=> ($b['energy'] ?? 0));
    $m1 = $nonThin[0] ?? null;
    $m2 = $nonThin[1] ?? null;

    $byEnergyDesc = $monthly;
    usort($byEnergyDesc, fn($a, $b) => ($b['energy'] ?? 0) <=> ($a['energy'] ?? 0));
    $peak = $byEnergyDesc[0] ?? null;

    $thinMonths = array_map(fn($m) => $m['month'], array_filter($monthly, fn($m) => !empty($m['thinEvidence'])));
    $currency = $ws['currency'] ?? '₹';
    $allCites = [];
    foreach (($ws['insights'] ?? []) as $ins) {
        foreach (($ins['citations'] ?? []) as $c) $allCites[] = $c;
    }
    $pick = function (array $terms) use ($allCites): array {
        $m = array_values(array_filter($allCites, function ($c) use ($terms) {
            $hay = strtolower(($c['quote'] ?? '') . ' ' . ($c['date'] ?? '') . ' ' . ($c['sourceName'] ?? ''));
            foreach ($terms as $t) {
                if ($t !== '' && str_contains($hay, $t)) return true;
            }
            return false;
        }));
        return array_slice(count($m) ? $m : $allCites, 0, 3);
    };

    if (preg_match('/drain|worst|burnout|exhaust/', $q)) {
        return [
            'text' => sprintf(
                "Your **most draining months** were **%s** (energy %d/100, load %d/100, %d meetings) and **%s** (energy %d/100, load %d/100).\n\nWhy: Late-night meetings overlapped with scope creep and stress spend (%s%s in %s).",
                $m1['month'] ?? 'Sep', $m1['energy'] ?? 0, $m1['load'] ?? 0, $m1['meetings'] ?? 0,
                $m2['month'] ?? 'Mar', $m2['energy'] ?? 0, $m2['load'] ?? 0,
                $currency, number_format((float)($m1['spend'] ?? 0)), $m1['month'] ?? 'Sep'
            ),
            'citations' => $pick([strtolower($m1['month'] ?? 'sep'), 'late', 'coffee', '2026-09', '2026-03']),
            'thinWarning' => count($thinMonths) ? implode(', ', $thinMonths) . ' has thin evidence and is excluded from worst-month ranking.' : null,
        ];
    }

    if (preg_match('/thin|weak|missing|gap/', $q)) {
        $lines = array_map(fn($f) => "• **{$f['area']}:** {$f['reason']}", $ws['thinFlags'] ?? []);
        return [
            'text' => "Here is where my evidence is **honestly weakest**:\n\n" . implode("\n", $lines),
            'citations' => [],
            'thinWarning' => 'Flagged proactively so Tracy never invents conclusions for missing months.',
        ];
    }

    if (preg_match('/turning|changed|best|peak/', $q)) {
        $tp = null;
        foreach (($ws['insights'] ?? []) as $i) {
            if (($i['category'] ?? '') === 'turning_point') { $tp = $i; break; }
        }
        return [
            'text' => "**" . ($tp['title'] ?? 'Turning point') . "**\n\n" . ($tp['claim'] ?? '') . "\n\nPeak energy followed in **" . ($peak['month'] ?? 'Jun') . "** (" . ($peak['energy'] ?? 0) . "/100).",
            'citations' => array_slice($tp['citations'] ?? $allCites, 0, 3),
            'thinWarning' => null,
        ];
    }

    if (preg_match('/spend|money|contradict|saas/', $q)) {
        return [
            'text' => "Silent recurring tool renewals drained focus and cash during stress months, while spending on delegation/QA produced your highest post-event energy scores.",
            'citations' => $pick(['saas', 'analytics', 'delegation', 'renew', 'csv']),
            'thinWarning' => 'Invoice/revenue CSV missing — profitability per client cannot be verified yet.',
        ];
    }

    $words = array_values(array_filter(preg_split('/\W+/', $q) ?: [], fn($w) => strlen($w) > 3));
    $matched = $pick($words);
    $lead = $matched[0] ?? null;
    return [
        'text' => sprintf(
            "Looking across your %d vault files for **\"%s\"**:\n\nThe strongest anchor is **%s** — \"%s\".",
            count($ws['sources'] ?? []),
            $question,
            $lead['sourceName'] ?? 'your records',
            $lead['quote'] ?? ($ws['headlineSummary'] ?? '')
        ),
        'citations' => $matched,
        'thinWarning' => count($thinMonths) ? 'Note: ' . implode(', ', $thinMonths) . ' evidence is thin.' : null,
    ];
}

// Parse request path relative to /api/
$uriPath = (string)(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
$route = preg_replace('#^.*/api/#', '/', $uriPath);
$route = '/' . trim((string)$route, '/');
$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');

$cfg = loadSettings($pdo, $DEFAULT_SYSTEM_PROMPT);
$isAuthed = !empty($_SESSION['tracy_admin_auth']);

// ---------------- PUBLIC ROUTES ----------------

if ($route === '/health' && $method === 'GET') {
    jsonOut(200, ['ok' => true, 'meta' => metaOf($cfg, $pdo)]);
}

if ($route === '/workspace' && $method === 'GET') {
    jsonOut(200, ['workspace' => loadWorkspace($pdo), 'meta' => metaOf($cfg, $pdo)]);
}

if ($route === '/workspace' && $method === 'PUT') {
    $body = readJsonBody();
    $ws = $body['workspace'] ?? null;
    if (!is_array($ws)) jsonOut(400, ['error' => 'Invalid workspace']);
    saveWorkspace($pdo, $ws);
    jsonOut(200, ['ok' => true, 'workspace' => $ws]);
}

if ($route === '/workspace/pack' && $method === 'POST') {
    saveWorkspace($pdo, null);
    jsonOut(200, ['ok' => true, 'workspace' => null, 'meta' => metaOf($cfg, $pdo)]);
}

if ($route === '/analyze' && $method === 'POST') {
    $body = readJsonBody();
    $ws = $body['workspace'] ?? null;
    if (!is_array($ws)) jsonOut(400, ['error' => 'Missing workspace']);
    $ws['lastAnalyzedAt'] = gmdate('c');
    $note = 'Analysis refreshed via built-in Citation Engine (add Gemini key in /adminpanel for live LLM).';

    if (!empty($cfg['apiKey'])) {
        $prompt = "Analyze this user's year files and return ONLY valid JSON with keys: headlineSummary (string), honestCaveat (string). Keep it honest, warm, and explicitly note thin evidence.\n\nSOURCES:\n" . buildCompactEvidence($ws);
        $res = callGemini((string)$cfg['apiKey'], (string)$cfg['model'], (string)$cfg['apiRevision'], (string)$cfg['systemPrompt'], $prompt);
        if ($res['ok'] && !empty($res['text'])) {
            $clean = trim((string)preg_replace('/^```json\s*|\s*```$/i', '', $res['text']));
            $parsed = json_decode($clean, true);
            if (is_array($parsed)) {
                if (!empty($parsed['headlineSummary'])) $ws['headlineSummary'] = $parsed['headlineSummary'];
                if (!empty($parsed['honestCaveat'])) $ws['honestCaveat'] = $parsed['honestCaveat'];
            }
            $ws['engine'] = 'gemini';
            $ws['engineLabel'] = 'Gemini Live (' . $cfg['model'] . ')';
            $note = "Live analysis complete via {$cfg['model']} ({$res['latencyMs']}ms)";
            logEvent($pdo, 'analyze', (string)$cfg['model'], 'ok', (int)$res['latencyMs'], 'Live synthesis succeeded');
        } else {
            logEvent($pdo, 'analyze', (string)$cfg['model'], 'fallback', (int)$res['latencyMs'], (string)($res['error'] ?? 'Fallback'));
            $note = 'Gemini fallback (' . substr((string)($res['error'] ?? ''), 0, 60) . ') — refreshed via Citation Engine.';
        }
    } else {
        logEvent($pdo, 'analyze', 'local', 'ok', 10, 'Parsed ' . count($ws['sources'] ?? []) . ' sources');
    }

    saveWorkspace($pdo, $ws);
    jsonOut(200, ['workspace' => $ws, 'meta' => metaOf($cfg, $pdo), 'note' => $note]);
}

if ($route === '/ask' && $method === 'POST') {
    $body = readJsonBody();
    $question = trim((string)($body['question'] ?? ''));
    $ws = $body['workspace'] ?? null;
    if ($question === '' || !is_array($ws)) jsonOut(400, ['error' => 'Missing question or workspace']);

    $local = localAnswer($question, $ws);
    if (!empty($cfg['apiKey'])) {
        $pbLines = [];
        foreach (($ws['insights'] ?? []) as $ins) {
            if (($ins['pushbackStatus'] ?? 'none') !== 'none') {
                $pbLines[] = "- {$ins['title']}: [{$ins['pushbackStatus']}] " . ($ins['userNote'] ?? $ins['claim'] ?? '');
            }
        }
        $prompt = "User question: {$question}\n\nUser pushbacks to honor:\n"
            . (count($pbLines) ? implode("\n", $pbLines) : 'None yet')
            . "\n\nSources:\n" . buildCompactEvidence($ws)
            . "\n\nAnswer concisely in 2-4 crisp sentences citing exact filenames and line numbers (e.g. journal-notes-2026.md:9). Explicitly mention if evidence is thin.";
        $res = callGemini((string)$cfg['apiKey'], (string)$cfg['model'], (string)$cfg['apiRevision'], (string)$cfg['systemPrompt'], $prompt);
        if ($res['ok'] && !empty($res['text'])) {
            logEvent($pdo, 'ask', (string)$cfg['model'], 'ok', (int)$res['latencyMs'], $question);
            jsonOut(200, [
                'message' => [
                    'id' => 'msg-a-' . (int)(microtime(true) * 1000),
                    'role' => 'assistant',
                    'text' => $res['text'],
                    'citations' => $local['citations'],
                    'thinWarning' => $local['thinWarning'],
                    'engine' => 'Gemini Live · ' . $cfg['model'],
                    'createdAt' => gmdate('c'),
                ],
                'meta' => metaOf($cfg, $pdo),
            ]);
        }
        logEvent($pdo, 'ask', (string)$cfg['model'], 'fallback', (int)$res['latencyMs'], (string)($res['error'] ?? 'Fallback'));
    }

    logEvent($pdo, 'ask', 'local', 'ok', 8, $question);
    jsonOut(200, [
        'message' => [
            'id' => 'msg-a-' . (int)(microtime(true) * 1000),
            'role' => 'assistant',
            'text' => $local['text'],
            'citations' => $local['citations'],
            'thinWarning' => $local['thinWarning'],
            'engine' => 'Tracy Citation Engine',
            'createdAt' => gmdate('c'),
        ],
        'meta' => metaOf($cfg, $pdo),
    ]);
}

if ($route === '/share' && $method === 'POST') {
    $body = readJsonBody();
    $snapshot = $body['snapshot'] ?? null;
    if (!is_array($snapshot)) jsonOut(400, ['error' => 'Missing snapshot']);
    $slug = 'tracy-' . bin2hex(random_bytes(4));
    $publishedAt = gmdate('Y-m-d H:i:s');
    $snapshot['slug'] = $slug;
    $strippedCount = (int)($snapshot['strippedCount'] ?? 0);
    $json = json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

    if ($pdo) {
        $stmt = $pdo->prepare("INSERT INTO tracy_shares (slug, snapshot_json, stripped_count, published_at)
            VALUES (:slug, :snap, :cnt, :pub)");
        $stmt->execute([':slug' => $slug, ':snap' => $json, ':cnt' => $strippedCount, ':pub' => $publishedAt]);
    } else {
        $file = TRACY_DATA_DIR . '/shares.json';
        $all = file_exists($file) ? (json_decode((string)file_get_contents($file), true) ?: []) : [];
        $all[$slug] = ['snapshot' => $snapshot, 'publishedAt' => gmdate('c')];
        @file_put_contents($file, json_encode($all, JSON_UNESCAPED_UNICODE), LOCK_EX);
    }
    logEvent($pdo, 'share_publish', 'privacy-shield', 'ok', 4, "Published {$slug} ({$strippedCount} stripped)");
    jsonOut(200, [
        'slug' => $slug,
        'url' => '/share/' . $slug,
        'publishedAt' => gmdate('c'),
        'strippedCount' => $strippedCount,
    ]);
}

if (preg_match('#^/share/([a-zA-Z0-9_-]+)$#', $route, $m) && $method === 'GET') {
    $slug = $m[1];
    if ($pdo) {
        $stmt = $pdo->prepare("SELECT snapshot_json, published_at FROM tracy_shares WHERE slug = :s LIMIT 1");
        $stmt->execute([':s' => $slug]);
        $row = $stmt->fetch();
        if ($row) {
            jsonOut(200, [
                'snapshot' => json_decode((string)$row['snapshot_json'], true),
                'publishedAt' => date('c', strtotime((string)$row['published_at'])),
            ]);
        }
    }
    $file = TRACY_DATA_DIR . '/shares.json';
    if (file_exists($file)) {
        $all = json_decode((string)file_get_contents($file), true) ?: [];
        if (isset($all[$slug])) jsonOut(200, $all[$slug]);
    }
    jsonOut(404, ['error' => 'Shared story not found.']);
}

// ---------------- ADMIN PANEL ROUTES ----------------

if ($route === '/admin/status' && $method === 'GET') {
    $needsSetup = empty($cfg['adminPasswordHash']);
    $out = ['authenticated' => $isAuthed, 'needsSetup' => $needsSetup];
    if ($isAuthed) {
        $out['config'] = configView($cfg, $AVAILABLE_MODELS);
        $out['db'] = getDbStatus($pdo, $appCfg, $dbError);
        $out['logs'] = getLogs($pdo);
    }
    jsonOut(200, $out);
}

if ($route === '/admin/login' && $method === 'POST') {
    $body = readJsonBody();
    $pwd = (string)($body['password'] ?? '');
    if (empty($cfg['adminPasswordHash'])) {
        if (strlen($pwd) < 6) jsonOut(400, ['error' => 'Password must be at least 6 characters.']);
        $cfg['adminPasswordHash'] = password_hash($pwd, PASSWORD_DEFAULT);
        saveSettings($pdo, $cfg);
    } elseif (!password_verify($pwd, (string)$cfg['adminPasswordHash'])) {
        jsonOut(401, ['error' => 'Incorrect admin password.']);
    }
    session_regenerate_id(true);
    $_SESSION['tracy_admin_auth'] = true;
    jsonOut(200, [
        'ok' => true,
        'authenticated' => true,
        'config' => configView($cfg, $AVAILABLE_MODELS),
        'db' => getDbStatus($pdo, $appCfg, $dbError),
    ]);
}

if ($route === '/admin/logout' && $method === 'POST') {
    $_SESSION = [];
    session_destroy();
    jsonOut(200, ['ok' => true]);
}

if (str_starts_with($route, '/admin/') && !$isAuthed) {
    jsonOut(401, ['error' => 'Admin authentication required.']);
}

if ($route === '/admin/config' && $method === 'POST') {
    $body = readJsonBody();
    if (!empty($body['clearApiKey'])) {
        $cfg['apiKey'] = '';
    } elseif (isset($body['apiKey']) && trim((string)$body['apiKey']) !== '') {
        $cfg['apiKey'] = trim((string)$body['apiKey']);
    }
    if (!empty($body['model'])) $cfg['model'] = (string)$body['model'];
    if (!empty($body['apiRevision'])) $cfg['apiRevision'] = (string)$body['apiRevision'];
    if (isset($body['systemPrompt'])) $cfg['systemPrompt'] = (string)$body['systemPrompt'];
    if (!empty($body['defaultCurrency'])) $cfg['defaultCurrency'] = (string)$body['defaultCurrency'];
    if (isset($body['customBlockedTerms']) && is_array($body['customBlockedTerms'])) {
        $cfg['customBlockedTerms'] = array_values(array_filter(array_map('trim', $body['customBlockedTerms'])));
    }
    saveSettings($pdo, $cfg);
    logEvent($pdo, 'admin_config', (string)$cfg['model'], 'ok', 2, !empty($cfg['apiKey']) ? 'API key & config saved' : 'Config updated');
    jsonOut(200, [
        'ok' => true,
        'config' => configView($cfg, $AVAILABLE_MODELS),
        'db' => getDbStatus($pdo, $appCfg, $dbError),
    ]);
}

if ($route === '/admin/test-gemini' && $method === 'POST') {
    $body = readJsonBody();
    $key = trim((string)($body['apiKey'] ?? '')) ?: (string)($cfg['apiKey'] ?? '');
    $model = trim((string)($body['model'] ?? '')) ?: (string)($cfg['model'] ?? 'gemini-4-hydrogen');
    if ($key === '') jsonOut(400, ['ok' => false, 'error' => 'Enter a Gemini API key first.']);
    $res = callGemini($key, $model, (string)$cfg['apiRevision'], 'Reply in 5 words max confirming connection.', 'Say: Tracy Gemini connection verified.');
    logEvent($pdo, 'test_gemini', $model, $res['ok'] ? 'ok' : 'error', (int)$res['latencyMs'], $res['ok'] ? "HTTP {$res['status']}" : (string)($res['error'] ?? 'Error'));
    if ($res['ok']) {
        jsonOut(200, ['ok' => true, 'model' => $model, 'status' => $res['status'], 'latencyMs' => $res['latencyMs'], 'reply' => $res['text']]);
    }
    jsonOut(200, ['ok' => false, 'model' => $model, 'status' => $res['status'], 'error' => $res['error'] ?? 'Connection failed']);
}

if ($route === '/admin/init-db' && $method === 'POST') {
    if (!$pdo) {
        jsonOut(200, [
            'ok' => false,
            'message' => 'MySQL is not connected yet: ' . $dbError,
            'db' => getDbStatus($pdo, $appCfg, $dbError),
        ]);
    }
    ensureSchema($pdo);
    jsonOut(200, [
        'ok' => true,
        'message' => 'All Tracy MySQL tables verified & installed cleanly!',
        'db' => getDbStatus($pdo, $appCfg, $dbError),
    ]);
}

if ($route === '/admin/reset-demo' && $method === 'POST') {
    saveWorkspace($pdo, null);
    logEvent($pdo, 'reset_demo', 'system', 'ok', 2, 'Cleared workspace back to starter demo');
    jsonOut(200, ['ok' => true, 'message' => 'Workspace reset cleanly! Reload Tracy to see starter pack.']);
}

if ($route === '/admin/password' && $method === 'POST') {
    $body = readJsonBody();
    if (!password_verify((string)($body['currentPassword'] ?? ''), (string)($cfg['adminPasswordHash'] ?? ''))) {
        jsonOut(400, ['error' => 'Current password is incorrect.']);
    }
    $newPwd = (string)($body['newPassword'] ?? '');
    if (strlen($newPwd) < 6) jsonOut(400, ['error' => 'New password must be at least 6 characters.']);
    $cfg['adminPasswordHash'] = password_hash($newPwd, PASSWORD_DEFAULT);
    saveSettings($pdo, $cfg);
    jsonOut(200, ['ok' => true, 'message' => 'Admin password updated successfully.']);
}

jsonOut(404, ['error' => 'API route not found: ' . $route]);
