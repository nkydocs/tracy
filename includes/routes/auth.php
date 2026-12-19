<?php
/**
 * Tracy — Authentication Route Handlers (bcrypt + HS256 JWT).
 */
declare(strict_types=1);

/**
 * Handle `auth.*` API actions. Returns true if handled.
 *
 * @param array<string,mixed> $body
 * @param array<string,mixed> $ctx
 * @param array<string,mixed>|null $claims
 */
function handle_auth_route(string $action, array $body, array $ctx, ?array $claims): bool
{
    $pdo = $ctx['pdo'];
    $priv = $ctx['priv'];
    $jwtSecret = $ctx['jwtSecret'];

    switch ($action) {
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
            $userOut = [
                'id' => $u['id'],
                'username' => $u['username'],
                'name' => $u['name'],
                'role' => $role,
                'perms' => perms_for($role),
            ];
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
                'user' => [
                    'id' => $u['id'],
                    'username' => $u['username'],
                    'name' => $u['name'],
                    'role' => $role,
                    'perms' => perms_for($role),
                ],
                'meta' => meta_of($priv, $pdo),
                'rev' => $sync['rev'],
            ]);
    }

    return false;
}
