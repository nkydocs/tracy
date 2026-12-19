<?php
/**
 * Tracy v3.1 — Single JSON Endpoint Front Controller (`POST /api/`).
 *
 * Thin dispatcher delegating to modular, single-responsibility files:
 *   - `includes/bootstrap.php`       (config, PDO, JSON fallback, seeds)
 *   - `includes/parsers.php`         (CSV, ICS, Markdown structured parsers)
 *   - `includes/gemini.php`          (cURL Gemini client, SHA-256 cache, RL)
 *   - `includes/analyzer.php`        (full GenAI + deterministic analyst)
 *   - `includes/routes/public.php`   (`public.*` unauthenticated feed/shares)
 *   - `includes/routes/auth.php`     (`auth.*` bcrypt login + HS256 JWT)
 *   - `includes/routes/workspace.php`(`sync.*`, `workspace.*`, `ai.*`, shares)
 *   - `includes/routes/admin.php`    (`admin.*` RBAC configuration & users)
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');

require_once dirname(__DIR__) . '/includes/bootstrap.php';
require_once dirname(__DIR__) . '/includes/routes/public.php';
require_once dirname(__DIR__) . '/includes/routes/auth.php';
require_once dirname(__DIR__) . '/includes/routes/workspace.php';
require_once dirname(__DIR__) . '/includes/routes/admin.php';

$ctx = tracy_bootstrap();
$body = read_json_body();
$action = (string)($body['action'] ?? ($_GET['action'] ?? ''));
if ($action === '') {
    bad('Missing action parameter.');
}

$token = bearer_token();
$claims = $token ? jwt_verify($token, $ctx['jwtSecret']) : null;

if (handle_public_route($action, $body, $ctx)) exit;
if (handle_auth_route($action, $body, $ctx, $claims)) exit;
if (handle_workspace_route($action, $body, $ctx, $claims)) exit;
if (handle_admin_route($action, $body, $ctx, $claims)) exit;

bad('Unknown action: ' . $action, 404);
