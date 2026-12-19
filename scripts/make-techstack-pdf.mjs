import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_HTML = path.join(ROOT, 'deploy', 'Tracy-v3-TechStack.html');
const OUT_PDF = path.join(ROOT, 'deploy', 'Tracy-v3-TechStack.pdf');

fs.mkdirSync(path.join(ROOT, 'deploy'), { recursive: true });

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Tracy v3.0 — Tech Stack & Architecture Guide</title>
<style>
  @page { size: A4; margin: 14mm 14mm 15mm 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    color: #1D1323;
    background: #FFFFFF;
    font-size: 11px;
    line-height: 1.5;
  }
  .page { page-break-after: always; }
  .page:last-child { page-break-after: auto; }

  /* Cover */
  .cover {
    background: linear-gradient(155deg, #2A0A1F 0%, #17101B 58%, #0B070D 100%);
    color: #FFFFFF;
    border-radius: 20px;
    padding: 26px 30px;
    margin-bottom: 13px;
    position: relative;
    overflow: hidden;
  }
  .cover-badge {
    display: inline-block;
    background: rgba(255,176,32,.18);
    border: 1px solid rgba(255,176,32,.55);
    color: #FFD36B;
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: .14em;
    text-transform: uppercase;
    padding: 4px 11px;
    border-radius: 999px;
    margin-bottom: 12px;
  }
  .cover h1 {
    font-size: 34px;
    line-height: 1.04;
    margin: 0 0 8px;
    letter-spacing: -.02em;
    text-transform: uppercase;
  }
  .cover h1 span { color: #FFB020; }
  .cover p {
    font-size: 12.5px;
    color: #D7CFE0;
    max-width: 560px;
    margin: 0 0 14px;
  }
  .kpis {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    margin-top: 12px;
  }
  .kpi {
    background: rgba(255,255,255,.07);
    border: 1px solid rgba(255,255,255,.16);
    border-radius: 14px;
    padding: 12px;
  }
  .kpi strong { display: block; font-size: 17px; color: #FFB020; }
  .kpi span { font-size: 9.5px; color: #C5BACF; text-transform: uppercase; letter-spacing: .08em; }

  /* Section Headings */
  .kicker {
    font-size: 9.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: .14em;
    color: #A35A00;
    margin-bottom: 4px;
  }
  h2 {
    font-size: 20px;
    margin: 0 0 10px;
    color: #17101B;
    text-transform: uppercase;
    letter-spacing: -.01em;
    border-bottom: 2px solid #FFB020;
    padding-bottom: 5px;
  }
  h3 {
    font-size: 12.5px;
    margin: 12px 0 6px;
    color: #7A0B4A;
    text-transform: uppercase;
    letter-spacing: .05em;
  }

  /* Cards & Grids */
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 11px; margin-bottom: 12px; }
  .grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 12px; }
  .card {
    background: #FBF6EF;
    border: 1px solid #E2D8E6;
    border-radius: 14px;
    padding: 10px 13px;
  }
  .card h3 { margin: 7px 0 4px; }
  .card p { margin: 0; font-size: 10.4px; }
  .card-dark {
    background: #17101B;
    color: #FFFFFF;
    border-radius: 14px;
    padding: 13px 15px;
  }
  .card-dark p { color: #CFC4D8; margin: 4px 0 0; }
  .pill {
    display: inline-block;
    font-size: 9px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: .06em;
    padding: 2px 7px;
    border-radius: 999px;
    background: #E6F4EE;
    color: #047857;
    margin-right: 4px;
  }
  .pill-gold { background: #FEF3DC; color: #8A4B00; }
  .pill-berry { background: #FCE7F3; color: #9D174D; }
  .pill-blue { background: #DBEAFE; color: #1D4ED8; }

  /* Tables */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0 12px;
    font-size: 10.2px;
  }
  th {
    background: #17101B;
    color: #FFD36B;
    text-align: left;
    padding: 7px 9px;
    font-size: 9.5px;
    text-transform: uppercase;
    letter-spacing: .06em;
  }
  td {
    border-bottom: 1px solid #E6DCE9;
    padding: 6.5px 9px;
    vertical-align: top;
  }
  tr:nth-child(even) td { background: #FAF6F0; }
  code {
    font-family: 'Consolas', 'JetBrains Mono', monospace;
    font-size: 9.5px;
    background: #EFE7F2;
    color: #5B0838;
    padding: 1px 4px;
    border-radius: 4px;
  }

  /* Diagram box */
  .diagram {
    background: #17101B;
    border-radius: 16px;
    padding: 14px;
    margin: 10px 0 14px;
  }

  .callout {
    background: #FEF6E4;
    border-left: 4px solid #FFB020;
    border-radius: 10px;
    padding: 10px 13px;
    margin: 10px 0;
  }
  .compact td { padding: 4.5px 8px; }
  .callout-good {
    background: #ECFDF5;
    border-left: 4px solid #10B981;
    border-radius: 10px;
    padding: 9px 12px;
    margin: 8px 0;
  }
  ul { margin: 4px 0 8px; padding-left: 16px; }
  li { margin-bottom: 3px; }
  .footer {
    margin-top: 14px;
    padding-top: 6px;
    border-top: 1px dashed #D5C9DB;
    font-size: 9px;
    color: #6B5D74;
    display: flex;
    justify-content: space-between;
  }
</style>
</head>
<body>

<!-- ==================== PAGE 1: COVER ==================== -->
<div class="page">
  <div class="cover">
    <div class="cover-badge">PromptWar Raipur · Technical Blueprint &amp; Pitch Guide</div>
    <h1><span>TRACY</span> V3.0<br/>Year-in-Review Analyst</h1>
    <p>A complete, easy-to-explain guide to the tech stack, GenAI engine, voice &amp; multilingual architecture, database design, privacy shield, and cPanel deployment powering Tracy.</p>
    <div class="kpis">
      <div class="kpi"><strong>Gemini 4</strong><span>Hydrogen + 3.8 TTS</span></div>
      <div class="kpi"><strong>2 Tables</strong><span>MySQL docs + changes</span></div>
      <div class="kpi"><strong>3 Langs</strong><span>EN · Hinglish · हिन्दी</span></div>
      <div class="kpi"><strong>0 Deps</strong><span>Pure PHP 8.1+ Backend</span></div>
    </div>
  </div>

  <div class="kicker">In Simple Words</div>
  <h2>What Tracy Does</h2>
  <p><strong>Tracy</strong> is an honest AI mirror for a person’s or team’s year. It reads messy uploaded files — diary notes (<code>.md</code>/<code>.txt</code>), calendar exports (<code>.ics</code>), expense or activity sheets (<code>.csv</code>), project logs, and retrospectives — and turns them into a <strong>proof-backed reflection</strong>.</p>
  <div class="grid3">
    <div class="card">
      <div class="pill pill-gold">Honest Proof</div>
      <h3>Every Claim Cited</h3>
      <p>Patterns, turning points, and blind spots link straight to the exact filename and line number. Missing months (like November) are openly flagged as <strong>Thin Evidence</strong>.</p>
    </div>
    <div class="card">
      <div class="pill pill-berry">Talk Back</div>
      <h3>Voice + Pushback</h3>
      <p>Ask by text or voice in English, Hinglish, or Hindi. Say <em>"Open expenses CSV"</em> to inspect the exact file, or <strong>Push Back</strong> to reshape Tracy’s conclusions live.</p>
    </div>
    <div class="card">
      <div class="pill">Safe Sharing</div>
      <h3>Privacy Shield</h3>
      <p>Locked files and <code>[PRIVATE]</code> blocks are physically stripped before publishing full-screen Instagram-style Stories or single-file public links.</p>
    </div>
  </div>

  <h3>Live URL Structure</h3>
  <table class="compact">
    <thead><tr><th style="width:22%">Route / URL</th><th style="width:22%">Access</th><th>Purpose</th></tr></thead>
    <tbody>
      <tr><td><code>/</code></td><td>Public (no login)</td><td>Shows <strong>ONLY</strong> published public <strong>Announcements (Stories)</strong>, <strong>Files</strong> &amp; <strong>Events</strong> with sticky filters &amp; Story Mode.</td></tr>
      <tr><td><code>/login</code></td><td>Guest → Auth</td><td>User sign-in (HS256 JWT) unlocking full Vault, Reflect, Ask, Plan &amp; Story tools.</td></tr>
      <tr><td><code>/admin</code></td><td>Admin RBAC only</td><td>Control center: Gemini API key, model picker, 12 live UI toggles, users, DB sync &amp; audit logs.</td></tr>
      <tr><td><code>/install</code></td><td>One-time setup</td><td>Step-by-step cPanel wizard creating tables, seeding accounts &amp; self-locking via <code>.lock</code>.</td></tr>
      <tr><td><code>/share/:slug</code></td><td>Public (no login)</td><td>Shareable Year-in-Review Story opening directly in Full-Screen Swipe mode (private stripped).</td></tr>
      <tr><td><code>/file/:slug</code></td><td>Public (if ON)</td><td>Single-file public reader controlled by the owner’s Enable/Disable switch.</td></tr>
      <tr><td><code>/demo</code></td><td>Public (no login)</td><td>Interactive 2-minute animated Hinglish tour with Indian voiceover &amp; 92-BPM beat.</td></tr>
      <tr><td><code>POST /api/</code></td><td>JSON Action API</td><td>Single unified backend endpoint routing all public, user, AI &amp; admin actions.</td></tr>
    </tbody>
  </table>

  <div class="callout-good">
    <strong>Why This Architecture Wins on cPanel:</strong> No Node.js daemon, no Composer packages, no Redis, and no paid cloud DB needed. One 327 KB Linux-safe ZIP (<code>tracy-cpanel-v3.zip</code>) extracts into <code>/tracy</code> and runs instantly on standard PHP 8.1+ shared hosting.
  </div>

  <div class="footer"><span>Tracy v3.0.0 · PromptWar Raipur</span><span>Page 1 of 6</span></div>
</div>

<!-- ==================== PAGE 2: STACK & ARCHITECTURE ==================== -->
<div class="page">
  <div class="kicker">High-Level Blueprint (Collecto Pattern)</div>
  <h2>Tech Stack &amp; System Architecture</h2>

  <div class="diagram">
    <svg viewBox="0 0 740 215" width="100%" xmlns="http://www.w3.org/2000/svg" style="display:block">
      <!-- Clients -->
      <rect x="14" y="20" width="155" height="175" rx="14" fill="#24182B" stroke="#FFB020" stroke-width="1.5"/>
      <text x="91" y="42" fill="#FFD36B" font-size="11" font-weight="800" text-anchor="middle" font-family="Segoe UI">CLIENTS (REACT 19)</text>
      <rect x="28" y="54" width="127" height="28" rx="8" fill="#17101B" stroke="#4B3B58"/>
      <text x="91" y="72" fill="#fff" font-size="10" text-anchor="middle" font-family="Segoe UI">Public Home ( / )</text>
      <rect x="28" y="88" width="127" height="28" rx="8" fill="#17101B" stroke="#4B3B58"/>
      <text x="91" y="106" fill="#fff" font-size="10" text-anchor="middle" font-family="Segoe UI">User Webapp + PWA</text>
      <rect x="28" y="122" width="127" height="28" rx="8" fill="#17101B" stroke="#4B3B58"/>
      <text x="91" y="140" fill="#fff" font-size="10" text-anchor="middle" font-family="Segoe UI">/admin Portal</text>
      <rect x="28" y="156" width="127" height="28" rx="8" fill="#17101B" stroke="#4B3B58"/>
      <text x="91" y="174" fill="#fff" font-size="10" text-anchor="middle" font-family="Segoe UI">/demo · /share · /file</text>

      <!-- Arrow 1 -->
      <line x1="169" y1="108" x2="232" y2="108" stroke="#FFB020" stroke-width="2.2"/>
      <polygon points="232,102 244,108 232,114" fill="#FFB020"/>
      <text x="205" y="96" fill="#FFD36B" font-size="8.5" font-weight="700" text-anchor="middle" font-family="Consolas">POST /api/</text>
      <text x="205" y="124" fill="#B5AABD" font-size="8" text-anchor="middle" font-family="Consolas">JSON + JWT</text>

      <!-- PHP Backend -->
      <rect x="246" y="20" width="190" height="175" rx="14" fill="#24182B" stroke="#10B981" stroke-width="1.5"/>
      <text x="341" y="42" fill="#6EE7B7" font-size="11" font-weight="800" text-anchor="middle" font-family="Segoe UI">CPANEL PHP 8.1+ API</text>
      <rect x="262" y="54" width="158" height="28" rx="8" fill="#17101B" stroke="#2D5F4D"/>
      <text x="341" y="72" fill="#fff" font-size="10" text-anchor="middle" font-family="Segoe UI">api/index.php (Router)</text>
      <rect x="262" y="88" width="158" height="28" rx="8" fill="#17101B" stroke="#2D5F4D"/>
      <text x="341" y="106" fill="#fff" font-size="10" text-anchor="middle" font-family="Segoe UI">includes/jwt.php (HS256)</text>
      <rect x="262" y="122" width="158" height="28" rx="8" fill="#17101B" stroke="#2D5F4D"/>
      <text x="341" y="140" fill="#fff" font-size="10" text-anchor="middle" font-family="Segoe UI">includes/db.php (docs)</text>
      <rect x="262" y="156" width="158" height="28" rx="8" fill="#17101B" stroke="#2D5F4D"/>
      <text x="341" y="174" fill="#fff" font-size="10" text-anchor="middle" font-family="Segoe UI">Smart Finder + Fallback</text>

      <!-- Arrow to DB -->
      <line x1="436" y1="68" x2="508" y2="68" stroke="#3B82F6" stroke-width="2.2"/>
      <polygon points="508,62 520,68 508,74" fill="#3B82F6"/>
      <text x="476" y="58" fill="#93C5FD" font-size="8" text-anchor="middle" font-family="Consolas">PDO SQL</text>

      <!-- MySQL Box -->
      <rect x="522" y="24" width="202" height="80" rx="14" fill="#12213F" stroke="#3B82F6" stroke-width="1.5"/>
      <text x="623" y="48" fill="#93C5FD" font-size="11" font-weight="800" text-anchor="middle" font-family="Segoe UI">MYSQL / MARIADB</text>
      <text x="623" y="69" fill="#fff" font-size="10" text-anchor="middle" font-family="Consolas">docs (JSON collections)</text>
      <text x="623" y="86" fill="#C7D2FE" font-size="9.5" text-anchor="middle" font-family="Consolas">changes (6s sync log)</text>

      <!-- Arrow to Gemini -->
      <line x1="436" y1="150" x2="508" y2="150" stroke="#FF3D8B" stroke-width="2.2"/>
      <polygon points="508,144 520,150 508,156" fill="#FF3D8B"/>
      <text x="476" y="140" fill="#F9A8D4" font-size="8" text-anchor="middle" font-family="Consolas">cURL REST</text>

      <!-- Gemini Box -->
      <rect x="522" y="114" width="202" height="80" rx="14" fill="#3A0A2A" stroke="#FF3D8B" stroke-width="1.5"/>
      <text x="623" y="138" fill="#F9A8D4" font-size="11" font-weight="800" text-anchor="middle" font-family="Segoe UI">GOOGLE GEMINI API</text>
      <text x="623" y="159" fill="#fff" font-size="10" text-anchor="middle" font-family="Consolas">gemini-4-hydrogen</text>
      <text x="623" y="176" fill="#FBCFE8" font-size="9" text-anchor="middle" font-family="Consolas">v1beta/interactions</text>
    </svg>
  </div>

  <h3>Complete Layer-by-Layer Breakdown</h3>
  <table>
    <thead><tr><th style="width:18%">Layer</th><th style="width:30%">Technology Used</th><th>Why We Chose It (Simple Reason)</th></tr></thead>
    <tbody>
      <tr><td><strong>UI Framework</strong></td><td>React 19 + TypeScript</td><td>Fast, reusable components with strong type safety — prevents runtime bugs during demos.</td></tr>
      <tr><td><strong>Build Tool</strong></td><td>Vite 6</td><td>Instant dev reloads and tiny optimized static bundles inside <code>dist/</code>.</td></tr>
      <tr><td><strong>Styling &amp; Theme</strong></td><td>Tailwind CSS v3 + CSS Variables</td><td>Semantic Night/Day tokens flip instantly between obsidian/gold and warm cream.</td></tr>
      <tr><td><strong>Motion &amp; Gestures</strong></td><td>Framer Motion 12</td><td>Drives the pendulum swinging bottom drawer, drag-to-swipe Story cards &amp; voice waves.</td></tr>
      <tr><td><strong>Charts &amp; Icons</strong></td><td>Recharts + Lucide React</td><td>Responsive Energy vs Load area/line charts, spend bar charts &amp; crisp icons.</td></tr>
      <tr><td><strong>Backend API</strong></td><td>PHP 8.1+ (zero Composer deps)</td><td>Runs on any affordable cPanel shared host — upload, extract, and go live immediately.</td></tr>
      <tr><td><strong>Database</strong></td><td>MySQL / MariaDB (InnoDB, utf8mb4)</td><td>Flexible NoSQL-style JSON document store (<code>docs</code>) + realtime change log (<code>changes</code>).</td></tr>
      <tr><td><strong>Auth &amp; Roles</strong></td><td>HS256 JWT (pure PHP) + bcrypt</td><td>Stateless tokens work cleanly for PWA, mobile, and web with strict <code>user</code> / <code>admin</code> RBAC.</td></tr>
      <tr><td><strong>Generative AI</strong></td><td>Google Gemini API (<code>gemini-4-hydrogen</code>)</td><td>Synthesizes reflections, answers Q&amp;A with citations, and translates EN / Hinglish / हिन्दी.</td></tr>
      <tr><td><strong>Voice &amp; Audio</strong></td><td>Web Speech API + Web Audio API</td><td>Free mic-to-text, TTS speak-back &amp; synthesized 92-BPM ambient beat (no copyrighted MP3s).</td></tr>
      <tr><td><strong>Demo Video</strong></td><td>Gemini 3.8 Flash TTS + FFmpeg 9.1</td><td>Produced the studio Indian-accent Hinglish <code>videov3.mp4</code> (1280×720 H.264/AAC).</td></tr>
      <tr><td><strong>Offline / Install</strong></td><td>PWA Manifest + Service Worker</td><td>Mobile &amp; desktop install prompt with automatic hiding once Tracy is installed.</td></tr>
    </tbody>
  </table>

  <div class="callout">
    <strong>Core Engineering Rule (Server-First Truth):</strong> API keys, passwords, and JWT secrets stay strictly on the server (<code>api/config.local.php</code> &amp; MySQL <code>configPrivate</code>) and are <strong>never</strong> compiled into the browser JS bundle or committed to GitHub.
  </div>

  <div class="footer"><span>Tracy v3.0.0 · PromptWar Raipur</span><span>Page 2 of 6</span></div>
</div>

<!-- ==================== PAGE 3: GENAI & VOICE ==================== -->
<div class="page">
  <div class="kicker">Intelligence Layer</div>
  <h2>GenAI Engine, Voice &amp; Multilingual Design</h2>

  <div class="grid2">
    <div class="card-dark">
      <div class="pill pill-gold">Primary LLM</div>
      <h3 style="color:#FFD36B">Gemini 4 Hydrogen</h3>
      <p>Called via REST <code>POST https://generativelanguage.googleapis.com/v1beta/interactions</code> with header <code>Api-Revision: 2026-05-20</code>. Switchable live from <code>/admin</code> to:</p>
      <ul style="color:#E9E1F0; margin-top:6px">
        <li><code>gemini-4-hydrogen</code> (default — fast &amp; balanced)</li>
        <li><code>gemini-4-neon</code> (frontier intelligence)</li>
        <li><code>gemini-4-carbon</code> (deepest analysis)</li>
        <li><code>gemini-3.5-flash-lite</code> / <code>gemini-3.1-flash-lite</code></li>
      </ul>
    </div>
    <div class="card">
      <div class="pill pill-berry">Zero-Failure Demo</div>
      <h3>Built-In Fallback Engine</h3>
      <p>Evaluators judge apps end-to-end — a single API outage or rate limit can break a demo. If no key is set or Gemini returns an error, Tracy smoothly falls back to its <strong>deterministic Citation Engine</strong>:</p>
      <ul>
        <li>Parses dates, headings, CSV rows &amp; <code>.ics</code> events</li>
        <li>Scores exact matching non-private lines</li>
        <li>Honesty badge shows <code>Gemini Live</code> vs <code>Citation Engine</code></li>
      </ul>
    </div>
  </div>

  <h3>Where GenAI Is Used Inside Tracy</h3>
  <table>
    <thead><tr><th style="width:22%">Action</th><th style="width:20%">Model</th><th>What It Does</th></tr></thead>
    <tbody>
      <tr><td><code>ai.analyze</code></td><td><code>gemini-4-hydrogen</code></td><td>Reads indexed source files, outputs honest headline summary &amp; explicit thin-evidence caveats as JSON.</td></tr>
      <tr><td><code>ai.ask</code></td><td><code>gemini-4-hydrogen</code></td><td>Answers follow-ups (e.g., <em>"which months drained me most?"</em>), honors saved user pushbacks, cites exact files &amp; lines, and speaks the chosen language.</td></tr>
      <tr><td><code>ai.translate</code></td><td><code>gemini-4-hydrogen</code></td><td>Translates any assistant reply on demand between English, Hinglish (Roman script), and Hindi (Devanagari).</td></tr>
      <tr><td><code>admin.testGemini</code></td><td>Selected model</td><td>Runs a live ping from <code>/admin</code> showing HTTP status, latency (ms), and model reply.</td></tr>
      <tr><td>Video Voiceover</td><td><code>gemini-3.8-flash-tts</code></td><td>Generated all 8 Indian-accent Hinglish narration WAVs (<code>Puck</code> voice) for <code>videov3.mp4</code>.</td></tr>
    </tbody>
  </table>

  <h3>Smart Multilingual Citation Finder (EN · Hinglish · हिन्दी)</h3>
  <p>When a user asks a question (typed or spoken), Tracy expands aliases across three languages and scores every non-private line of every uploaded file before replying:</p>
  <div class="grid3">
    <div class="card">
      <div class="pill pill-blue">Time Aliases</div>
      <p><code>"this month"</code>, <code>"is mahine"</code>, <code>"इस महीने"</code> → matches current/latest dated lines (<code>2026-12</code>, <code>Dec</code>, <code>2026-11</code>).</p>
    </div>
    <div class="card">
      <div class="pill pill-gold">Money &amp; Spend</div>
      <p><code>"spend"</code>, <code>"budget"</code>, <code>"kharch"</code>, <code>"खर्च"</code> → prioritizes expense CSV rows containing <code>₹</code>, <code>amount</code>, <code>saas</code>.</p>
    </div>
    <div class="card">
      <div class="pill pill-berry">Calendar &amp; Load</div>
      <p><code>"meeting"</code>, <code>"call"</code>, <code>"मीटिंग"</code>, <code>"drain"</code> → pulls <code>.ics</code> late-night syncs, hotfixes &amp; stress notes.</p>
    </div>
  </div>

  <h3>Voice Commands &amp; First-Load Permissions</h3>
  <ul>
    <li><strong>Direct Open Commands:</strong> Saying <em>"Open expenses CSV"</em>, <em>"Journal kholo"</em>, or <em>"खर्च फ़ाइल खोलो"</em> matches the exact file and swings open the <strong>Source Inspector</strong> drawer immediately (plus optional TTS confirmation).</li>
    <li><strong>Animated Voice Studio:</strong> Header pulsing mic button + left-side Q&amp;A input bar mic + swinging bottom drawer with glowing orb, 14 equalizer bars, live interim transcript, and <code>en-IN</code> / <code>hi-IN</code> speech recognition.</li>
    <li><strong>Browser-Compliant Permissions Drawer:</strong> Modern browsers block silent mic prompts on load — so Tracy displays a sleek one-time <strong>Quick Setup</strong> drawer asking for <strong>Microphone</strong>, <strong>Alerts</strong>, and <strong>PWA Install</strong> via real user taps.</li>
  </ul>

  <div class="footer"><span>Tracy v3.0.0 · PromptWar Raipur</span><span>Page 3 of 6</span></div>
</div>

<!-- ==================== PAGE 4: DATABASE & API ==================== -->
<div class="page">
  <div class="kicker">Data Model &amp; Backend</div>
  <h2>MySQL Document Store, Single API &amp; Realtime Sync</h2>

  <p>Following the <strong>Collecto blueprint</strong>, Tracy avoids rigid 20-table schemas. Instead, MySQL runs just <strong>2 clean InnoDB tables</strong> — giving Firestore-like flexibility on cheap cPanel hosting:</p>

  <div class="grid2">
    <div class="card-dark">
      <h3 style="color:#FFB020; margin-top:0">Table 1: <code>docs</code></h3>
      <p>Stores every record as structured JSON:</p>
      <ul style="color:#E5DCEB; font-family:Consolas,monospace; font-size:9.5px">
        <li>col VARCHAR(48) — collection name</li>
        <li>id VARCHAR(80) — unique doc ID</li>
        <li>owner_id VARCHAR(64) — user/owner</li>
        <li>data LONGTEXT — JSON document</li>
        <li>created_at / updated_at DATETIME(3)</li>
      </ul>
      <p style="font-size:9.5px; color:#93C5FD; margin-top:4px">Collections: <code>users</code>, <code>config</code>, <code>workspaces</code>, <code>shares</code>, <code>fileShares</code>, <code>auditLog</code></p>
    </div>
    <div class="card-dark">
      <h3 style="color:#6EE7B7; margin-top:0">Table 2: <code>changes</code></h3>
      <p>Powers <strong>realtime sync without WebSockets</strong>:</p>
      <ul style="color:#E5DCEB; font-family:Consolas,monospace; font-size:9.5px">
        <li>rev BIGINT AUTO_INCREMENT PK</li>
        <li>col VARCHAR(48) — changed collection</li>
        <li>at DATETIME(3) — timestamp</li>
      </ul>
      <p style="font-size:9.5px; color:#A7F3D0; margin-top:4px">Every write appends a row. Clients poll <code>sync.changes</code> every 6s with their last <code>rev</code> and refresh only changed data.</p>
    </div>
  </div>

  <h3>Complete API Action Reference (<code>POST /api/</code>)</h3>
  <table>
    <thead><tr><th style="width:24%">Action Name</th><th style="width:16%">Auth Role</th><th>Description</th></tr></thead>
    <tbody>
      <tr><td><code>public.health</code></td><td>Public</td><td>Returns live engine status, model, storage mode &amp; latest sync <code>rev</code>.</td></tr>
      <tr><td><code>public.feed</code></td><td>Public</td><td>Strictly returns published Stories, enabled public Files &amp; public Events (zero leaks).</td></tr>
      <tr><td><code>public.shareGet</code></td><td>Public</td><td>Fetches a single redacted Year-in-Review Story snapshot for <code>/share/:slug</code>.</td></tr>
      <tr><td><code>public.fileGet</code></td><td>Public</td><td>Fetches a single public file for <code>/file/:slug</code> (returns 404 if toggled OFF).</td></tr>
      <tr><td><code>auth.login</code> / <code>auth.session</code></td><td>Guest / JWT</td><td>Verifies bcrypt hash, issues HS256 JWT (7-day expiry), returns role &amp; permissions.</td></tr>
      <tr><td><code>sync.changes</code></td><td>User / Admin</td><td>Returns changed collections since client’s last <code>rev</code> for realtime updates.</td></tr>
      <tr><td><code>workspace.get</code> / <code>save</code> / <code>reset</code></td><td>User / Admin</td><td>Persists uploaded files, insights, pushbacks, Q&amp;A thread &amp; 2027 plan.</td></tr>
      <tr><td><code>ai.analyze</code> / <code>ai.ask</code> / <code>ai.translate</code></td><td>User / Admin</td><td>Runs Gemini 4 Hydrogen (or fallback engine) with EN/Hinglish/Hindi support.</td></tr>
      <tr><td><code>story.publish</code></td><td>User / Admin</td><td>Saves a strictly redacted public Story snapshot &amp; returns <code>/share/:slug</code>.</td></tr>
      <tr><td><code>file.shareToggle</code></td><td><strong>User / Admin</strong></td><td>Enables/disables a single file’s public <code>/file/:slug</code> link (strips <code>[PRIVATE]</code>).</td></tr>
      <tr><td><code>admin.overview</code></td><td><strong>Admin only</strong></td><td>Returns masked config, DB table counts, users, audit log &amp; KPI stats.</td></tr>
      <tr><td><code>admin.configSave</code></td><td><strong>Admin only</strong></td><td>Updates Gemini key, model, prompt, blocked terms &amp; 12 UI show/hide toggles.</td></tr>
      <tr><td><code>admin.testGemini</code></td><td><strong>Admin only</strong></td><td>Tests live Gemini API round-trip latency and prints response.</td></tr>
      <tr><td><code>admin.initDb</code> / <code>userSave</code></td><td><strong>Admin only</strong></td><td>Verifies/installs MySQL schema &amp; creates, enables, or disables accounts.</td></tr>
    </tbody>
  </table>

  <div class="callout-good">
    <strong>Graceful MySQL → JSON Fallback:</strong> If MySQL credentials ever change or aren’t configured yet, <code>includes/db.php</code> automatically switches to protected file storage (<code>api/data/docs-store.json</code>, denied by <code>.htaccess</code>) so the demo never crashes.
  </div>

  <div class="footer"><span>Tracy v3.0.0 · PromptWar Raipur</span><span>Page 4 of 6</span></div>
</div>

<!-- ==================== PAGE 5: UX, PRIVACY & DESIGN ==================== -->
<div class="page">
  <div class="kicker">Product Craft &amp; Privacy</div>
  <h2>Design System, Navigation &amp; Privacy Shield</h2>

  <div class="grid2">
    <div class="card">
      <div class="pill pill-gold">Collecto Aesthetic</div>
      <h3>Night / Day Color Tokens</h3>
      <p>Dark-first obsidian/plum theme with high-contrast gold accents — plus one-tap Day mode via CSS variable swap:</p>
      <ul>
        <li><strong>Night:</strong> <code>#0B070D</code> bg · <code>#17101B</code> panel · <code>#FFB020</code> gold</li>
        <li><strong>Day:</strong> <code>#FBF6EF</code> cream · <code>#FFFFFF</code> panel · <code>#A35A00</code> gold</li>
        <li><strong>Status:</strong> Green <code>#10B981</code> (patterns/selected), Blue <code>#3B82F6</code> (turning points), Red <code>#EF4444</code> (blind spots), Berry <code>#C2185B</code> (badges)</li>
      </ul>
    </div>
    <div class="card">
      <div class="pill pill-berry">Typography &amp; Touch</div>
      <h3>Mobile-First Ergonomics</h3>
      <ul>
        <li><strong>Unbounded:</strong> Bold uppercase display headings &amp; stats</li>
        <li><strong>Plus Jakarta Sans:</strong> Clean, readable body &amp; UI text</li>
        <li><strong>JetBrains Mono:</strong> Exact citations, line numbers &amp; logs</li>
        <li><strong>Touch targets:</strong> Minimum 44 px height, one-tap pill filters</li>
        <li><strong>Swinging Bottom Drawer:</strong> Pendulum spring tilt + drag-down to dismiss on mobile &amp; desktop</li>
      </ul>
    </div>
  </div>

  <h3>Clean 5-Slot Bottom Dock (Logged-In App)</h3>
  <table>
    <thead><tr><th style="width:20%">Slot</th><th>What It Shows &amp; Does</th></tr></thead>
    <tbody>
      <tr><td><strong>Private</strong></td><td>Opens Vault pre-filtered to private files; shows private count badge; lets owner upload, inspect, lock, or toggle <code>PUBLIC ON/OFF</code> share links.</td></tr>
      <tr><td><strong>Story</strong></td><td>Launches <strong>Full-Screen Instagram-Style Story Mode</strong> by default (portal edge-to-edge), with animated progress bars, swipe physics, <strong>month/date filter</strong>, multi-medium file share, and <strong>Back to View Details</strong> (<code>Grid | List | Carousel | Story</code>).</td></tr>
      <tr><td><strong><code>+</code> (Gold FAB)</strong></td><td>Center swinging Quick Actions drawer: Upload File, Re-Analyze, Add 2027 Goal, Open Safe Story, or tap quick questions.</td></tr>
      <tr><td><strong>Ask</strong></td><td>Auto-scrolls cleanly to the Q&amp;A input bar with animated <strong>left-side mic icon</strong>, Voice Studio drawer, EN/Hinglish/Hindi switching, live citation chips, Listen (TTS) &amp; Translate.</td></tr>
      <tr><td><strong>More</strong></td><td>Swinging drawer holding everything else cleanly: <strong>Reflect</strong>, <strong>All Files (Vault)</strong>, <strong>2027 Plan</strong>, <strong>Ask by Voice</strong>, <strong>Language</strong>, <strong>Day/Night</strong>, <strong>/admin</strong>, <strong>Install App</strong> &amp; <strong>Sign Out</strong>.</td></tr>
    </tbody>
  </table>

  <h3>How the Strict Privacy Shield Works</h3>
  <ul>
    <li><strong>Whole-file Lock:</strong> Any file marked <code>isPrivate: true</code> (e.g., <code>private-health-finance.md</code>) is 100% excluded from published Stories and public feeds.</li>
    <li><strong>Inline Redaction:</strong> Blocks inside <code>[PRIVATE]…[/PRIVATE]</code> and lines tagged <code>#private</code> are physically stripped before saving <code>shares</code> or <code>fileShares</code> snapshots.</li>
    <li><strong>Smart PII Filters:</strong> Toggleable rules mask emails, real phone numbers (while keeping ISO dates like <code>2026-01-12</code> intact!), optional currency amounts, and custom admin blocklist terms (<code>therapy</code>, <code>salary</code>, <code>medical</code>, <code>password</code>).</li>
    <li><strong>Audit Drawer:</strong> Shows the exact count and masked preview of every stripped item before sharing.</li>
    <li><strong>Logged-In-Only Controls:</strong> Both <code>PUBLIC ON/OFF</code> and <code>Lock Private</code> toggles are hidden on public pages and enforced with JWT checks server-side.</li>
  </ul>

  <div class="callout">
    <strong>Full Admin Control (<code>/admin → Voice &amp; Language</code>):</strong> Owner can edit App Name, Tagline, Default Language, Speech Locale, and flip <strong>12 live ON/OFF UI toggles</strong> (Translate button, Voice asking, Auto-send, TTS, Realtime Translation, Engine badge, Day/Night button, <code>/admin</code> icon, center <code>+</code> FAB, tab badges, PWA Install prompt &amp; Story Share buttons).
  </div>

  <div class="footer"><span>Tracy v3.0.0 · PromptWar Raipur</span><span>Page 5 of 6</span></div>
</div>

<!-- ==================== PAGE 6: SECURITY, DEPLOY & PITCH ==================== -->
<div class="page">
  <div class="kicker">Production &amp; Judging</div>
  <h2>Security, Deployment &amp; 30-Second Pitch Guide</h2>

  <div class="grid2">
    <div class="card">
      <div class="pill">Hardened</div>
      <h3>Security Checklist</h3>
      <ul>
        <li>Passwords hashed with PHP <code>password_hash()</code> (bcrypt)</li>
        <li>HS256 JWT tokens with per-install random secret &amp; 7-day expiry</li>
        <li>Strict RBAC: <code>admin.*</code> actions return <code>403</code> for non-admins</li>
        <li><code>.htaccess</code> blocks <code>includes/</code>, <code>config*.php</code>, <code>data/</code>, <code>.sql</code>, <code>.lock</code>, <code>.md</code></li>
        <li>Security headers: <code>nosniff</code>, <code>SAMEORIGIN</code>, strict referrer</li>
        <li>Zero secrets committed to GitHub (verified via secret scan)</li>
      </ul>
    </div>
    <div class="card">
      <div class="pill pill-gold">Ready Bundle</div>
      <h3>Deliverables Created</h3>
      <ul>
        <li><code>deploy/tracy-cpanel-v3.zip</code> (327 KB, POSIX Linux-safe paths)</li>
        <li><code>deploy/videov3.mp4</code> (4.66 MB, 2m 15s Hinglish + 92-BPM beat)</li>
        <li><code>deploy/Tracy-v3-TechStack.pdf</code> (this document)</li>
        <li>Git repo: <code>github.com/nkydocs/tracy</code> (clean commits)</li>
        <li>Live installer: <code>/install</code> (self-locks via <code>install/.lock</code>)</li>
      </ul>
    </div>
  </div>

  <h3>3-Step cPanel Deployment (<code>tracy.hickter.com → /tracy</code>)</h3>
  <table>
    <thead><tr><th style="width:12%">Step</th><th>Action</th></tr></thead>
    <tbody>
      <tr><td><strong>Step 1</strong></td><td>Open cPanel → File Manager → <code>/tracy</code>. Upload and extract <code>deploy/tracy-cpanel-v3.zip</code> (POSIX forward-slash paths extract cleanly into <code>api/</code>, <code>includes/</code>, <code>install/</code>, <code>assets/</code>).</td></tr>
      <tr><td><strong>Step 2</strong></td><td>Fresh install: visit <code>https://tracy.hickter.com/install</code>, verify PHP 8+/PDO/cURL checks, click <strong>Install Tables, Seed Accounts &amp; Launch Tracy</strong>. Updating an existing install: just extract over <code>/tracy</code> (keeps existing <code>install/.lock</code> &amp; MySQL data intact).</td></tr>
      <tr><td><strong>Step 3</strong></td><td>Sign in at <code>/login</code> (<code>user</code> / <code>mainpass@007</code>) or <code>/admin</code> (<code>admin</code> / <code>admin@007</code>). Verify Gemini 4 Hydrogen in <strong>/admin → Gemini AI Key → Test API Connection</strong>.</td></tr>
    </tbody>
  </table>

  <h3>Project Folder Structure</h3>
  <div class="card-dark" style="font-family:Consolas,monospace; font-size:9.8px; line-height:1.55">
    promptwar-raipur/<br/>
    ├─ src/ (React 19 SPA: App.tsx, types.ts, lib/, components/, views/, data/)<br/>
    ├─ public/ (manifest.webmanifest, sw.js, .htaccess — SPA + Auth header + security)<br/>
    ├─ api/ (index.php single JSON endpoint, config.example.php, .htaccess)<br/>
    ├─ includes/ (db.php docs+changes store, jwt.php HS256 auth)<br/>
    ├─ install/ (index.php step-by-step web wizard, schema.sql)<br/>
    ├─ server/ (dev-api.mjs local Node mirror of PHP API)<br/>
    └─ scripts/ (build-cpanel.mjs POSIX zip, make-videov3.mjs, make-techstack-pdf.mjs)
  </div>

  <h3>30-Second Judge Explanation Cheat Sheet</h3>
  <div class="callout-good">
    <p style="margin:0 0 6px"><strong>"How does Tracy work?"</strong> — It’s a React 19 + Tailwind PWA backed by a zero-dependency PHP 8 single-endpoint API and a 2-table MySQL document store (<code>docs</code> + <code>changes</code>) with 6-second realtime sync.</p>
    <p style="margin:0 0 6px"><strong>"Where is GenAI used?"</strong> — Google <strong>Gemini 4 Hydrogen</strong> (<code>v1beta/interactions</code>) synthesizes year reflections, answers cited Q&amp;A honoring user pushbacks, and translates live across English, Hinglish &amp; Hindi — with a deterministic Citation Engine fallback so the demo never fails.</p>
    <p style="margin:0"><strong>"How do you protect privacy?"</strong> — Users lock files or wrap lines in <code>[PRIVATE]</code>. Publishing strips secrets on the server before creating <code>/share/:slug</code> or <code>/file/:slug</code> links, and only logged-in users can flip public/private switches.</p>
  </div>

  <div class="footer"><span>Tracy v3.0.0 · tracy.hickter.com · github.com/nkydocs/tracy</span><span>Page 6 of 6</span></div>
</div>

</body>
</html>`;

fs.writeFileSync(OUT_HTML, html, 'utf8');

const chrome = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

execSync(
  `"${chrome}" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="${OUT_PDF}" "${OUT_HTML}"`,
  { stdio: 'inherit' }
);

const kb = Math.round(fs.statSync(OUT_PDF).size / 1024);
console.log(`\n✅ Created PDF: ${OUT_PDF} (${kb} KB)`);
