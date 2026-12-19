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

function localAnswer(question, ws) {
  const q = question.toLowerCase();
  const monthly = ws.monthly || [];
  const drained = [...monthly].filter((m) => !m.thinEvidence).sort((a, b) => a.energy - b.energy);
  const thinMonths = monthly.filter((m) => m.thinEvidence).map((m) => m.month);
  const pushbacks = (ws.insights || []).filter((i) => i.pushbackStatus !== 'none');
  const allCites = (ws.insights || []).flatMap((i) => i.citations || []);
  const pick = (terms) => {
    const m = allCites.filter((c) => terms.some((t) => (c.quote + ' ' + c.date + ' ' + c.sourceName).toLowerCase().includes(t)));
    return (m.length ? m : allCites).slice(0, 3);
  };
  if (/drain|worst|burnout|exhaust/.test(q)) {
    const m1 = drained[0];
    const m2 = drained[1];
    return {
      text: `Your **most draining months** were **${m1?.month}** (energy ${m1?.energy}/100, load ${m1?.load}/100, ${m1?.meetings} meetings) and **${m2?.month}** (energy ${m2?.energy}/100, load ${m2?.load}/100).\n\nWhy: Late-night meetings overlapped with scope creep and stress spend (${ws.currency}${m1?.spend?.toLocaleString('en-IN') || 0} in ${m1?.month}).${
        pushbacks.length ? `\n\n*Noting your ${pushbacks.length} saved pushback(s) in current context.*` : ''
      }`,
      citations: pick([m1?.month?.toLowerCase() || 'sep', 'late', 'coffee', '2026-09']),
      thinWarning: thinMonths.length ? `${thinMonths.join(', ')} has thin evidence and is excluded from worst-month ranking.` : undefined,
    };
  }
  if (/thin|weak|missing|gap/.test(q)) {
    return {
      text: `Where my evidence is **honestly weakest**:\n\n${(ws.thinFlags || []).map((f) => `• **${f.area}:** ${f.reason}`).join('\n')}`,
      citations: [],
      thinWarning: 'Flagged proactively so Tracy avoids inventing missing months.',
    };
  }
  const words = q.split(/\W+/).filter((w) => w.length > 3);
  const matched = pick(words);
  return {
    text: `Across your ${ws.sources?.length || 0} files for **"${question}"**: strongest anchor is **${matched[0]?.sourceName || 'your records'}** — "${matched[0]?.quote || ws.headlineSummary}".`,
    citations: matched,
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
        let note = 'Refreshed via built-in Citation Engine (add Gemini key in /admin for live LLM).';
        if (priv.apiKey) {
          const r = await callGemini({
            apiKey: priv.apiKey,
            model: priv.model,
            apiRevision: priv.apiRevision,
            systemInstruction: priv.systemPrompt,
            input: `Return ONLY JSON with keys headlineSummary, honestCaveat.\n\nSOURCES:\n${evidenceText(ws)}`,
          });
          if (r.ok) {
            try {
              const p = JSON.parse(r.text.replace(/^```json\s*|\s*```$/i, ''));
              if (p.headlineSummary) ws.headlineSummary = p.headlineSummary;
              if (p.honestCaveat) ws.honestCaveat = p.honestCaveat;
            } catch {}
            note = `Live Gemini analysis complete (${r.latencyMs}ms)`;
            audit(s, 'ai.analyze', priv.model, 'ok', r.latencyMs, 'Live synthesis');
          } else {
            audit(s, 'ai.analyze', priv.model, 'fallback', r.latencyMs, r.error);
          }
        } else {
          audit(s, 'ai.analyze', 'local', 'ok', 9, 'Citation Engine refresh');
        }
        const rev = docSet(s, 'workspaces', 'default', ws);
        return ok(res, { workspace: ws, meta: metaOf(priv), note, rev });
      }

      if (action === 'ai.ask') {
        const local = localAnswer(String(body.question || ''), body.workspace);
        if (priv.apiKey) {
          const r = await callGemini({
            apiKey: priv.apiKey,
            model: priv.model,
            apiRevision: priv.apiRevision,
            systemInstruction: priv.systemPrompt,
            input: `Question: ${body.question}\n\nSources:\n${evidenceText(body.workspace)}\n\nAnswer concisely citing filenames & lines.`,
          });
          if (r.ok) {
            audit(s, 'ai.ask', priv.model, 'ok', r.latencyMs, String(body.question).slice(0, 50));
            return ok(res, {
              message: { id: `msg-a-${Date.now()}`, role: 'assistant', text: r.text, citations: local.citations, thinWarning: local.thinWarning, engine: `Gemini Live · ${priv.model}`, createdAt: new Date().toISOString() },
              meta: metaOf(priv),
            });
          }
        }
        audit(s, 'ai.ask', 'local', 'ok', 7, String(body.question).slice(0, 50));
        return ok(res, {
          message: { id: `msg-a-${Date.now()}`, role: 'assistant', text: local.text, citations: local.citations, thinWarning: local.thinWarning, engine: 'Tracy Citation Engine', createdAt: new Date().toISOString() },
          meta: metaOf(priv),
        });
      }

      if (action === 'story.publish') {
        const slug = `tracy-${crypto.randomBytes(4).toString('hex')}`;
        const snap = { ...body.snapshot, slug };
        const publishedAt = new Date().toISOString();
        docSet(s, 'shares', slug, { snapshot: snap, publishedAt });
        audit(s, 'story.publish', 'privacy-shield', 'ok', 4, `Published ${slug}`);
        return ok(res, { slug, url: `/share/${slug}`, publishedAt, strippedCount: snap.strippedCount || 0 });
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
