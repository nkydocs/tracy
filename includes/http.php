<?php
/**
 * Tracy — HTTP & JSON response helpers for the single-endpoint API.
 *
 * Keeps response formatting, auth guards, and input parsing consistent across
 * every modular route handler under `includes/routes/`.
 */
declare(strict_types=1);

/**
 * Emit a successful JSON envelope and terminate execution.
 *
 * @param array<string,mixed> $data
 */
function ok(array $data = []): never
{
    echo json_encode(['ok' => true, 'data' => $data], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Emit a structured JSON error envelope with an HTTP status code and exit.
 */
function bad(string $msg, int $code = 400): never
{
    http_response_code($code);
    echo json_encode(['ok' => false, 'error' => $msg], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Decode the incoming JSON request body safely into an associative array.
 *
 * @return array<string,mixed>
 */
function read_json_body(): array
{
    $raw = (string)file_get_contents('php://input');
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

/**
 * Require a verified JWT claims payload or abort with HTTP 401.
 *
 * @param array<string,mixed>|null $claims
 * @return array<string,mixed>
 */
function require_auth(?array $claims): array
{
    if (!$claims) {
        bad('Sign in required.', 401);
    }
    return $claims;
}

/**
 * Require an authenticated administrator role or abort with HTTP 403.
 *
 * @param array<string,mixed>|null $claims
 * @return array<string,mixed>
 */
function require_admin(?array $claims): array
{
    $c = require_auth($claims);
    if (($c['role'] ?? '') !== 'admin') {
        bad('Admin access required.', 403);
    }
    return $c;
}
