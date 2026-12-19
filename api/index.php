<?php
/**
 * Tracy (Collecto Blueprint) — Single JSON endpoint `POST /api/`
 * Uses `docs` + `changes` tables on MySQL, HS256 JWT auth, and server-side RBAC.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');

require_once dirname(__DIR__) . '/includes/db.php';
require_once dirname(__DIR__) . '/includes/jwt.php';

$AVAILABLE_MODELS = [
    ['id' => 'gemini-4-hydrogen', 'label' => 'Gemini 4 Hydrogen (Recommended)', 'note' => 'Fast, balanced reasoning'],
    ['id' => 'gemini-4-neon', 'label' => 'Gemini 4 Neon', 'note' => 'Frontier intelligence'],
    ['id' => 'gemini-4-carbon', 'label' => 'Gemini 4 Carbon', 'note' => 'Deepest analysis'],
    ['id' => 'gemini-3.5-flash-lite', 'label' => 'Gemini 3.5 Flash-Lite', 'note' => 'Fastest & lowest cost'],
    ['id' => 'gemini-3.1-flash-lite', 'label' => 'Gemini 3.1 Flash-Lite', 'note' => 'Ultra lightweight'],
];

$DEFAULT_PROMPT = "You are Tracy, an honest, evidence-backed year-in-review analyst.\nEvery claim must tie to specific filenames and line numbers from the provided sources.\nExplicitly admit when evidence is thin or months are missing. Honor user pushbacks as ground truth.";

function ok(array $data = []): never
{
    echo json_encode(['ok' => true, 'data' => $data], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function bad(string $msg, int $code = 400): never
{
    http_response_code($code);
    echo json_encode(['ok' => false, 'error' => $msg], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

// Load DB config (api/config.local.php created by /install or local deploy zip)
$cfgPath = file_exists(__DIR__ . '/config.local.php')
    ? __DIR__ . '/config.local.php'
    : __DIR__ . '/config.example.php';
$appCfg = require $cfgPath;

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
        ensure_schema($pdo);
    } else {
        $dbError = 'Run /install to connect MySQL (using JSON fallback for now).';
    }
} catch (Throwable $e) {
    $pdo = null;
    $dbError = $e->getMessage();
}

// Ensure default users & configPrivate exist
seed_default_users($pdo);

$priv = doc_get($pdo, 'config', 'configPrivate');
if (!$priv) {
    $priv = [
        'jwtSecret' => bin2hex(random_bytes(24)),
        'apiKey' => (string)($appCfg['gemini_api_key'] ?? ''),
        'model' => 'gemini-4-hydrogen',
        'apiRevision' => '2026-05-20',
        'systemPrompt' => $DEFAULT_PROMPT,
        'allowPublicDemo' => true,
        'defaultCurrency' => '₹',
        'customBlockedTerms' => ['therapy', 'salary', 'medical', 'password'],
    ];
    doc_set($pdo, 'config', 'configPrivate', $priv, 'system');
} elseif (empty($priv['apiKey']) && !empty($appCfg['gemini_api_key'])) {
    $priv['apiKey'] = (string)$appCfg['gemini_api_key'];
    doc_set($pdo, 'config', 'configPrivate', $priv, 'system');
}
$jwtSecret = (string)($priv['jwtSecret'] ?? 'tracy-default-secret-change-me');

function perms_for(string $role): array
{
    if ($role === 'admin') {
        return ['app.use', 'workspace.edit', 'ai.run', 'story.publish', 'admin.view', 'admin.config', 'admin.users', 'admin.db'];
    }
    return ['app.use', 'workspace.edit', 'ai.run', 'story.publish'];
}

function mask_key(string $k): string
{
    if ($k === '') return '';
    return strlen($k) <= 8 ? '••••' : substr($k, 0, 4) . '••••' . substr($k, -4);
}

function default_app_settings(): array
{
    return [
        'appName' => 'Tracy',
        'tagline' => 'Year-in-Review Analyst',
        'version' => '2.0.0',
        'defaultLang' => 'en',
        'enableVoice' => true,
        'autoSendVoice' => true,
        'enableTts' => true,
        'realtimeTranslate' => true,
        'showLangSwitcher' => true,
        'showEngineBadge' => true,
        'showThemeToggle' => true,
        'showAdminButton' => true,
        'showQuickFab' => true,
        'showBottomBadges' => true,
        'showInstallPrompt' => true,
        'showStoryFileShare' => true,
        'speechLocale' => 'en-IN',
        'currency' => '₹',
    ];
}

function lang_instruction(string $lang): string
{
    return match ($lang) {
        'hi' => 'Respond strictly in simple, natural Hindi (Devanagari script). Keep filenames/citations in English.',
        'hinglish' => 'Respond strictly in natural Hinglish (conversational Hindi written in Roman English letters mixed with English terms). Keep filenames/citations exact.',
        default => 'Respond clearly in concise, warm English.',
    };
}

function config_view(array $priv, array $models): array
{
    $settings = array_merge(default_app_settings(), is_array($priv['appSettings'] ?? null) ? $priv['appSettings'] : []);
    return [
        'hasApiKey' => !empty($priv['apiKey']),
        'apiKeyMasked' => mask_key((string)($priv['apiKey'] ?? '')),
        'model' => $priv['model'] ?? 'gemini-4-hydrogen',
        'apiRevision' => $priv['apiRevision'] ?? '2026-05-20',
        'systemPrompt' => $priv['systemPrompt'] ?? '',
        'allowPublicDemo' => (bool)($priv['allowPublicDemo'] ?? true),
        'defaultCurrency' => $priv['defaultCurrency'] ?? '₹',
        'customBlockedTerms' => array_values($priv['customBlockedTerms'] ?? []),
        'appSettings' => $settings,
        'availableModels' => $models,
    ];
}

function meta_of(array $priv, ?PDO $pdo): array
{
    $settings = array_merge(default_app_settings(), is_array($priv['appSettings'] ?? null) ? $priv['appSettings'] : []);
    return [
        'engine' => !empty($priv['apiKey']) ? 'gemini' : 'local',
        'model' => $priv['model'] ?? 'gemini-4-hydrogen',
        'geminiConfigured' => !empty($priv['apiKey']),
        'dbConnected' => $pdo !== null,
        'storageMode' => $pdo ? 'mysql' : 'json',
        'settings' => $settings,
    ];
}

function db_status(?PDO $pdo, array $appCfg, string $dbError): array
{
    $sync = changes_since($pdo, 0);
    return [
        'connected' => $pdo !== null,
        'storageMode' => $pdo ? 'mysql' : 'json',
        'database' => $appCfg['db_name'] ?? 'hickter_tracych',
        'host' => $appCfg['db_host'] ?? 'localhost',
        'error' => $dbError ?: null,
        'rev' => $sync['rev'],
        'tables' => [
            ['name' => 'docs (users)', 'rows' => doc_count($pdo, 'users')],
            ['name' => 'docs (workspaces)', 'rows' => doc_count($pdo, 'workspaces')],
            ['name' => 'docs (shares)', 'rows' => doc_count($pdo, 'shares')],
            ['name' => 'docs (auditLog)', 'rows' => doc_count($pdo, 'auditLog')],
            ['name' => 'changes (realtime)', 'rows' => $sync['rev']],
        ],
    ];
}

function audit_log(?PDO $pdo, string $action, string $engine, string $status, int $latencyMs, string $note): void
{
    $id = 'log-' . (int)(microtime(true) * 1000) . '-' . random_int(10, 99);
    doc_set($pdo, 'auditLog', $id, [
        'id' => $id,
        'timestamp' => gmdate('c'),
        'action' => $action,
        'engine' => $engine,
        'status' => $status,
        'latencyMs' => $latencyMs,
        'note' => mb_substr($note, 0, 220),
    ], 'system');
}

function call_gemini(string $apiKey, string $model, string $rev, string $sys, string $input): array
{
    $ch = curl_init('https://generativelanguage.googleapis.com/v1beta/interactions');
    $t0 = microtime(true);
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => [
            'x-goog-api-key: ' . $apiKey,
            'Content-Type: application/json',
            'Api-Revision: ' . ($rev ?: '2026-05-20'),
        ],
        CURLOPT_POSTFIELDS => json_encode([
            'model' => $model ?: 'gemini-4-hydrogen',
            'system_instruction' => $sys,
            'input' => $input,
        ], JSON_UNESCAPED_UNICODE),
        CURLOPT_TIMEOUT => 45,
        CURLOPT_CONNECTTIMEOUT => 10,
    ]);
    $raw = curl_exec($ch);
    $err = curl_error($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $ms = (int)round((microtime(true) - $t0) * 1000);
    curl_close($ch);

    if ($raw === false) return ['ok' => false, 'status' => 0, 'latencyMs' => $ms, 'error' => 'cURL: ' . $err];
    $json = json_decode((string)$raw, true);
    if ($status < 200 || $status >= 300) {
        return ['ok' => false, 'status' => $status, 'latencyMs' => $ms, 'error' => $json['error']['message'] ?? "HTTP {$status}"];
    }
    $steps = $json['steps'] ?? [];
    $text = '';
    for ($i = count($steps) - 1; $i >= 0; $i--) {
        if (($steps[$i]['type'] ?? '') === 'model_output') {
            $parts = [];
            foreach (($steps[$i]['content'] ?? []) as $p) {
                if (($p['type'] ?? '') === 'text' && isset($p['text'])) $parts[] = (string)$p['text'];
            }
            $text = $text === '' ? implode("\n", $parts) : implode("\n", $parts) . "\n" . $text;
        } elseif ($text !== '') break;
    }
    return ['ok' => true, 'status' => $status, 'latencyMs' => $ms, 'text' => trim($text)];
}

function evidence_text(array $ws): string
{
    $out = [];
    foreach (array_slice($ws['sources'] ?? [], 0, 8) as $s) {
        $lines = explode("\n", (string)($s['content'] ?? ''));
        $buf = [];
        foreach (array_slice($lines, 0, 45) as $i => $l) $buf[] = 'L' . ($i + 1) . ': ' . $l;
        $out[] = "=== {$s['name']} ===\n" . implode("\n", $buf);
    }
    return implode("\n\n", $out);
}

function find_matching_citations(string $question, array $ws): array
{
    $q = mb_strtolower($question);
    $synonyms = [
        'this month' => ['2026-12', 'dec', 'december', '2026-11', 'nov'],
        'is mahine' => ['2026-12', 'dec', 'december', '2026-11', 'nov'],
        'इस महीने' => ['2026-12', 'dec', 'december', '2026-11', 'nov'],
        'kharch' => ['csv', 'amount', 'spend', '₹', 'inr', 'saas', 'cost'],
        'खर्च' => ['csv', 'amount', 'spend', '₹', 'inr', 'saas', 'cost'],
        'spend' => ['csv', 'amount', 'spend', '₹', 'inr', 'saas'],
        'meeting' => ['ics', 'call', 'sync', 'calendar', 'late'],
        'मीटिंग' => ['ics', 'call', 'sync', 'calendar', 'late'],
        'drain' => ['late', 'burnout', 'coffee', 'hotfix', '2026-09', '2026-03'],
        'november' => ['nov', '2026-11', 'thin', 'missing'],
        'december' => ['dec', '2026-12'],
        'march' => ['mar', '2026-03'],
        'april' => ['apr', '2026-04'],
        'may' => ['may', '2026-05'],
        'september' => ['sep', '2026-09'],
        'october' => ['oct', '2026-10'],
    ];
    $terms = [];
    foreach ($synonyms as $k => $vals) {
        if (mb_strpos($q, $k) !== false) $terms = array_merge($terms, $vals);
    }
    foreach (preg_split('/\W+/u', $q) ?: [] as $w) {
        if (mb_strlen($w) > 3 && !in_array($w, ['what', 'went', 'this', 'with', 'that', 'from', 'have', 'about', 'month', 'were', 'your'], true)) {
            $terms[] = $w;
        }
    }
    $terms = array_values(array_unique($terms));
    $scored = [];
    foreach (($ws['sources'] ?? []) as $src) {
        if (!empty($src['isPrivate'])) continue;
        $lines = explode("\n", (string)($src['content'] ?? ''));
        $nameLower = mb_strtolower((string)($src['name'] ?? ''));
        foreach ($lines as $idx => $line) {
            $trim = trim($line);
            if ($trim === '' || stripos($trim, '[PRIVATE]') !== false || stripos($trim, '#private') !== false) continue;
            $hay = mb_strtolower($trim . ' ' . $nameLower);
            $score = 0;
            foreach ($terms as $t) {
                if ($t !== '' && mb_strpos($hay, $t) !== false) $score += 2;
            }
            if ($score > 0) {
                $date = '';
                if (preg_match('/(20\d{2}-\d{2}-\d{2})/', $trim, $dm)) $date = $dm[1];
                $scored[] = [
                    'score' => $score,
                    'citation' => [
                        'id' => 'fc-' . $src['id'] . '-' . ($idx + 1),
                        'sourceId' => $src['id'],
                        'sourceName' => $src['name'],
                        'lineStart' => $idx + 1,
                        'lineEnd' => $idx + 1,
                        'date' => $date,
                        'quote' => mb_substr($trim, 0, 170),
                    ],
                ];
            }
        }
    }
    usort($scored, fn($a, $b) => $b['score'] <=> $a['score']);
    $out = array_map(fn($x) => $x['citation'], array_slice($scored, 0, 3));
    if (count($out) === 0) {
        foreach (($ws['insights'] ?? []) as $i) {
            foreach (($i['citations'] ?? []) as $c) {
                $out[] = $c;
                if (count($out) >= 2) break 2;
            }
        }
    }
    return $out;
}

function local_answer(string $question, array $ws, string $lang = 'en'): array
{
    $q = mb_strtolower($question);
    $monthly = $ws['monthly'] ?? [];
    $nonThin = array_values(array_filter($monthly, fn($m) => empty($m['thinEvidence'])));
    usort($nonThin, fn($a, $b) => ($a['energy'] ?? 0) <=> ($b['energy'] ?? 0));
    $m1 = $nonThin[0] ?? null;
    $m2 = $nonThin[1] ?? null;
    $thinMonths = array_map(fn($m) => $m['month'], array_filter($monthly, fn($m) => !empty($m['thinEvidence'])));
    $found = find_matching_citations($question, $ws);
    $lead = $found[0] ?? null;

    if (preg_match('/drain|worst|burnout|exhaust|tiring|thak|थक|मुश्किल/u', $q)) {
        $text = match ($lang) {
            'hi' => sprintf("सबसे ज़्यादा थकाने वाले महीने **%s** (ऊर्जा %d/100, भार %d/100) और **%s** (ऊर्जा %d/100) रहे। देर रात की मीटिंग और अचानक बढ़े काम से खर्च भी बढ़ा।", $m1['month'] ?? 'Sep', $m1['energy'] ?? 0, $m1['load'] ?? 0, $m2['month'] ?? 'Mar', $m2['energy'] ?? 0),
            'hinglish' => sprintf("Sabse draining months **%s** (energy %d/100, load %d/100) aur **%s** (energy %d/100) rahe. Late-night meetings aur scope creep se energy giri aur stress spend badha.", $m1['month'] ?? 'Sep', $m1['energy'] ?? 0, $m1['load'] ?? 0, $m2['month'] ?? 'Mar', $m2['energy'] ?? 0),
            default => sprintf("Your **most draining months** were **%s** (energy %d/100, load %d/100, %d meetings) and **%s** (energy %d/100, load %d/100).\n\nWhy: Late-night meetings overlapped with scope creep and stress spend (%s%s in %s).", $m1['month'] ?? 'Sep', $m1['energy'] ?? 0, $m1['load'] ?? 0, $m1['meetings'] ?? 0, $m2['month'] ?? 'Mar', $m2['energy'] ?? 0, $m2['load'] ?? 0, $ws['currency'] ?? '₹', number_format((float)($m1['spend'] ?? 0)), $m1['month'] ?? 'Sep'),
        };
        return [
            'text' => $text,
            'citations' => $found,
            'thinWarning' => count($thinMonths) ? implode(', ', $thinMonths) . ' has thin evidence and is excluded from ranking.' : null,
        ];
    }
    if (preg_match('/thin|weak|missing|gap|कम|अधूरा/u', $q)) {
        $lines = array_map(fn($f) => "• **{$f['area']}:** {$f['reason']}", $ws['thinFlags'] ?? []);
        return [
            'text' => ($lang === 'hi' ? "जहाँ मेरे पास **सबूत कम हैं**:\n\n" : ($lang === 'hinglish' ? "Jahan evidence **weak hai**:\n\n" : "Where my evidence is **honestly weakest**:\n\n")) . implode("\n", $lines),
            'citations' => [],
            'thinWarning' => 'Flagged proactively so Tracy refuses to invent missing data.',
        ];
    }
    $text = match ($lang) {
        'hi' => sprintf("आपकी %d फ़ाइलों में **\"%s\"** के लिए सबसे सटीक प्रमाण **%s:%d** पर मिला — \"%s\"।", count($ws['sources'] ?? []), $question, $lead['sourceName'] ?? 'logs', $lead['lineStart'] ?? 1, $lead['quote'] ?? ($ws['headlineSummary'] ?? '')),
        'hinglish' => sprintf("Aapki %d files me **\"%s\"** ke liye best match **%s:%d** par mila — \"%s\".", count($ws['sources'] ?? []), $question, $lead['sourceName'] ?? 'logs', $lead['lineStart'] ?? 1, $lead['quote'] ?? ($ws['headlineSummary'] ?? '')),
        default => sprintf("Across your %d files for **\"%s\"**, the closest matching line is **%s:%d** — \"%s\".", count($ws['sources'] ?? []), $question, $lead['sourceName'] ?? 'your logs', $lead['lineStart'] ?? 1, $lead['quote'] ?? ($ws['headlineSummary'] ?? '')),
    };
    return [
        'text' => $text,
        'citations' => $found,
        'thinWarning' => count($thinMonths) ? 'Thin evidence month: ' . implode(', ', $thinMonths) . '.' : null,
    ];
}

// Parse JSON body (Collecto single-endpoint pattern)
$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) $body = [];
$action = (string)($body['action'] ?? ($_GET['action'] ?? ''));
if ($action === '') bad('Missing action parameter.');

// Verify JWT if sent
$token = bearer_token();
$claims = $token ? jwt_verify($token, $jwtSecret) : null;

function require_auth(?array $claims): array
{
    if (!$claims) bad('Sign in required.', 401);
    return $claims;
}

function require_admin(?array $claims): array
{
    $c = require_auth($claims);
    if (($c['role'] ?? '') !== 'admin') bad('Admin access required.', 403);
    return $c;
}

// ---------------- ACTION ROUTER ----------------

switch ($action) {
    case 'public.health':
        $sync = changes_since($pdo, 0);
        ok(['ok' => true, 'meta' => meta_of($priv, $pdo), 'rev' => $sync['rev']]);

    case 'public.shareGet':
        $slug = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($body['slug'] ?? ''));
        $item = $slug ? doc_get($pdo, 'shares', $slug) : null;
        if (!$item) bad('Shared story not found.', 404);
        ok($item);

    case 'public.fileGet':
        $slug = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($body['slug'] ?? ''));
        $item = $slug ? doc_get($pdo, 'fileShares', $slug) : null;
        if (!$item || empty($item['enabled'])) bad('This public file link is disabled or does not exist.', 404);
        ok($item);

    case 'public.feed':
        // Strictly returns ONLY explicitly published stories & enabled public files (zero private data!)
        $announcements = [];
        foreach (doc_list($pdo, 'shares', 30) as $sh) {
            $snap = $sh['snapshot'] ?? null;
            if (!is_array($snap)) continue;
            $announcements[] = [
                'id' => (string)($snap['slug'] ?? $sh['id'] ?? ''),
                'slug' => (string)($snap['slug'] ?? $sh['id'] ?? ''),
                'title' => (string)($snap['title'] ?? 'Public Year Story'),
                'subtitle' => (string)($snap['subtitle'] ?? ''),
                'year' => (string)($snap['year'] ?? '2026'),
                'slideCount' => count($snap['slides'] ?? []),
                'strippedCount' => (int)($snap['strippedCount'] ?? 0),
                'publishedAt' => (string)($sh['publishedAt'] ?? gmdate('c')),
                'slides' => array_slice($snap['slides'] ?? [], 0, 6),
                'url' => '/share/' . (string)($snap['slug'] ?? $sh['id'] ?? ''),
            ];
        }
        usort($announcements, fn($a, $b) => strcmp($b['publishedAt'], $a['publishedAt']));

        $files = [];
        $events = [];
        foreach (doc_list($pdo, 'fileShares', 60) as $fs) {
            if (empty($fs['enabled']) || !is_array($fs['file'] ?? null)) continue;
            $f = $fs['file'];
            $slug = (string)($fs['slug'] ?? $fs['id'] ?? '');
            $files[] = [
                'id' => $slug,
                'slug' => $slug,
                'name' => (string)($f['name'] ?? 'file'),
                'kind' => (string)($f['kind'] ?? 'note'),
                'dateRange' => (string)($f['dateRange'] ?? '2026'),
                'lineCount' => (int)($f['lineCount'] ?? 0),
                'strippedCount' => (int)($f['strippedCount'] ?? 0),
                'updatedAt' => (string)($fs['updatedAt'] ?? gmdate('c')),
                'url' => '/file/' . $slug,
            ];
            // Extract public dated events from enabled files only
            $content = (string)($f['content'] ?? '');
            $lines = explode("\n", $content);
            foreach ($lines as $idx => $ln) {
                if (str_contains($ln, '[private passage removed]')) continue;
                if (preg_match('/^SUMMARY:(.+)$/i', trim($ln), $sm)) {
                    $dt = '';
                    if ($idx > 0 && preg_match('/DTSTART:(\d{4})(\d{2})(\d{2})/i', $lines[$idx - 1], $dm)) {
                        $dt = "{$dm[1]}-{$dm[2]}-{$dm[3]}";
                    }
                    $events[] = [
                        'id' => "ev-{$slug}-{$idx}",
                        'date' => $dt ?: (string)($f['dateRange'] ?? '2026'),
                        'title' => trim($sm[1]),
                        'sourceName' => (string)($f['name'] ?? 'calendar'),
                        'url' => '/file/' . $slug,
                    ];
                } elseif (preg_match('/^(20\d{2}-\d{2}-\d{2})[,:\s]+(.{6,110})/', trim($ln), $em)) {
                    $events[] = [
                        'id' => "ev-{$slug}-{$idx}",
                        'date' => $em[1],
                        'title' => trim($em[2]),
                        'sourceName' => (string)($f['name'] ?? 'log'),
                        'url' => '/file/' . $slug,
                    ];
                }
            }
        }
        usort($events, fn($a, $b) => strcmp($b['date'], $a['date']));

        ok([
            'announcements' => $announcements,
            'files' => $files,
            'events' => array_slice($events, 0, 24),
            'meta' => meta_of($priv, $pdo),
        ]);

    case 'auth.login':
        $username = strtolower(trim((string)($body['username'] ?? '')));
        $password = (string)($body['password'] ?? '');
        $u = $username ? doc_get($pdo, 'users', $username) : null;
        if (!$u || empty($u['active']) || !password_verify($password, (string)($u['passwordHash'] ?? ''))) {
            bad('Invalid username or password.', 401);
        }
        $u['lastLoginAt'] = gmdate('c');
        doc_set($pdo, 'users', $username, $u, $username);
        $role = (string)($u['role'] ?? 'user');
        $userOut = ['id' => $u['id'], 'username' => $u['username'], 'name' => $u['name'], 'role' => $role, 'perms' => perms_for($role)];
        $jwt = jwt_sign(['sub' => $u['username'], 'role' => $role, 'name' => $u['name']], $jwtSecret);
        audit_log($pdo, 'auth.login', $role, 'ok', 2, "Signed in: {$username}");
        ok(['token' => $jwt, 'user' => $userOut]);

    case 'auth.session':
        $c = require_auth($claims);
        $u = doc_get($pdo, 'users', (string)$c['sub']);
        if (!$u || empty($u['active'])) bad('Account disabled.', 401);
        $role = (string)($u['role'] ?? 'user');
        $sync = changes_since($pdo, 0);
        ok([
            'user' => ['id' => $u['id'], 'username' => $u['username'], 'name' => $u['name'], 'role' => $role, 'perms' => perms_for($role)],
            'meta' => meta_of($priv, $pdo),
            'rev' => $sync['rev'],
        ]);

    case 'sync.changes':
        require_auth($claims);
        $since = (int)($body['sinceRev'] ?? 0);
        $sync = changes_since($pdo, $since);
        ok(['rev' => $sync['rev'], 'changedCols' => $sync['changedCols'], 'meta' => meta_of($priv, $pdo)]);

    case 'workspace.get':
        require_auth($claims);
        $sync = changes_since($pdo, 0);
        ok(['workspace' => doc_get($pdo, 'workspaces', 'default'), 'meta' => meta_of($priv, $pdo), 'rev' => $sync['rev']]);

    case 'workspace.save':
        $c = require_auth($claims);
        $ws = $body['workspace'] ?? null;
        if (!is_array($ws)) bad('Invalid workspace payload.');
        $rev = doc_set($pdo, 'workspaces', 'default', $ws, (string)$c['sub']);
        ok(['ok' => true, 'rev' => $rev]);

    case 'workspace.reset':
        require_auth($claims);
        $sync = changes_since($pdo, 0);
        ok(['ok' => true, 'rev' => $sync['rev'], 'meta' => meta_of($priv, $pdo)]);

    case 'ai.analyze':
        $c = require_auth($claims);
        $ws = $body['workspace'] ?? null;
        if (!is_array($ws)) bad('Missing workspace.');
        $ws['lastAnalyzedAt'] = gmdate('c');
        $note = 'Refreshed via built-in Citation Engine (add Gemini key in /admin for live LLM).';
        if (!empty($priv['apiKey'])) {
            $prompt = "Analyze this user's year files and return ONLY valid JSON with keys: headlineSummary, honestCaveat. Be honest and note thin evidence.\n\nSOURCES:\n" . evidence_text($ws);
            $r = call_gemini((string)$priv['apiKey'], (string)$priv['model'], (string)$priv['apiRevision'], (string)$priv['systemPrompt'], $prompt);
            if ($r['ok'] && !empty($r['text'])) {
                $clean = trim((string)preg_replace('/^```json\s*|\s*```$/i', '', $r['text']));
                $parsed = json_decode($clean, true);
                if (is_array($parsed)) {
                    if (!empty($parsed['headlineSummary'])) $ws['headlineSummary'] = $parsed['headlineSummary'];
                    if (!empty($parsed['honestCaveat'])) $ws['honestCaveat'] = $parsed['honestCaveat'];
                }
                $ws['engine'] = 'gemini';
                $ws['engineLabel'] = "Gemini Live ({$priv['model']})";
                $note = "Live Gemini analysis complete ({$r['latencyMs']}ms)";
                audit_log($pdo, 'ai.analyze', (string)$priv['model'], 'ok', (int)$r['latencyMs'], 'Live synthesis');
            } else {
                audit_log($pdo, 'ai.analyze', (string)$priv['model'], 'fallback', (int)$r['latencyMs'], (string)($r['error'] ?? ''));
                $note = 'Gemini fallback — refreshed via Citation Engine.';
            }
        } else {
            audit_log($pdo, 'ai.analyze', 'local', 'ok', 9, 'Citation Engine refresh');
        }
        $rev = doc_set($pdo, 'workspaces', 'default', $ws, (string)$c['sub']);
        ok(['workspace' => $ws, 'meta' => meta_of($priv, $pdo), 'note' => $note, 'rev' => $rev]);

    case 'ai.ask':
        require_auth($claims);
        $question = trim((string)($body['question'] ?? ''));
        $ws = $body['workspace'] ?? null;
        $lang = (string)($body['lang'] ?? ($priv['appSettings']['defaultLang'] ?? 'en'));
        if (!in_array($lang, ['en', 'hinglish', 'hi'], true)) $lang = 'en';
        if ($question === '' || !is_array($ws)) bad('Missing question or workspace.');
        $local = local_answer($question, $ws, $lang);
        if (!empty($priv['apiKey'])) {
            $pbs = [];
            foreach (($ws['insights'] ?? []) as $ins) {
                if (($ins['pushbackStatus'] ?? 'none') !== 'none') {
                    $pbs[] = "- {$ins['title']}: [{$ins['pushbackStatus']}] " . ($ins['userNote'] ?? $ins['claim'] ?? '');
                }
            }
            $langRule = lang_instruction($lang);
            $prompt = "Question: {$question}\nLanguage rule: {$langRule}\nUser pushbacks:\n" . (count($pbs) ? implode("\n", $pbs) : 'None') . "\n\nSources:\n" . evidence_text($ws) . "\n\nAnswer concisely in 2-4 crisp sentences citing exact filenames and line numbers. Mention thin evidence explicitly.";
            $r = call_gemini((string)$priv['apiKey'], (string)$priv['model'], (string)$priv['apiRevision'], (string)$priv['systemPrompt'] . "\n" . $langRule, $prompt);
            if ($r['ok'] && !empty($r['text'])) {
                audit_log($pdo, 'ai.ask', (string)$priv['model'], 'ok', (int)$r['latencyMs'], "[{$lang}] " . $question);
                ok([
                    'message' => [
                        'id' => 'msg-a-' . (int)(microtime(true) * 1000),
                        'role' => 'assistant',
                        'text' => $r['text'],
                        'citations' => $local['citations'],
                        'thinWarning' => $local['thinWarning'],
                        'engine' => "Gemini Live · {$priv['model']} · " . strtoupper($lang),
                        'createdAt' => gmdate('c'),
                    ],
                    'meta' => meta_of($priv, $pdo),
                ]);
            }
            audit_log($pdo, 'ai.ask', (string)$priv['model'], 'fallback', (int)$r['latencyMs'], (string)($r['error'] ?? ''));
        }
        audit_log($pdo, 'ai.ask', 'local', 'ok', 7, "[{$lang}] " . $question);
        ok([
            'message' => [
                'id' => 'msg-a-' . (int)(microtime(true) * 1000),
                'role' => 'assistant',
                'text' => $local['text'],
                'citations' => $local['citations'],
                'thinWarning' => $local['thinWarning'],
                'engine' => 'Tracy Citation Engine · ' . strtoupper($lang),
                'createdAt' => gmdate('c'),
            ],
            'meta' => meta_of($priv, $pdo),
        ]);

    case 'ai.translate':
        require_auth($claims);
        $text = trim((string)($body['text'] ?? ''));
        $target = (string)($body['targetLang'] ?? 'hinglish');
        if (!in_array($target, ['en', 'hinglish', 'hi'], true)) $target = 'hinglish';
        if ($text === '') bad('Missing text.');
        if (!empty($priv['apiKey'])) {
            $rule = lang_instruction($target);
            $r = call_gemini((string)$priv['apiKey'], (string)$priv['model'], (string)$priv['apiRevision'], "You are a realtime translator. {$rule} Output ONLY the translated text preserving markdown bolding and filenames.", $text);
            if ($r['ok'] && !empty($r['text'])) {
                ok(['text' => $r['text'], 'engine' => "Gemini Live ({$target})"]);
            }
        }
        ok(['text' => $text, 'engine' => 'original']);

    case 'story.publish':
        $c = require_auth($claims);
        $snap = $body['snapshot'] ?? null;
        if (!is_array($snap)) bad('Missing snapshot.');
        $slug = 'tracy-' . bin2hex(random_bytes(4));
        $snap['slug'] = $slug;
        $publishedAt = gmdate('c');
        doc_set($pdo, 'shares', $slug, ['snapshot' => $snap, 'publishedAt' => $publishedAt], (string)$c['sub']);
        audit_log($pdo, 'story.publish', 'privacy-shield', 'ok', 4, "Published {$slug}");
        ok(['slug' => $slug, 'url' => '/share/' . $slug, 'publishedAt' => $publishedAt, 'strippedCount' => (int)($snap['strippedCount'] ?? 0)]);

    case 'file.shareToggle':
        $c = require_auth($claims);
        $enabled = !empty($body['enabled']);
        $slug = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)($body['existingSlug'] ?? ''));
        if ($slug === '') $slug = 'file-' . bin2hex(random_bytes(4));
        $rawContent = (string)($body['content'] ?? '');
        $lines = explode("\n", $rawContent);
        $clean = [];
        $stripped = 0;
        $inPriv = false;
        foreach ($lines as $ln) {
            if (stripos($ln, '[PRIVATE]') !== false) $inPriv = true;
            if ($inPriv || stripos($ln, '#private') !== false) {
                $stripped++;
                $clean[] = '[private passage removed]';
                if (stripos($ln, '[/PRIVATE]') !== false) $inPriv = false;
                continue;
            }
            $clean[] = $ln;
        }
        $updatedAt = gmdate('c');
        doc_set($pdo, 'fileShares', $slug, [
            'enabled' => $enabled,
            'slug' => $slug,
            'updatedAt' => $updatedAt,
            'file' => [
                'name' => (string)($body['name'] ?? 'file.txt'),
                'kind' => (string)($body['kind'] ?? 'note'),
                'dateRange' => (string)($body['dateRange'] ?? '2026'),
                'lineCount' => count($clean),
                'strippedCount' => $stripped,
                'content' => implode("\n", $clean),
            ],
        ], (string)$c['sub']);
        audit_log($pdo, 'file.shareToggle', $enabled ? 'public-on' : 'public-off', 'ok', 3, "{$slug} · " . (string)($body['name'] ?? ''));
        ok([
            'enabled' => $enabled,
            'slug' => $slug,
            'url' => '/file/' . $slug,
            'strippedCount' => $stripped,
            'updatedAt' => $updatedAt,
        ]);

    case 'admin.overview':
        require_admin($claims);
        $users = array_map(function ($u) {
            unset($u['passwordHash']);
            return $u;
        }, doc_list($pdo, 'users', 50));
        $logs = doc_list($pdo, 'auditLog', 35);
        usort($logs, fn($a, $b) => strcmp((string)($b['timestamp'] ?? ''), (string)($a['timestamp'] ?? '')));
        $sync = changes_since($pdo, 0);
        ok([
            'config' => config_view($priv, $AVAILABLE_MODELS),
            'db' => db_status($pdo, $appCfg, $dbError),
            'logs' => array_slice($logs, 0, 30),
            'users' => $users,
            'stats' => [
                'shares' => doc_count($pdo, 'shares'),
                'docs' => doc_count($pdo, 'workspaces') + doc_count($pdo, 'users') + doc_count($pdo, 'shares'),
                'changes' => $sync['rev'],
                'apiCalls' => count($logs),
            ],
        ]);

    case 'admin.configSave':
        require_admin($claims);
        if (!empty($body['clearApiKey'])) $priv['apiKey'] = '';
        elseif (isset($body['apiKey']) && trim((string)$body['apiKey']) !== '') $priv['apiKey'] = trim((string)$body['apiKey']);
        if (!empty($body['model'])) $priv['model'] = (string)$body['model'];
        if (!empty($body['apiRevision'])) $priv['apiRevision'] = (string)$body['apiRevision'];
        if (isset($body['systemPrompt'])) $priv['systemPrompt'] = (string)$body['systemPrompt'];
        if (!empty($body['defaultCurrency'])) $priv['defaultCurrency'] = (string)$body['defaultCurrency'];
        if (isset($body['customBlockedTerms']) && is_array($body['customBlockedTerms'])) {
            $priv['customBlockedTerms'] = array_values(array_filter(array_map('trim', $body['customBlockedTerms'])));
        }
        if (isset($body['appSettings']) && is_array($body['appSettings'])) {
            $priv['appSettings'] = array_merge(default_app_settings(), $priv['appSettings'] ?? [], $body['appSettings']);
        }
        doc_set($pdo, 'config', 'configPrivate', $priv, 'admin');
        audit_log($pdo, 'admin.configSave', (string)$priv['model'], 'ok', 3, !empty($priv['apiKey']) ? 'API key updated' : 'Config updated');
        ok(['config' => config_view($priv, $AVAILABLE_MODELS), 'db' => db_status($pdo, $appCfg, $dbError)]);

    case 'admin.testGemini':
        require_admin($claims);
        $key = trim((string)($body['apiKey'] ?? '')) ?: (string)($priv['apiKey'] ?? '');
        $model = trim((string)($body['model'] ?? '')) ?: (string)($priv['model'] ?? 'gemini-4-hydrogen');
        if ($key === '') bad('Enter a Gemini API key first.');
        $r = call_gemini($key, $model, (string)$priv['apiRevision'], 'Reply in 5 words max confirming connection.', 'Say: Tracy Gemini connection verified.');
        audit_log($pdo, 'admin.testGemini', $model, $r['ok'] ? 'ok' : 'error', (int)$r['latencyMs'], $r['ok'] ? "HTTP {$r['status']}" : (string)($r['error'] ?? ''));
        ok($r['ok']
            ? ['ok' => true, 'model' => $model, 'status' => $r['status'], 'latencyMs' => $r['latencyMs'], 'reply' => $r['text']]
            : ['ok' => false, 'model' => $model, 'status' => $r['status'], 'error' => $r['error'] ?? 'Failed']);

    case 'admin.initDb':
        require_admin($claims);
        if (!$pdo) ok(['ok' => false, 'message' => 'MySQL not connected: ' . $dbError, 'db' => db_status($pdo, $appCfg, $dbError)]);
        ensure_schema($pdo);
        ok(['ok' => true, 'message' => 'Collecto `docs` & `changes` schema verified cleanly!', 'db' => db_status($pdo, $appCfg, $dbError)]);

    case 'admin.resetDemo':
        require_admin($claims);
        audit_log($pdo, 'admin.resetDemo', 'system', 'ok', 2, 'Reset demo requested');
        ok(['ok' => true, 'message' => 'Demo reset ready! Switch pack in User App.']);

    case 'admin.userSave':
        require_admin($claims);
        $username = strtolower(preg_replace('/[^a-zA-Z0-9._-]/', '', (string)($body['username'] ?? '')));
        if ($username === '') bad('Valid username required.');
        $existing = doc_get($pdo, 'users', $username) ?: [];
        $hash = $existing['passwordHash'] ?? '';
        if (!empty($body['password'])) {
            if (strlen((string)$body['password']) < 6) bad('Password must be at least 6 characters.');
            $hash = password_hash((string)$body['password'], PASSWORD_DEFAULT);
        }
        if ($hash === '') bad('Password required for new user.');
        $role = (($body['role'] ?? 'user') === 'admin') ? 'admin' : 'user';
        doc_set($pdo, 'users', $username, [
            'id' => $username,
            'username' => $username,
            'name' => trim((string)($body['name'] ?? $username)),
            'role' => $role,
            'passwordHash' => $hash,
            'active' => (bool)($body['active'] ?? true),
            'createdAt' => $existing['createdAt'] ?? gmdate('c'),
            'lastLoginAt' => $existing['lastLoginAt'] ?? null,
        ], 'admin');
        $users = array_map(function ($u) {
            unset($u['passwordHash']);
            return $u;
        }, doc_list($pdo, 'users', 50));
        ok(['ok' => true, 'users' => $users]);

    default:
        bad('Unknown action: ' . $action, 404);
}
