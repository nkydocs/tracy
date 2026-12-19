<?php
/**
 * Tracy — Example configuration (safe to commit to GitHub).
 * Copy to api/config.local.php on cPanel and fill in your database credentials.
 * NEVER commit api/config.local.php or raw secrets to a public repository.
 */
return [
    'db_host' => getenv('TRACY_DB_HOST') ?: 'localhost',
    'db_name' => getenv('TRACY_DB_NAME') ?: 'YOUR_CPANEL_DB_NAME',
    'db_user' => getenv('TRACY_DB_USER') ?: 'YOUR_CPANEL_DB_USER',
    'db_pass' => getenv('TRACY_DB_PASS') ?: 'YOUR_DB_PASSWORD',
    'db_charset' => 'utf8mb4',
    'app_url' => 'https://tracy.hickter.com',
];
