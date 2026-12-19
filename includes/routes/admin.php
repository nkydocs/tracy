<?php
/**
 * Tracy — Administrator RBAC Route Handlers (`/admin`).
 *
 * Every action enforces `require_admin($claims)` returning HTTP 403 for
 * non-admin tokens. Handles Gemini key management, live connection test,
 * 12 UI/voice customization toggles, user CRUD, and MySQL health checks.
 */
declare(strict_types=1);

require_once dirname(__DIR__) . '/gemini.php';

/**
 * Handle `admin.*` API actions. Returns true if handled.
 *
 * @param array<string,mixed> $body
 * @param array<string,mixed> $ctx
 * @param array<string,mixed>|null $claims
 */
function handle_admin_route(string $action, array $body, array $ctx, ?array $claims): bool
{
    $pdo = $ctx['pdo'];
    $priv = $ctx['priv'];
    $appCfg = $ctx['appCfg'];
    $dbError = $ctx['dbError'];

    switch ($action) {
        case 'admin.overview':
            require_admin($claims);
            $users = array_map(static function ($u) {
                unset($u['passwordHash']);
                return $u;
            }, doc_list($pdo, 'users', 50));
            $logs = doc_list($pdo, 'auditLog', 35);
            usort($logs, static fn($a, $b) => strcmp((string)($b['timestamp'] ?? ''), (string)($a['timestamp'] ?? '')));
            $sync = changes_since($pdo, 0);
            ok([
                'config' => config_view($priv),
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
            elseif (isset($body['apiKey']) && trim((string)$body['apiKey']) !== '') {
                $priv['apiKey'] = trim((string)$body['apiKey']);
            }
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
            ok(['config' => config_view($priv), 'db' => db_status($pdo, $appCfg, $dbError)]);

        case 'admin.testGemini':
            require_admin($claims);
            $key = trim((string)($body['apiKey'] ?? '')) ?: (string)($priv['apiKey'] ?? '');
            $model = trim((string)($body['model'] ?? '')) ?: (string)($priv['model'] ?? 'gemini-4-hydrogen');
            if ($key === '') bad('Enter a Gemini API key first.');
            $r = call_gemini($key, $model, (string)$priv['apiRevision'], 'Reply in 5 words max confirming connection.', 'Say: Tracy Gemini connection verified.', 25);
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
            $users = array_map(static function ($u) {
                unset($u['passwordHash']);
                return $u;
            }, doc_list($pdo, 'users', 50));
            ok(['ok' => true, 'users' => $users]);
    }

    return false;
}
