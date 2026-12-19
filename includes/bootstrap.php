<?php
/**
 * Tracy — Shared Runtime Bootstrap & Config Helpers.
 *
 * Loads local config (`api/config.local.php` or `api/config.example.php`),
 * establishes the MySQL PDO connection with automatic JSON fallback, seeds
 * default accounts, and exposes metadata/audit helpers to all route modules.
 */
declare(strict_types=1);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/jwt.php';
require_once __DIR__ . '/http.php';
require_once __DIR__ . '/seed_public.php';

const TRACY_AVAILABLE_MODELS = [
    ['id' => 'gemini-4-hydrogen', 'label' => 'Gemini 4 Hydrogen (Recommended)', 'note' => 'Fast, balanced reasoning'],
    ['id' => 'gemini-4-neon', 'label' => 'Gemini 4 Neon', 'note' => 'Frontier intelligence'],
    ['id' => 'gemini-4-carbon', 'label' => 'Gemini 4 Carbon', 'note' => 'Deepest analysis'],
    ['id' => 'gemini-3.5-flash-lite', 'label' => 'Gemini 3.5 Flash-Lite', 'note' => 'Fastest & lowest cost'],
    ['id' => 'gemini-3.1-flash-lite', 'label' => 'Gemini 3.1 Flash-Lite', 'note' => 'Ultra lightweight'],
];

const TRACY_DEFAULT_PROMPT = "You are Tracy, an honest, evidence-backed year-in-review analyst.\nEvery claim must tie to specific filenames and line numbers from the provided sources.\nExplicitly admit when evidence is thin or months are missing. Honor user pushbacks as ground truth.";

/**
 * Return capability permissions granted to a given RBAC role.
 *
 * @return array<int,string>
 */
function perms_for(string $role): array
{
    if ($role === 'admin') {
        return ['app.use', 'workspace.edit', 'ai.run', 'story.publish', 'admin.view', 'admin.config', 'admin.users', 'admin.db'];
    }
    return ['app.use', 'workspace.edit', 'ai.run', 'story.publish'];
}

/**
 * Mask an API key for safe admin UI display (never returns raw secret).
 */
function mask_key(string $k): string
{
    if ($k === '') return '';
    return strlen($k) <= 8 ? '••••' : substr($k, 0, 4) . '••••' . substr($k, -4);
}

/**
 * Default customizable UI/voice settings manageable live in `/admin`.
 *
 * @return array<string,mixed>
 */
function default_app_settings(): array
{
    return [
        'appName' => 'Tracy',
        'tagline' => 'Year-in-Review Analyst',
        'version' => '3.1.0',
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

/**
 * Build the sanitized configuration object exposed to `/admin`.
 *
 * @param array<string,mixed> $priv
 * @return array<string,mixed>
 */
function config_view(array $priv): array
{
    $settings = array_merge(default_app_settings(), is_array($priv['appSettings'] ?? null) ? $priv['appSettings'] : []);
    return [
        'hasApiKey' => !empty($priv['apiKey']),
        'apiKeyMasked' => mask_key((string)($priv['apiKey'] ?? '')),
        'model' => $priv['model'] ?? 'gemini-4-hydrogen',
        'apiRevision' => $priv['apiRevision'] ?? '2026-05-20',
        'systemPrompt' => $priv['systemPrompt'] ?? TRACY_DEFAULT_PROMPT,
        'allowPublicDemo' => (bool)($priv['allowPublicDemo'] ?? true),
        'defaultCurrency' => $priv['defaultCurrency'] ?? '₹',
        'customBlockedTerms' => array_values($priv['customBlockedTerms'] ?? []),
        'appSettings' => $settings,
        'availableModels' => TRACY_AVAILABLE_MODELS,
    ];
}

/**
 * Build safe runtime metadata sent to both public and authenticated clients.
 *
 * @param array<string,mixed> $priv
 * @return array<string,mixed>
 */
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

/**
 * Report MySQL/JSON storage health and row counts per collection.
 *
 * @param array<string,mixed> $appCfg
 * @return array<string,mixed>
 */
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
            ['name' => 'docs (aiCache)', 'rows' => doc_count($pdo, 'aiCache')],
            ['name' => 'docs (auditLog)', 'rows' => doc_count($pdo, 'auditLog')],
            ['name' => 'changes (realtime)', 'rows' => $sync['rev']],
        ],
    ];
}

/**
 * Append an immutable audit log entry for AI calls, logins, shares, or admin edits.
 */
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

/**
 * Initialize runtime context (`appCfg`, `pdo`, `dbError`, `priv`, `jwtSecret`).
 *
 * @return array{appCfg:array<string,mixed>,pdo:?PDO,dbError:string,priv:array<string,mixed>,jwtSecret:string}
 */
function tracy_bootstrap(): array
{
    $apiDir = dirname(__DIR__) . '/api';
    $cfgPath = file_exists($apiDir . '/config.local.php')
        ? $apiDir . '/config.local.php'
        : $apiDir . '/config.example.php';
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

    seed_default_users($pdo);
    seed_public_showcase_once($pdo);

    $priv = doc_get($pdo, 'config', 'configPrivate');
    if (!$priv) {
        $priv = [
            'jwtSecret' => bin2hex(random_bytes(24)),
            'apiKey' => (string)($appCfg['gemini_api_key'] ?? ''),
            'model' => 'gemini-4-hydrogen',
            'apiRevision' => '2026-05-20',
            'systemPrompt' => TRACY_DEFAULT_PROMPT,
            'allowPublicDemo' => true,
            'defaultCurrency' => '₹',
            'customBlockedTerms' => ['therapy', 'salary', 'medical', 'password'],
        ];
        doc_set($pdo, 'config', 'configPrivate', $priv, 'system');
    } elseif (empty($priv['apiKey']) && !empty($appCfg['gemini_api_key'])) {
        $priv['apiKey'] = (string)$appCfg['gemini_api_key'];
        doc_set($pdo, 'config', 'configPrivate', $priv, 'system');
    }

    return [
        'appCfg' => $appCfg,
        'pdo' => $pdo,
        'dbError' => $dbError,
        'priv' => $priv,
        'jwtSecret' => (string)($priv['jwtSecret'] ?? 'tracy-default-secret-change-me'),
    ];
}
