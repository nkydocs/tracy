# Tracy — Honest, Evidence-Backed Year in Review

Built for the **PromptWar Raipur** challenge.

**Live Target:** `https://tracy.hickter.com`  
**Admin Console:** `/adminpanel` (configure Gemini API key, model, privacy blocklist, MySQL health)

## Highlights
- **Evidence Vault (`Vault`)** — Upload/paste journal notes (`.md`/`.txt`), calendars (`.ics`), expense/activity CSVs, project logs, and retrospectives. Lock whole files private or tag `[PRIVATE]…[/PRIVATE]` passages.
- **Honest Reflection (`Reflect`)** — Surfaces **Patterns**, **Turning Points**, and **Blind Spots** with clickable line-level citations, monthly Energy vs Load / Spend charts, and explicit **Thin-Evidence** flags (no hallucinating missing months!).
- **Interactive Q&A + Pushback (`Ask`)** — Ask follow-ups (e.g., *"Which months drained me most, and why?"*) and **Push Back / Reshape** any insight so conclusions reflect your lived context.
- **Upcoming Year Plan (`Plan`)** — Realistic quarterly roadmap (`Q1–Q4`) with feasibility meters, Keep/Stop/Guardrail/Experiment commitments, and completion tracking.
- **Shareable Story with Strict Privacy Shield (`Story`)** — Strips locked files, `[PRIVATE]` blocks, emails, phones, and custom terms before generating a public-safe `/share/:slug` link, standalone HTML export, or print/PDF.
- **Signature UI** — Warm editorial typography, floating **Bottom Tabs Dock**, and spring-physics **Swinging Bottom Drawer** with drag-to-dismiss.
- **Zero-dependency PHP 8+ cPanel Backend** — Auto-installs MySQL schema (`tracy_settings`, `tracy_workspaces`, `tracy_shares`, `tracy_logs`), calls Gemini Interactions REST API (`gemini-4-hydrogen`), and includes a reliable built-in Citation Fallback Engine so demos never fail.

## Deployment
See [DEPLOY_CPANEL.md](DEPLOY_CPANEL.md) for cPanel setup and Git deployment instructions.

## Local Development
```bash
npm install
node server/dev-api.mjs   # terminal 1 (API on :8787)
npm run dev               # terminal 2 (UI on :5173)
npm run build             # production build
npm run pack:cpanel       # create deploy/tracy-cpanel.zip
```
