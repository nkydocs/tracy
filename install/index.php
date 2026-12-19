<?php
/**
 * Tracy (Collecto Blueprint) — Step-by-Step cPanel Web Installer (/install)
 * 1. Verifies PHP 8+, PDO MySQL, cURL
 * 2. Connects MySQL, creates `docs` + `changes` tables
 * 3. Seeds `user` (mainpass@007) & `admin` (admin@007), optional Gemini API key
 * 4. Writes api/config.local.php and locks itself via install/.lock
 */
declare(strict_types=1);

$lockFile = __DIR__ . '/.lock';
$locked = file_exists($lockFile);
$cfgFile = dirname(__DIR__) . '/api/config.local.php';
$existingCfg = file_exists($cfgFile) ? require $cfgFile : [];

$checks = [
    'PHP 8.0+' => version_compare(PHP_VERSION, '8.0.0', '>='),
    'PDO MySQL' => extension_loaded('pdo_mysql'),
    'cURL (Gemini API)' => extension_loaded('curl'),
    'JSON extension' => extension_loaded('json'),
    'Writable api/' => is_writable(dirname(__DIR__) . '/api'),
];

$error = '';
$done = false;
$installedInfo = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST' && !$locked) {
    $dbHost = trim((string)($_POST['db_host'] ?? 'localhost'));
    $dbName = trim((string)($_POST['db_name'] ?? ''));
    $dbUser = trim((string)($_POST['db_user'] ?? ''));
    $dbPass = (string)($_POST['db_pass'] ?? '');
    $appUrl = rtrim(trim((string)($_POST['app_url'] ?? 'https://tracy.hickter.com')), '/');
    $geminiKey = trim((string)($_POST['gemini_key'] ?? ''));
    $userPass = (string)($_POST['user_pass'] ?? 'mainpass@007');
    $adminPass = (string)($_POST['admin_pass'] ?? 'admin@007');

    try {
        $dsn = "mysql:host={$dbHost};dbname={$dbName};charset=utf8mb4";
        $pdo = new PDO($dsn, $dbUser, $dbPass, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_TIMEOUT => 5,
        ]);

        require_once dirname(__DIR__) . '/includes/db.php';
        ensure_schema($pdo);

        // Write config.local.php
        $export = "<?php\nreturn " . var_export([
            'db_host' => $dbHost,
            'db_name' => $dbName,
            'db_user' => $dbUser,
            'db_pass' => $dbPass,
            'db_charset' => 'utf8mb4',
            'app_url' => $appUrl,
        ], true) . ";\n";
        if (file_put_contents($cfgFile, $export, LOCK_EX) === false) {
            throw new RuntimeException('Could not write api/config.local.php — check folder permissions (755).');
        }

        // Seed User & Admin accounts with bcrypt hashes
        doc_set($pdo, 'users', 'user', [
            'id' => 'user',
            'username' => 'user',
            'name' => 'Tracy Demo User',
            'role' => 'user',
            'passwordHash' => password_hash($userPass, PASSWORD_DEFAULT),
            'active' => true,
            'createdAt' => gmdate('c'),
        ], 'user');

        doc_set($pdo, 'users', 'admin', [
            'id' => 'admin',
            'username' => 'admin',
            'name' => 'Tracy Administrator',
            'role' => 'admin',
            'passwordHash' => password_hash($adminPass, PASSWORD_DEFAULT),
            'active' => true,
            'createdAt' => gmdate('c'),
        ], 'admin');

        // Seed configPrivate with random JWT secret + optional Gemini key
        $existingPriv = doc_get($pdo, 'config', 'configPrivate') ?: [];
        doc_set($pdo, 'config', 'configPrivate', array_merge([
            'jwtSecret' => bin2hex(random_bytes(24)),
            'apiKey' => '',
            'model' => 'gemini-4-hydrogen',
            'apiRevision' => '2026-05-20',
            'systemPrompt' => "You are Tracy, an honest, evidence-backed year-in-review analyst.\nEvery claim must tie to specific filenames and line numbers.\nExplicitly admit when evidence is thin or months are missing. Honor user pushbacks as ground truth.",
            'allowPublicDemo' => true,
            'defaultCurrency' => '₹',
            'customBlockedTerms' => ['therapy', 'salary', 'medical', 'password'],
        ], $existingPriv, $geminiKey !== '' ? ['apiKey' => $geminiKey] : []), 'system');

        @file_put_contents($lockFile, 'Installed ' . gmdate('c'));
        $done = true;
        $locked = true;
        $installedInfo = ['app_url' => $appUrl, 'db' => $dbName, 'has_key' => $geminiKey !== ''];
    } catch (Throwable $e) {
        $error = $e->getMessage();
    }
}
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Tracy Installer — cPanel Setup</title>
  <style>
    :root { --bg:#0B070D; --panel:#17101B; --panel2:#1F1624; --line:#2C2133; --gold:#FFB020; --good:#10B981; --bad:#EF4444; --text:#FFFFFF; --muted:#A59AAD; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background: radial-gradient(600px circle at 85% 0%, rgba(194,24,91,.18), transparent 60%), var(--bg); color: var(--text); min-height: 100vh; display:flex; align-items:center; justify-content:center; padding: 24px 16px; }
    .card { width:100%; max-width:560px; background: var(--panel); border:1px solid var(--line); border-radius:26px; padding:28px; box-shadow:0 24px 60px -20px rgba(0,0,0,.7); }
    .badge { display:inline-block; font-size:11px; font-weight:800; letter-spacing:.12em; text-transform:uppercase; color:var(--gold); background:rgba(255,176,32,.14); border:1px solid rgba(255,176,32,.35); padding:5px 12px; border-radius:999px; margin-bottom:14px; }
    h1 { margin:0 0 6px; font-size:28px; letter-spacing:-.02em; }
    p { margin:0 0 18px; color:var(--muted); font-size:14px; line-height:1.5; }
    .checks { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:20px; }
    .chk { background:var(--panel2); border:1px solid var(--line); border-radius:12px; padding:9px 12px; font-size:12px; font-weight:600; display:flex; justify-content:space-between; }
    .ok { color:var(--good); } .fail { color:var(--bad); }
    label { display:block; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.1em; color:var(--muted); margin:12px 0 5px; }
    input { width:100%; padding:12px 14px; border-radius:14px; border:1px solid #3C2D47; background:#120C15; color:#fff; font-size:14px; }
    input:focus { outline:none; border-color:var(--gold); }
    .row { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
    button, .btn { display:inline-flex; align-items:center; justify-content:center; width:100%; padding:13px 18px; margin-top:20px; border:0; border-radius:16px; background:var(--gold); color:#0B070D; font-weight:800; font-size:14px; text-decoration:none; cursor:pointer; }
    .btn-alt { background:var(--panel2); color:#fff; border:1px solid var(--line); margin-top:10px; }
    .err { background:rgba(239,68,68,.15); border:1px solid rgba(239,68,68,.4); color:#FCA5A5; padding:12px 14px; border-radius:14px; font-size:13px; margin-bottom:14px; }
    .success { background:rgba(16,185,129,.15); border:1px solid rgba(16,185,129,.4); color:#6EE7B7; padding:14px; border-radius:16px; font-size:13.5px; margin-bottom:16px; }
    code { font-family: ui-monospace, monospace; color:var(--gold); }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Tracy · Collecto Blueprint Installer</div>
    <h1><?= $done ? 'Tracy Is Live!' : ($locked ? 'Installer Locked' : 'cPanel Setup Wizard') ?></h1>

    <?php if ($done): ?>
      <div class="success">
        <strong>✓ Database connected & installed!</strong><br/>
        Created <code>docs</code> & <code>changes</code> tables in <code><?= htmlspecialchars($installedInfo['db']) ?></code>, seeded accounts, and locked <code>/install</code>.
      </div>
      <p>
        <strong>User App:</strong> <code>user</code> / your configured password<br/>
        <strong>Admin Portal:</strong> <code>admin</code> / your configured password
      </p>
      <a class="btn" href="/">Open User Web App (/)</a>
      <a class="btn btn-alt" href="/admin">Open Admin Portal (/admin)</a>
    <?php elseif ($locked): ?>
      <p>Tracy is already installed and <code>install/.lock</code> is active for security. To re-run setup, delete <code>install/.lock</code> in cPanel File Manager.</p>
      <a class="btn" href="/">Open User Web App (/)</a>
      <a class="btn btn-alt" href="/admin">Open Admin Portal (/admin)</a>
    <?php else: ?>
      <p>Connect your cPanel MySQL database, create the <code>docs</code> + <code>changes</code> document store, and seed both <strong>user</strong> and <strong>admin</strong> logins in one step.</p>

      <div class="checks">
        <?php foreach ($checks as $label => $pass): ?>
          <div class="chk"><span><?= htmlspecialchars($label) ?></span><span class="<?= $pass ? 'ok' : 'fail' ?>"><?= $pass ? '✓ OK' : '✗ Check' ?></span></div>
        <?php endforeach; ?>
      </div>

      <?php if ($error): ?>
        <div class="err"><strong>Setup Error:</strong> <?= htmlspecialchars($error) ?></div>
      <?php endif; ?>

      <form method="post">
        <div class="row">
          <div>
            <label>DB Host</label>
            <input name="db_host" value="<?= htmlspecialchars((string)($existingCfg['db_host'] ?? 'localhost')) ?>" required />
          </div>
          <div>
            <label>Database Name</label>
            <input name="db_name" value="<?= htmlspecialchars((string)($existingCfg['db_name'] ?? 'hickter_tracych')) ?>" required />
          </div>
        </div>
        <div class="row">
          <div>
            <label>DB User</label>
            <input name="db_user" value="<?= htmlspecialchars((string)($existingCfg['db_user'] ?? 'hickter_tracydu')) ?>" required />
          </div>
          <div>
            <label>DB Password</label>
            <input type="password" name="db_pass" value="<?= htmlspecialchars((string)($existingCfg['db_pass'] ?? '')) ?>" required />
          </div>
        </div>

        <label>App URL</label>
        <input name="app_url" value="<?= htmlspecialchars((string)($existingCfg['app_url'] ?? 'https://tracy.hickter.com')) ?>" required />

        <div class="row">
          <div>
            <label>User Password (username: user)</label>
            <input type="password" name="user_pass" value="mainpass@007" required minlength="6" />
          </div>
          <div>
            <label>Admin Password (username: admin)</label>
            <input type="password" name="admin_pass" value="admin@007" required minlength="6" />
          </div>
        </div>

        <label>Gemini API Key (Pre-filled if bundled — can change anytime in /admin)</label>
        <input type="password" name="gemini_key" value="<?= htmlspecialchars((string)($existingCfg['gemini_api_key'] ?? '')) ?>" placeholder="AIza... or AQ..." />

        <button type="submit">Install Tables, Seed Accounts & Launch Tracy →</button>
      </form>
    <?php endif; ?>
  </div>
</body>
</html>
