import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const DEPLOY = path.join(ROOT, 'deploy');
const STAGE = path.join(DEPLOY, 'tracy-upload');
const ZIP_PATH = path.join(DEPLOY, 'tracy-cpanel-v3.zip');
const ZIP_LATEST_PATH = path.join(DEPLOY, 'tracy-cpanel.zip');

if (!fs.existsSync(DIST)) {
  console.error('dist/ not found — run npm run build first.');
  process.exit(1);
}

fs.rmSync(STAGE, { recursive: true, force: true });
fs.mkdirSync(path.join(STAGE, 'api', 'data'), { recursive: true });
fs.mkdirSync(path.join(STAGE, 'includes'), { recursive: true });
fs.mkdirSync(path.join(STAGE, 'install'), { recursive: true });

// 1. Built React SPA
fs.cpSync(DIST, STAGE, { recursive: true });

// 2. Root .htaccess
fs.copyFileSync(path.join(ROOT, 'public', '.htaccess'), path.join(STAGE, '.htaccess'));

// 3. Collecto-style PHP API + includes + installer
for (const file of ['index.php', 'config.example.php', '.htaccess']) {
  fs.copyFileSync(path.join(ROOT, 'api', file), path.join(STAGE, 'api', file));
}
fs.cpSync(path.join(ROOT, 'includes'), path.join(STAGE, 'includes'), { recursive: true });
fs.cpSync(path.join(ROOT, 'install'), path.join(STAGE, 'install'), { recursive: true });

// Bundle gitignored config.local.php ONLY inside the local deploy zip (never committed to git)
const localCfg = path.join(ROOT, 'api', 'config.local.php');
if (fs.existsSync(localCfg)) {
  fs.copyFileSync(localCfg, path.join(STAGE, 'api', 'config.local.php'));
  console.log('✓ Bundled local api/config.local.php inside zip (gitignored).');
}

// Protect api/data & includes
fs.writeFileSync(path.join(STAGE, 'api', 'data', '.htaccess'), "Require all denied\nOptions -Indexes\n");
fs.writeFileSync(path.join(STAGE, 'includes', '.htaccess'), "Require all denied\nOptions -Indexes\n");

// Guide
fs.copyFileSync(path.join(ROOT, 'DEPLOY_CPANEL.md'), path.join(STAGE, 'DEPLOY_CPANEL.md'));

// Create POSIX-compatible ZIP with forward-slash paths (safe for Linux cPanel unzip!)
if (fs.existsSync(ZIP_PATH)) fs.unlinkSync(ZIP_PATH);
if (process.platform === 'win32') {
  const psScript = `
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$stage = '${STAGE.replace(/'/g, "''")}'
$zipPath = '${ZIP_PATH.replace(/'/g, "''")}'
$zip = [System.IO.Compression.ZipFile]::Open($zipPath, 'Create')
Get-ChildItem -Path $stage -Recurse -File -Force | ForEach-Object {
  $rel = $_.FullName.Substring($stage.Length + 1).Replace('\\', '/')
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
}
$zip.Dispose()
`;
  const encoded = Buffer.from(psScript, 'utf16le').toString('base64');
  execSync(`powershell -NoProfile -EncodedCommand ${encoded}`, { stdio: 'inherit' });
} else {
  execSync(`cd "${STAGE}" && zip -r "${ZIP_PATH}" .`, { stdio: 'inherit' });
}

fs.copyFileSync(ZIP_PATH, ZIP_LATEST_PATH);
const sizeKb = Math.round(fs.statSync(ZIP_PATH).size / 1024);
console.log(`\n✅ Created Linux/cPanel-safe v3 bundle: ${ZIP_PATH} (${sizeKb} KB)`);
console.log(`✅ Updated latest alias: ${ZIP_LATEST_PATH}`);
