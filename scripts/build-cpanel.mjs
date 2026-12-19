import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const DEPLOY = path.join(ROOT, 'deploy');
const STAGE = path.join(DEPLOY, 'tracy-upload');
const ZIP_PATH = path.join(DEPLOY, 'tracy-cpanel.zip');

if (!fs.existsSync(DIST)) {
  console.error('dist/ not found — run npm run build first.');
  process.exit(1);
}

fs.rmSync(STAGE, { recursive: true, force: true });
fs.mkdirSync(path.join(STAGE, 'api', 'data'), { recursive: true });
fs.mkdirSync(path.join(STAGE, 'sql'), { recursive: true });

// Copy built SPA
fs.cpSync(DIST, STAGE, { recursive: true });

// Copy root .htaccess explicitly
fs.copyFileSync(path.join(ROOT, 'public', '.htaccess'), path.join(STAGE, '.htaccess'));

// Copy PHP backend
for (const file of ['index.php', 'config.example.php', '.htaccess']) {
  fs.copyFileSync(path.join(ROOT, 'api', file), path.join(STAGE, 'api', file));
}

// Include gitignored config.local.php ONLY in the local cPanel zip (never committed to git)
const localCfg = path.join(ROOT, 'api', 'config.local.php');
if (fs.existsSync(localCfg)) {
  fs.copyFileSync(localCfg, path.join(STAGE, 'api', 'config.local.php'));
  console.log('✓ Bundled local api/config.local.php inside zip (gitignored).');
} else {
  console.log('ℹ No api/config.local.php found — zip includes config.example.php only.');
}

// Protect api/data
fs.writeFileSync(path.join(STAGE, 'api', 'data', '.htaccess'), "Require all denied\nOptions -Indexes\n");

// Include SQL schema & guide
fs.copyFileSync(path.join(ROOT, 'sql', 'schema.sql'), path.join(STAGE, 'sql', 'schema.sql'));
fs.copyFileSync(path.join(ROOT, 'DEPLOY_CPANEL.md'), path.join(STAGE, 'DEPLOY_CPANEL.md'));

// Zip via PowerShell Compress-Archive (Windows) or zip (Linux/macOS)
if (fs.existsSync(ZIP_PATH)) fs.unlinkSync(ZIP_PATH);
if (process.platform === 'win32') {
  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path '${STAGE}\\*' -DestinationPath '${ZIP_PATH}' -Force"`,
    { stdio: 'inherit' }
  );
} else {
  execSync(`cd "${STAGE}" && zip -r "${ZIP_PATH}" .`, { stdio: 'inherit' });
}

const sizeKb = Math.round(fs.statSync(ZIP_PATH).size / 1024);
console.log(`\n✅ Created cPanel deploy bundle: ${ZIP_PATH} (${sizeKb} KB)`);
