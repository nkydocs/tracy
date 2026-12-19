import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_FILE = path.join(__dirname, '.local-docs.json');

const AVAILABLE_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Recommended)', note: 'Fast, balanced reasoning' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon', note: 'Frontier intelligence' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', note: 'Deepest analysis' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', note: 'Fastest & lowest cost' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite', note: 'Ultra lightweight' },
];

const DEFAULT_PROMPT = `You are Tracy, an honest, evidence-backed year-in-review analyst.
Every claim must tie to specific filenames and line numbers from the provided sources.
Explicitly admit when evidence is thin or months are missing. Honor user pushbacks as ground truth.`;

function hashPwd(pwd) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(pwd, salt, 32).toString('hex')}`;
}
function verifyPwd(pwd, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const d = crypto.scryptSync(pwd, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(d, 'hex'));
}

function b64u(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function jwtSign(payload, secret) {
  const header = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 604800 }));
  const sig = b64u(crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest());
  return `${header}.${body}.${sig}`;
}
function jwtVerify(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const [h, b, s] = parts;
  const expected = b64u(crypto.createHmac('sha256', secret).update(`${h}.${b}`).digest());
  if (expected !== s) return null;
  try {
    const p = JSON.parse(Buffer.from(b.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (p.exp < Math.floor(Date.now() / 1000)) return null;
    return p;
  } catch {
    return null;
  }
}

function loadStore() {
  if (fs.existsSync(STORE_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
    } catch {}
  }
  return { rev: 0, changes: [], docs: { users: {}, config: {}, workspaces: {}, shares: {}, auditLog: {} } };
}
function saveStore(s) {
  fs.writeFileSync(STORE_FILE, JSON.stringify(s, null, 2));
}
function docGet(s, col, id) {
  return s.docs[col]?.[id] || null;
}
function docSet(s, col, id, data) {
  if (!s.docs[col]) s.docs[col] = {};
  s.docs[col][id] = data;
  s.rev += 1;
  s.changes.push({ rev: s.rev, col, at: new Date().toISOString() });
  s.changes = s.changes.slice(-200);
  saveStore(s);
  return s.rev;
}
function docList(s, col) {
  return Object.values(s.docs[col] || {});
}
function changesSince(s, sinceRev) {
  const cols = new Set();
  for (const c of s.changes || []) {
    if (c.rev > sinceRev) cols.add(c.col);
  }
  return { rev: s.rev, changedCols: [...cols] };
}

function ensureSeeds() {
  const s = loadStore();
  if (!docGet(s, 'users', 'user')) {
    docSet(s, 'users', 'user', {
      id: 'user',
      username: 'user',
      name: 'Tracy Demo User',
      role: 'user',
      passwordHash: hashPwd('mainpass@007'),
      active: true,
      createdAt: new Date().toISOString(),
    });
  }
  if (!docGet(s, 'users', 'admin')) {
    docSet(s, 'users', 'admin', {
      id: 'admin',
      username: 'admin',
      name: 'Tracy Administrator',
      role: 'admin',
      passwordHash: hashPwd('admin@007'),
      active: true,
      createdAt: new Date().toISOString(),
    });
  }
  if (!docGet(s, 'config', 'configPrivate')) {
    docSet(s, 'config', 'configPrivate', {
      jwtSecret: crypto.randomBytes(24).toString('hex'),
      apiKey: '',
      model: 'gemini-4-hydrogen',
      apiRevision: '2026-05-20',
      systemPrompt: DEFAULT_PROMPT,
      allowPublicDemo: true,
      defaultCurrency: '₹',
      customBlockedTerms: ['therapy', 'salary', 'medical', 'password'],
    });
  }
}
ensureSeeds();

function permsFor(role) {
  return role === 'admin'
    ? ['app.use', 'workspace.edit', 'ai.run', 'story.publish', 'admin.view', 'admin.config', 'admin.users', 'admin.db']
    : ['app.use', 'workspace.edit', 'ai.run', 'story.publish'];
}
function maskKey(k) {
  return !k ? '' : k.length <= 8 ? '••••' : `${k.slice(0, 4)}••••${k.slice(-4)}`;
}
function defaultAppSettings() {
  return {
    appName: 'Tracy',
    tagline: 'Year-in-Review Analyst',
    version: '3.0.0',
    defaultLang: 'en',
    enableVoice: true,
    autoSendVoice: true,
    enableTts: true,
    realtimeTranslate: true,
    showLangSwitcher: true,
    showEngineBadge: true,
    showThemeToggle: true,
    showAdminButton: true,
    showQuickFab: true,
    showBottomBadges: true,
    showInstallPrompt: true,
    showStoryFileShare: true,
    speechLocale: 'en-IN',
    currency: '₹',
  };
}
function langInstruction(lang) {
  if (lang === 'hi') return 'Respond strictly in simple, natural Hindi (Devanagari script). Keep filenames/citations in English.';
  if (lang === 'hinglish') return 'Respond strictly in natural Hinglish (conversational Hindi written in Roman English letters mixed with English terms). Keep filenames/citations exact.';
  return 'Respond clearly in concise, warm English.';
}
function configView(priv) {
  return {
    hasApiKey: Boolean(priv.apiKey),
    apiKeyMasked: maskKey(priv.apiKey),
    model: priv.model,
    apiRevision: priv.apiRevision,
    systemPrompt: priv.systemPrompt,
    allowPublicDemo: true,
    defaultCurrency: priv.defaultCurrency,
    customBlockedTerms: priv.customBlockedTerms || [],
    appSettings: { ...defaultAppSettings(), ...(priv.appSettings || {}) },
    availableModels: AVAILABLE_MODELS,
  };
}
function metaOf(priv) {
  return {
    engine: priv.apiKey ? 'gemini' : 'local',
    model: priv.model,
    geminiConfigured: Boolean(priv.apiKey),
    dbConnected: false,
    storageMode: 'json',
    settings: { ...defaultAppSettings(), ...(priv.appSettings || {}) },
  };
}
function dbStatus(s) {
  return {
    connected: false,
    storageMode: 'json',
    database: 'hickter_tracych (MySQL on cPanel PHP)',
    host: 'local-dev',
    error: 'Local preview uses JSON docs-store; cPanel runs MySQL `docs` + `changes`.',
    rev: s.rev,
    tables: [
      { name: 'docs (users)', rows: docList(s, 'users').length },
      { name: 'docs (workspaces)', rows: docList(s, 'workspaces').length },
      { name: 'docs (shares)', rows: docList(s, 'shares').length },
      { name: 'docs (auditLog)', rows: docList(s, 'auditLog').length },
      { name: 'changes (realtime)', rows: s.rev },
    ],
  };
}
function audit(s, action, engine, status, latencyMs, note) {
  const id = `log-${Date.now()}-${Math.floor(Math.random() * 90 + 10)}`;
  docSet(s, 'auditLog', id, { id, timestamp: new Date().toISOString(), action, engine, status, latencyMs, note });
}

function extractText(json) {
  const steps = Array.isArray(json?.steps) ? json.steps : [];
  let text = '';
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i]?.type === 'model_output') {
      const parts = (steps[i].content || []).filter((p) => p?.type === 'text').map((p) => p.text || '');
      text = parts.join('\n') + (text ? '\n' + text : '');
    } else if (text) break;
  }
  return text.trim();
}
async function callGemini({ apiKey, model, apiRevision, systemInstruction, input }) {
  const t0 = Date.now();
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'x-goog-api-key': apiKey,
      'Content-Type': 'application/json',
      'Api-Revision': apiRevision || '2026-05-20',
    },
    body: JSON.stringify({ model: model || 'gemini-4-hydrogen', system_instruction: systemInstruction, input }),
  });
  const latencyMs = Date.now() - t0;
  const data = await res.json().catch(() => null);
  if (!res.ok) return { ok: false, status: res.status, latencyMs, error: data?.error?.message || `HTTP ${res.status}` };
  return { ok: true, status: res.status, latencyMs, text: extractText(data) };
}

function findMatchingCitations(question, ws) {
  const q = String(question || '').toLowerCase();
  const synonyms = {
    'this month': ['2026-12', 'dec', 'december', '2026-11', 'nov'],
    'is mahine': ['2026-12', 'dec', 'december', '2026-11', 'nov'],
    'इस महीने': ['2026-12', 'dec', 'december', '2026-11', 'nov'],
    kharch: ['csv', 'amount', 'spend', '₹', 'inr', 'saas', 'cost'],
    'खर्च': ['csv', 'amount', 'spend', '₹', 'inr', 'saas', 'cost'],
    spend: ['csv', 'amount', 'spend', '₹', 'inr', 'saas'],
    budget: ['csv', 'amount', 'spend', 'saas'],
    meeting: ['ics', 'call', 'sync', 'calendar', 'late'],
    'मीटिंग': ['ics', 'call', 'sync', 'calendar', 'late'],
    drain: ['late', 'burnout', 'coffee', 'hotfix', '2026-09', '2026-03'],
    november: ['nov', '2026-11', 'thin', 'missing'],
    december: ['dec', '2026-12'],
    march: ['mar', '2026-03'],
    april: ['apr', '2026-04'],
    may: ['may', '2026-05'],
    september: ['sep', '2026-09'],
    october: ['oct', '2026-10'],
  };
  const termSet = new Set();
  for (const [k, vals] of Object.entries(synonyms)) {
    if (q.includes(k)) vals.forEach((v) => termSet.add(v));
  }
  const stop = new Set(['what', 'went', 'this', 'with', 'that', 'from', 'have', 'about', 'month', 'were', 'your', 'mera', 'mere', 'kya', 'hua']);
  for (const w of q.split(/[^\p{L}\p{N}]+/u)) {
    if (w.length > 3 && !stop.has(w)) termSet.add(w);
  }
  const terms = [...termSet];
  const scored = [];
  for (const src of ws.sources || []) {
    if (src.isPrivate) continue;
    const lines = String(src.content || '').split('\n');
    const nameL = String(src.name || '').toLowerCase();
    lines.forEach((line, idx) => {
      const t = line.trim();
      if (!t || /\[PRIVATE\]|#private/i.test(t)) return;
      const hay = `${t} ${nameL}`.toLowerCase();
      let score = 0;
      for (const term of terms) {
        if (hay.includes(term)) score += 2;
      }
      if (score > 0) {
        const dm = t.match(/(20\d{2}-\d{2}-\d{2})/);
        scored.push({
          score,
          citation: {
            id: `fc-${src.id}-${idx + 1}`,
            sourceId: src.id,
            sourceName: src.name,
            lineStart: idx + 1,
            lineEnd: idx + 1,
            date: dm ? dm[1] : '',
            quote: t.slice(0, 170),
          },
        });
      }
    });
  }
  scored.sort((a, b) => b.score - a.score);
  const out = scored.slice(0, 3).map((s) => s.citation);
  if (out.length) return out;
  return (ws.insights || []).flatMap((i) => i.citations || []).slice(0, 2);
}

function localAnswer(question, ws, lang = 'en') {
  const q = question.toLowerCase();
  const monthly = ws.monthly || [];
  const drained = [...monthly].filter((m) => !m.thinEvidence).sort((a, b) => a.energy - b.energy);
  const thinMonths = monthly.filter((m) => m.thinEvidence).map((m) => m.month);
  const pushbacks = (ws.insights || []).filter((i) => i.pushbackStatus !== 'none');
  const found = findMatchingCitations(question, ws);
  const lead = found[0];

  if (/drain|worst|burnout|exhaust|tiring|thak|थक|मुश्किल/.test(q)) {
    const m1 = drained[0];
    const m2 = drained[1];
    const text =
      lang === 'hi'
        ? `सबसे ज़्यादा थकाने वाले महीने **${m1?.month}** (ऊर्जा ${m1?.energy}/100, भार ${m1?.load}/100) और **${m2?.month}** (ऊर्जा ${m2?.energy}/100) रहे। देर रात की मीटिंग और अचानक बढ़े काम से तनाव और खर्च बढ़ा।`
        : lang === 'hinglish'
        ? `Sabse draining months **${m1?.month}** (energy ${m1?.energy}/100, load ${m1?.load}/100) aur **${m2?.month}** (energy ${m2?.energy}/100) rahe. Late-night meetings aur scope creep se energy giri aur stress spend badha.`
        : `Your **most draining months** were **${m1?.month}** (energy ${m1?.energy}/100, load ${m1?.load}/100, ${m1?.meetings} meetings) and **${m2?.month}** (energy ${m2?.energy}/100, load ${m2?.load}/100).\n\nWhy: Late-night meetings overlapped with scope creep and stress spend (${ws.currency}${m1?.spend?.toLocaleString('en-IN') || 0} in ${m1?.month}).${
            pushbacks.length ? `\n\n*Noting your ${pushbacks.length} saved pushback(s) in current context.*` : ''
          }`;
    return {
      text,
      citations: found,
      thinWarning: thinMonths.length ? `${thinMonths.join(', ')} has thin evidence and is excluded from worst-month ranking.` : undefined,
    };
  }
  if (/thin|weak|missing|gap|कम|अधूरा/.test(q)) {
    const prefix = lang === 'hi' ? 'जहाँ मेरे पास **सबूत कम हैं**:\n\n' : lang === 'hinglish' ? 'Jahan evidence **weak hai**:\n\n' : 'Where my evidence is **honestly weakest**:\n\n';
    return {
      text: `${prefix}${(ws.thinFlags || []).map((f) => `• **${f.area}:** ${f.reason}`).join('\n')}`,
      citations: [],
      thinWarning: 'Flagged proactively so Tracy avoids inventing missing months.',
    };
  }
  const text =
    lang === 'hi'
      ? `आपकी ${ws.sources?.length || 0} फ़ाइलों में **"${question}"** के लिए सबसे सटीक लाइन **${lead?.sourceName || 'logs'}:${lead?.lineStart || 1}** पर मिली — "${lead?.quote || ws.headlineSummary}"।`
      : lang === 'hinglish'
      ? `Aapki ${ws.sources?.length || 0} files me **"${question}"** ke liye best match **${lead?.sourceName || 'logs'}:${lead?.lineStart || 1}** par mila — "${lead?.quote || ws.headlineSummary}".`
      : `Across your ${ws.sources?.length || 0} files for **"${question}"**, the closest matching line is **${lead?.sourceName || 'your records'}:${lead?.lineStart || 1}** — "${lead?.quote || ws.headlineSummary}".`;
  return {
    text,
    citations: found,
    thinWarning: thinMonths.length ? `Note: ${thinMonths.join(', ')} evidence is thin.` : undefined,
  };
}

function evidenceText(ws) {
  return (ws.sources || [])
    .slice(0, 8)
    .map((src) => `=== ${src.name} ===\n${(src.content || '').split('\n').slice(0, 40).map((l, i) => `L${i + 1}: ${l}`).join('\n')}`)
    .join('\n\n');
}

function ok(res, data) {
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify({ ok: true, data }));
}
function bad(res, error, code = 400) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify({ ok: false, error }));
}

const server = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', async () => {
    try {
      const body = raw ? JSON.parse(raw) : {};
      const action = String(body.action || '');
      const s = loadStore();
      const priv = docGet(s, 'config', 'configPrivate');
      const authHdr = req.headers.authorization || '';
      const token = authHdr.startsWith('Bearer ') ? authHdr.slice(7) : '';
      const claims = token ? jwtVerify(token, priv.jwtSecret) : null;

      if (action === 'public.health') return ok(res, { ok: true, meta: metaOf(priv), rev: s.rev });
      if (action === 'public.shareGet') {
        const item = docGet(s, 'shares', String(body.slug || ''));
        return item ? ok(res, item) : bad(res, 'Shared story not found.', 404);
      }
      if (action === 'public.fileGet') {
        const item = docGet(s, 'fileShares', String(body.slug || ''));
        if (!item || !item.enabled) return bad(res, 'This public file link is disabled or does not exist.', 404);
        return ok(res, item);
      }

      if (action === 'public.feed') {
        const announcements = docList(s, 'shares')
          .filter((sh) => sh?.snapshot)
          .map((sh) => ({
            id: sh.snapshot.slug || '',
            slug: sh.snapshot.slug || '',
            title: sh.snapshot.title || 'Public Year Story',
            subtitle: sh.snapshot.subtitle || '',
            year: sh.snapshot.year || '2026',
            slideCount: (sh.snapshot.slides || []).length,
            strippedCount: sh.snapshot.strippedCount || 0,
            publishedAt: sh.publishedAt || new Date().toISOString(),
            slides: (sh.snapshot.slides || []).slice(0, 6),
            url: `/share/${sh.snapshot.slug || ''}`,
          }))
          .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));

        const files = [];
        const events = [];
        for (const fsItem of docList(s, 'fileShares')) {
          if (!fsItem?.enabled || !fsItem?.file) continue;
          const f = fsItem.file;
          files.push({
            id: fsItem.slug,
            slug: fsItem.slug,
            name: f.name || 'file',
            kind: f.kind || 'note',
            dateRange: f.dateRange || '2026',
            lineCount: f.lineCount || 0,
            strippedCount: f.strippedCount || 0,
            updatedAt: fsItem.updatedAt || new Date().toISOString(),
            url: `/file/${fsItem.slug}`,
          });
          const lines = String(f.content || '').split('\n');
          lines.forEach((ln, idx) => {
            if (ln.includes('[private passage removed]')) return;
            const t = ln.trim();
            const sm = t.match(/^SUMMARY:(.+)$/i);
            if (sm) {
              let dt = '';
              const dm = (lines[idx - 1] || '').match(/DTSTART:(\d{4})(\d{2})(\d{2})/i);
              if (dm) dt = `${dm[1]}-${dm[2]}-${dm[3]}`;
              events.push({ id: `ev-${fsItem.slug}-${idx}`, date: dt || f.dateRange || '2026', title: sm[1].trim(), sourceName: f.name, url: `/file/${fsItem.slug}` });
            } else {
              const em = t.match(/^(20\d{2}-\d{2}-\d{2})[,:\s]+(.{6,110})/);
              if (em) events.push({ id: `ev-${fsItem.slug}-${idx}`, date: em[1], title: em[2].trim(), sourceName: f.name, url: `/file/${fsItem.slug}` });
            }
          });
        }
        events.sort((a, b) => String(b.date).localeCompare(String(a.date)));
        return ok(res, { announcements, files, events: events.slice(0, 24), meta: metaOf(priv) });
      }

      if (action === 'auth.login') {
        const uname = String(body.username || '').trim().toLowerCase();
        const pwd = String(body.password || '');
        const u = docGet(s, 'users', uname);
        if (!u || !u.active || !verifyPwd(pwd, u.passwordHash)) return bad(res, 'Invalid username or password.', 401);
        u.lastLoginAt = new Date().toISOString();
        docSet(s, 'users', uname, u);
        audit(s, 'auth.login', u.role, 'ok', 2, `Signed in: ${uname}`);
        const jwt = jwtSign({ sub: u.username, role: u.role, name: u.name }, priv.jwtSecret);
        return ok(res, { token: jwt, user: { id: u.id, username: u.username, name: u.name, role: u.role, perms: permsFor(u.role) } });
      }

      if (!claims) return bad(res, 'Sign in required.', 401);

      if (action === 'auth.session') {
        const u = docGet(s, 'users', claims.sub);
        if (!u || !u.active) return bad(res, 'Account disabled.', 401);
        return ok(res, { user: { id: u.id, username: u.username, name: u.name, role: u.role, perms: permsFor(u.role) }, meta: metaOf(priv), rev: s.rev });
      }

      if (action === 'sync.changes') {
        const sync = changesSince(s, Number(body.sinceRev || 0));
        return ok(res, { ...sync, meta: metaOf(priv) });
      }

      if (action === 'workspace.get') return ok(res, { workspace: docGet(s, 'workspaces', 'default'), meta: metaOf(priv), rev: s.rev });
      if (action === 'workspace.save') {
        const rev = docSet(s, 'workspaces', 'default', body.workspace);
        return ok(res, { ok: true, rev });
      }
      if (action === 'workspace.reset') return ok(res, { ok: true, rev: s.rev, meta: metaOf(priv) });

      if (action === 'ai.analyze') {
        const ws = body.workspace;
        ws.lastAnalyzedAt = new Date().toISOString();
        const sources = Array.isArray(ws.sources) ? ws.sources : [];
        const publicMap = new Map(sources.filter((x) => !x.isPrivate).map((x) => [x.id, x]));
        const verifyCits = (arr) => {
          const out = [];
          for (const c of Array.isArray(arr) ? arr : []) {
            const src = publicMap.get(c?.sourceId) || [...publicMap.values()].find((s) => s.name?.toLowerCase() === String(c?.sourceName || '').toLowerCase());
            if (!src) continue;
            const lines = String(src.content || '').split(/\r?\n/);
            const ln = Math.max(1, Math.min(lines.length, Number(c?.lineStart) || 1));
            const actual = (lines[ln - 1] || '').trim();
            if (!actual || /\[PRIVATE\]|#private/i.test(actual)) continue;
            const dm = actual.match(/(20\d{2}-\d{2}-\d{2})/);
            out.push({ id: `vc-${src.id}-${ln}-${out.length}`, sourceId: src.id, sourceName: src.name, lineStart: ln, lineEnd: ln, date: dm ? dm[1] : '', quote: actual.slice(0, 180) });
            if (out.length >= 4) break;
          }
          return out;
        };
        let note = 'Computed fresh structured analysis from uploaded files (add Gemini key in /admin for live LLM).';
        if (priv.apiKey && publicMap.size > 0) {
          const pbs = (ws.insights || []).filter((i) => i.pushbackStatus && i.pushbackStatus !== 'none').map((i) => `- [${i.pushbackStatus}] ${i.title}: ${i.userNote || i.claim}`);
          const r = await callGemini({
            apiKey: priv.apiKey,
            model: priv.model,
            apiRevision: priv.apiRevision,
            systemInstruction: priv.systemPrompt,
            input: `Return ONLY valid JSON (no markdown fences) with shape: {"headlineSummary":"...","honestCaveat":"...","insights":[{"category":"pattern"|"turning_point"|"blind_spot","title":"...","claim":"...","honestNote":"...","month":"...","strength":"strong"|"moderate"|"thin","confidence":80,"citations":[{"sourceId":"EXACT_ID","lineStart":1}]}],"plan":[{"quarter":"Q1"|"Q2"|"Q3"|"Q4","title":"...","rationale":"...","metric":"...","type":"keep"|"stop"|"experiment"|"guardrail","feasibility":85}]}\nGenerate 4-6 distinct insights and 4 Q1-Q4 goals strictly from these files.\nUSER PUSHBACKS:\n${pbs.join('\n') || 'None'}\n\nSOURCES:\n${evidenceText(ws)}`,
          });
          if (r.ok) {
            try {
              const clean = r.text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
              const p = JSON.parse(clean);
              if (p.headlineSummary) ws.headlineSummary = p.headlineSummary;
              if (p.honestCaveat) ws.honestCaveat = p.honestCaveat;
              if (Array.isArray(p.insights) && p.insights.length > 0) {
                ws.insights = p.insights.slice(0, 8).map((raw, i) => {
                  const cits = verifyCits(raw.citations);
                  return {
                    id: `ai-ins-${i}-${Date.now().toString(36)}`,
                    category: ['pattern', 'turning_point', 'blind_spot'].includes(raw.category) ? raw.category : 'pattern',
                    title: String(raw.title || 'Insight'),
                    claim: String(raw.claim || ''),
                    honestNote: String(raw.honestNote || (cits.length ? 'Grounded in verified citations.' : 'Thin citation match.')),
                    month: String(raw.month || ''),
                    strength: ['strong', 'moderate', 'thin'].includes(raw.strength) ? raw.strength : (cits.length >= 2 ? 'strong' : 'thin'),
                    confidence: Math.max(15, Math.min(98, Number(raw.confidence) || 75)),
                    citations: cits,
                    pushbackStatus: 'none',
                  };
                });
              }
              if (Array.isArray(p.plan) && p.plan.length > 0) {
                ws.plan = p.plan.slice(0, 6).map((pl, i) => ({
                  id: `ai-plan-${i}-${Date.now().toString(36)}`,
                  quarter: ['Q1', 'Q2', 'Q3', 'Q4'].includes(pl.quarter) ? pl.quarter : `Q${(i % 4) + 1}`,
                  title: String(pl.title || 'Goal'),
                  rationale: String(pl.rationale || ''),
                  metric: String(pl.metric || 'Track monthly'),
                  type: ['keep', 'stop', 'experiment', 'guardrail'].includes(pl.type) ? pl.type : 'experiment',
                  feasibility: Math.max(20, Math.min(98, Number(pl.feasibility) || 80)),
                  status: 'planned',
                  linkedInsightIds: [],
                  citationIds: [],
                }));
              }
              ws.engine = 'gemini';
              ws.engineLabel = `Gemini Live (${priv.model})`;
              note = `Live Gemini 4 generated ${(ws.insights || []).length} verified insights & ${(ws.plan || []).length} goals (${r.latencyMs}ms).`;
            } catch {
              note = 'Gemini returned invalid JSON — kept structured local analysis.';
            }
            audit(s, 'ai.analyze', priv.model, 'ok', r.latencyMs, note);
          } else {
            audit(s, 'ai.analyze', priv.model, 'fallback', r.latencyMs, r.error);
          }
        } else {
          audit(s, 'ai.analyze', 'local', 'ok', 9, 'Structured engine refresh');
        }
        const rev = docSet(s, 'workspaces', 'default', ws);
        return ok(res, { workspace: ws, meta: metaOf(priv), note, rev });
      }

      if (action === 'ai.ask') {
        const lang = ['en', 'hinglish', 'hi'].includes(body.lang) ? body.lang : (priv.appSettings?.defaultLang || 'en');
        const local = localAnswer(String(body.question || ''), body.workspace, lang);
        if (priv.apiKey) {
          const rule = langInstruction(lang);
          const r = await callGemini({
            apiKey: priv.apiKey,
            model: priv.model,
            apiRevision: priv.apiRevision,
            systemInstruction: `${priv.systemPrompt}\n${rule}`,
            input: `Question: ${body.question}\nLanguage rule: ${rule}\n\nSources:\n${evidenceText(body.workspace)}\n\nAnswer concisely in 2-4 crisp sentences citing exact filenames and line numbers.`,
          });
          if (r.ok) {
            audit(s, 'ai.ask', priv.model, 'ok', r.latencyMs, `[${lang}] ${String(body.question).slice(0, 45)}`);
            return ok(res, {
              message: { id: `msg-a-${Date.now()}`, role: 'assistant', text: r.text, citations: local.citations, thinWarning: local.thinWarning, engine: `Gemini Live · ${priv.model} · ${lang.toUpperCase()}`, createdAt: new Date().toISOString() },
              meta: metaOf(priv),
            });
          }
        }
        audit(s, 'ai.ask', 'local', 'ok', 7, `[${lang}] ${String(body.question).slice(0, 45)}`);
        return ok(res, {
          message: { id: `msg-a-${Date.now()}`, role: 'assistant', text: local.text, citations: local.citations, thinWarning: local.thinWarning, engine: `Tracy Citation Engine · ${lang.toUpperCase()}`, createdAt: new Date().toISOString() },
          meta: metaOf(priv),
        });
      }

      if (action === 'ai.translate') {
        const text = String(body.text || '').trim();
        const target = ['en', 'hinglish', 'hi'].includes(body.targetLang) ? body.targetLang : 'hinglish';
        if (!text) return bad(res, 'Missing text.');
        if (priv.apiKey) {
          const rule = langInstruction(target);
          const r = await callGemini({
            apiKey: priv.apiKey,
            model: priv.model,
            apiRevision: priv.apiRevision,
            systemInstruction: `You are a realtime translator. ${rule} Output ONLY the translated text preserving markdown bolding and filenames.`,
            input: text,
          });
          if (r.ok && r.text) return ok(res, { text: r.text, engine: `Gemini Live (${target})` });
        }
        return ok(res, { text, engine: 'original' });
      }

      if (action === 'story.publish') {
        const slug = `tracy-${crypto.randomBytes(4).toString('hex')}`;
        const snap = { ...body.snapshot, slug };
        const publishedAt = new Date().toISOString();
        docSet(s, 'shares', slug, { snapshot: snap, publishedAt });
        audit(s, 'story.publish', 'privacy-shield', 'ok', 4, `Published ${slug}`);
        return ok(res, { slug, url: `/share/${slug}`, publishedAt, strippedCount: snap.strippedCount || 0 });
      }

      if (action === 'file.shareToggle') {
        const enabled = Boolean(body.enabled);
        const slug = String(body.existingSlug || '').replace(/[^a-zA-Z0-9_-]/g, '') || `file-${crypto.randomBytes(4).toString('hex')}`;
        const rawLines = String(body.content || '').split('\n');
        let inPriv = false;
        let stripped = 0;
        const clean = rawLines.map((ln) => {
          if (/\[PRIVATE\]/i.test(ln)) inPriv = true;
          if (inPriv || /#private/i.test(ln)) {
            stripped++;
            if (/\[\/PRIVATE\]/i.test(ln)) inPriv = false;
            return '[private passage removed]';
          }
          return ln;
        });
        const updatedAt = new Date().toISOString();
        docSet(s, 'fileShares', slug, {
          enabled,
          slug,
          updatedAt,
          file: {
            name: String(body.name || 'file.txt'),
            kind: String(body.kind || 'note'),
            dateRange: String(body.dateRange || '2026'),
            lineCount: clean.length,
            strippedCount: stripped,
            content: clean.join('\n'),
          },
        });
        audit(s, 'file.shareToggle', enabled ? 'public-on' : 'public-off', 'ok', 3, `${slug} · ${body.name || ''}`);
        return ok(res, { enabled, slug, url: `/file/${slug}`, strippedCount: stripped, updatedAt });
      }

      // Admin actions (RBAC)
      if (action.startsWith('admin.')) {
        if (claims.role !== 'admin') return bad(res, 'Admin access required.', 403);

        if (action === 'admin.overview') {
          const users = docList(s, 'users').map(({ passwordHash, ...rest }) => rest);
          const logs = docList(s, 'auditLog').sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp))).slice(0, 30);
          return ok(res, {
            config: configView(priv),
            db: dbStatus(s),
            logs,
            users,
            stats: { shares: docList(s, 'shares').length, docs: docList(s, 'workspaces').length + users.length + docList(s, 'shares').length, changes: s.rev, apiCalls: logs.length },
          });
        }
        if (action === 'admin.configSave') {
          if (body.clearApiKey) priv.apiKey = '';
          else if (body.apiKey && String(body.apiKey).trim()) priv.apiKey = String(body.apiKey).trim();
          if (body.model) priv.model = body.model;
          if (body.apiRevision) priv.apiRevision = body.apiRevision;
          if (typeof body.systemPrompt === 'string') priv.systemPrompt = body.systemPrompt;
          if (body.defaultCurrency) priv.defaultCurrency = body.defaultCurrency;
          if (Array.isArray(body.customBlockedTerms)) priv.customBlockedTerms = body.customBlockedTerms;
          if (body.appSettings && typeof body.appSettings === 'object') {
            priv.appSettings = { ...defaultAppSettings(), ...(priv.appSettings || {}), ...body.appSettings };
          }
          docSet(s, 'config', 'configPrivate', priv);
          audit(s, 'admin.configSave', priv.model, 'ok', 2, 'Updated settings');
          return ok(res, { config: configView(priv), db: dbStatus(s) });
        }
        if (action === 'admin.testGemini') {
          const key = (body.apiKey || '').trim() || priv.apiKey;
          const model = (body.model || '').trim() || priv.model;
          if (!key) return bad(res, 'Enter a Gemini API key first.');
          const r = await callGemini({ apiKey: key, model, apiRevision: priv.apiRevision, systemInstruction: 'Reply in 5 words max.', input: 'Say: Tracy Gemini connection verified.' });
          audit(s, 'admin.testGemini', model, r.ok ? 'ok' : 'error', r.latencyMs, r.ok ? `HTTP ${r.status}` : r.error);
          return ok(res, { ...r, model });
        }
        if (action === 'admin.initDb') return ok(res, { ok: true, message: 'Local preview uses JSON docs-store. On cPanel PHP, this installs `docs` + `changes` tables.', db: dbStatus(s) });
        if (action === 'admin.resetDemo') return ok(res, { ok: true, message: 'Demo reset ready.' });
        if (action === 'admin.userSave') {
          const uname = String(body.username || '').trim().toLowerCase();
          const ex = docGet(s, 'users', uname) || {};
          docSet(s, 'users', uname, {
            id: uname,
            username: uname,
            name: body.name || uname,
            role: body.role === 'admin' ? 'admin' : 'user',
            passwordHash: body.password ? hashPwd(body.password) : ex.passwordHash,
            active: body.active !== false,
            createdAt: ex.createdAt || new Date().toISOString(),
          });
          return ok(res, { ok: true, users: docList(s, 'users').map(({ passwordHash, ...rest }) => rest) });
        }
      }

      return bad(res, `Unknown action: ${action}`, 404);
    } catch (e) {
      return bad(res, e.message || 'Server error', 500);
    }
  });
});

server.listen(8787, '127.0.0.1', () => {
  console.log('Tracy Collecto-style API listening on http://127.0.0.1:8787');
});
