# Deploying **Tracy** (Collecto Blueprint) to cPanel (`tracy.hickter.com` → `/tracy`)

## Step 1 — Upload & Extract (1 minute)
1. In **cPanel → File Manager**, open your subdomain document root (`/tracy`).
2. Upload **`deploy/tracy-cpanel-v3.zip`** and click **Extract** right inside `/tracy`.
   - Confirm `index.html`, `.htaccess`, `assets/`, `api/`, `includes/`, and `install/` sit directly inside `/tracy`.

## Step 2 — Run the Step-by-Step Installer (`/install`)
1. Open **`https://tracy.hickter.com/install`** in your browser.
2. Confirm all PHP checks are green (`PHP 8.0+`, `PDO MySQL`, `cURL`, `JSON`, `Writable api/`).
3. Enter your database details (pre-filled for `hickter_tracych` / `hickter_tracydu`), passwords for `user` and `admin`, and optionally your Gemini API key.
4. Click **Install Tables, Seed Accounts & Launch Tracy →**.
   - Creates `docs` + `changes` MySQL tables (Collecto blueprint!)
   - Seeds **`user`** / `mainpass@007` and **`admin`** / `admin@007` (bcrypt-hashed)
   - Writes `api/config.local.php` and locks itself via `install/.lock`!

## Step 3 — Log In & Activate Gemini Live
- **User Web App:** `https://tracy.hickter.com/` → `user` / `mainpass@007`
- **Admin Portal:** `https://tracy.hickter.com/admin` → `admin` / `admin@007`
  - Go to **Gemini AI Key** → paste your API key → **Save & Activate** → **Test API Connection**.
- **Public Share Links:** `/share/:slug` works with **no login** and contains **zero private items**.

## Connecting Your GitHub Account (1-Time Push Setup)
To push directly from your PC to `https://github.com/nkydocs/tracy`:
1. In PowerShell, run `git push -u origin main`.
2. Git Credential Manager `3.1.0` will pop open a **Sign in with browser** window — click **Sign in** and authorize your `nkydocs` account once.
3. Every future `git push` works automatically with no prompts!
