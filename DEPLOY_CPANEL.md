# Deploying **Tracy** to cPanel (`tracy.hickter.com` → `/tracy`)

## Option A — Fastest (Upload `deploy/tracy-cpanel.zip`) — ~2 minutes

1. Open **cPanel → File Manager** and go to your subdomain document root (`/tracy` or `public_html/tracy`).
2. Upload **`deploy/tracy-cpanel.zip`** and click **Extract** directly inside `/tracy`.
   - Confirm `index.html`, `.htaccess`, `assets/`, and `api/index.php` sit directly inside `/tracy`.
   - Note: Your local `tracy-cpanel.zip` already includes `api/config.local.php` (gitignored so secrets stay out of GitHub).
3. Visit **`https://tracy.hickter.com/`** — Tracy loads immediately with the full 2026 demo pack!
4. Visit **`https://tracy.hickter.com/adminpanel`**:
   - Create your admin password on first visit.
   - Paste your **Gemini API key** (select `gemini-4-hydrogen` — recommended).
   - Click **Save & Activate**, then **Test API Connection**.
   - Click **Verify / Install Schema Tables** to confirm MySQL (`hickter_tracych`) is live (Tracy auto-creates all 4 tables on first hit too!).

## Option B — cPanel Git Deployment (from `https://github.com/nkydocs/tracy`)

1. Run `npm.cmd run build` locally and push updates to GitHub (`main`).
2. In **cPanel → Git™ Version Control**, clone `https://github.com/nkydocs/tracy.git`.
3. Create `api/config.local.php` on the server (copy from `api/config.example.php`) with your MySQL credentials:
   - Host: `localhost`
   - Database: `hickter_tracych`
   - User: `hickter_tracydu`
   - Password: *(your DB password — never commit to GitHub!)*
4. Ensure PHP version is **PHP 8.0 or newer** (`curl`, `pdo_mysql`, `json` enabled — default on cPanel).

## Optional Manual SQL Import
If you prefer importing manually in **phpMyAdmin → `hickter_tracych` → Import**, upload `sql/schema.sql`.

## Security Note
Because `https://github.com/nkydocs/tracy` may be public, **no database password or Gemini API key is ever committed to GitHub**. Consider rotating your MySQL password in cPanel → MySQL Databases after sharing it in chat, then update `api/config.local.php`.
