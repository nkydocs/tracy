import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname);
const CONFIG_FILE = path.join(DATA_DIR, '.local-config.json');
const STATE_FILE = path.join(DATA_DIR, '.local-state.json');

const AVAILABLE_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Recommended)', note: 'Fast, balanced reasoning' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon', note: 'Frontier intelligence' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', note: 'Deepest analysis' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', note: 'Fastest & lowest cost' },
  { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite', note: 'Ultra lightweight' },
];

const DEFAULT_SYSTEM_PROMPT = `You are Tracy, an honest, evidence-backed year-in-review analyst.
Every single claim must cite specific filenames and line numbers from the provided sources.
Explicitly flag when evidence is thin or months are missing. Never invent citations.
Respect user pushbacks and reframed conclusions as ground truth.`;

const sessions = new Map();

function loadConfig() {
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    } catch {}
  }
  return {
    adminPasswordHash: '',
    apiKey: '',
    model: 'gemini-4-hydrogen',
    apiRevision: '2026-05-20',
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
    allowPublicDemo: true,
    defaultCurrency: '₹',
    customBlockedTerms: ['therapy', 'salary', 'medical', 'password'],
  };
}

function saveConfig(cfg) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2));
}

function loadStore() {
  if (fs.existsSync(STATE_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
    } catch {}
  }
  return { workspace: null, shares: {}, logs: [] };
}

function saveStore(store) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(store, null, 2));
}

function hashPwd(pwd) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pwd, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPwd(pwd, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, key] = stored.split(':');
  const derived = crypto.scryptSync(pwd, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

function maskKey(k) {
  if (!k) return '';
  if (k.length <= 8) return '••••';
  return `${k.slice(0, 4)}••••${k.slice(-4)}`;
}

function configView(cfg) {
  return {
    hasApiKey: Boolean(cfg.apiKey),
    apiKeyMasked: maskKey(cfg.apiKey),
    model: cfg.model,
    apiRevision: cfg.apiRevision,
    systemPrompt: cfg.systemPrompt,
    allowPublicDemo: cfg.allowPublicDemo,
    defaultCurrency: cfg.defaultCurrency,
    customBlockedTerms: cfg.customBlockedTerms || [],
    availableModels: AVAILABLE_MODELS,
  };
}

function metaOf(cfg) {
  return {
    engine: cfg.apiKey ? 'gemini' : 'local',
    model: cfg.model,
    geminiConfigured: Boolean(cfg.apiKey),
    dbConnected: false,
    storageMode: 'json',
  };
}

function dbStatus() {
  return {
    connected: false,
    storageMode: 'json',
    database: 'hickter_tracych (MySQL active on cPanel PHP)',
    host: 'local-dev',
    error: 'Local Node preview uses JSON storage; MySQL runs on cPanel PHP.',
    tables: [],
  };
}

function addLog(store, action, engine, status, latencyMs, note) {
  store.logs.unshift({
    id: `log-${Date.now()}`,
    timestamp: new Date().toISOString(),
    action,
    engine,
    status,
    latencyMs,
    note,
  });
  store.logs = store.logs.slice(0, 40);
  saveStore(store);
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie || '';
  raw.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx > 0) out[pair.slice(0, idx).trim()] = decodeURIComponent(pair.slice(idx + 1).trim());
  });
  return out;
}

function isAuthed(req) {
  const sid = parseCookies(req).tracy_sid;
  return Boolean(sid && sessions.has(sid));
}

function sendJson(res, status, obj, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 5_000_000) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function extractInteractionText(json) {
  const steps = Array.isArray(json?.steps) ? json.steps : [];
  let text = '';
  for (let i = steps.length - 1; i >= 0; i--) {
    if (steps[i]?.type === 'model_output') {
      const parts = (steps[i].content || []).filter((p) => p?.type === 'text').map((p) => p.text || '');
      text = parts.join('\n') + (text ? '\n' + text : '');
    } else if (text) {
      break;
    }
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
    body: JSON.stringify({
      model: model || 'gemini-4-hydrogen',
      system_instruction: systemInstruction,
      input,
    }),
  });
  const latencyMs = Date.now() - t0;
  const raw = await res.text();
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {}
  if (!res.ok) {
    throw Object.assign(new Error(data?.error?.message || `Gemini HTTP ${res.status}: ${raw.slice(0, 180)}`), {
      status: res.status,
      latencyMs,
    });
  }
  return { text: extractInteractionText(data), status: res.status, latencyMs };
}

function buildCompactEvidence(ws) {
  return (ws.sources || [])
    .slice(0, 8)
    .map((s) => {
      const lines = (s.content || '')
        .split('\n')
        .slice(0, 45)
        .map((l, idx) => `L${idx + 1}: ${l}`);
      return `=== ${s.name} (id:${s.id}${s.isPrivate ? ', PRIVATE' : ''}) ===\n${lines.join('\n')}`;
    })
    .join('\n\n');
}

function localAnswerQuestion(question, ws) {
  const q = question.toLowerCase();
  const monthly = ws.monthly || [];
  const drained = [...monthly].filter((m) => !m.thinEvidence).sort((a, b) => a.energy - b.energy).slice(0, 2);
  const peak = [...monthly].sort((a, b) => b.energy - a.energy)[0];
  const thinMonths = monthly.filter((m) => m.thinEvidence).map((m) => m.month);
  const pushbacks = (ws.insights || []).filter((i) => i.pushbackStatus !== 'none');

  const allCites = (ws.insights || []).flatMap((i) => i.citations || []);
  const pickCites = (terms) => {
    const matched = allCites.filter((c) =>
      terms.some((t) => (c.quote + ' ' + c.date + ' ' + c.sourceName).toLowerCase().includes(t))
    );
    return (matched.length ? matched : allCites).slice(0, 3);
  };

  if (q.includes('drain') || q.includes('worst') || q.includes('burnout') || q.includes('exhaust')) {
    const m1 = drained[0];
    const m2 = drained[1];
    return {
      text: `Your **most draining months** were **${m1?.month}** (energy ${m1?.energy}/100, load ${m1?.load}/100, ${m1?.meetings} meetings) and **${m2?.month}** (energy ${m2?.energy}/100, load ${m2?.load}/100).\n\nWhy: Late-night meetings overlapped with scope creep and stress spending (${ws.currency}${m1?.spend?.toLocaleString() || 0} in ${m1?.month}).${
        pushbacks.length ? `\n\n*Noting your ${pushbacks.length} saved pushback(s) in current context.*` : ''
      }`,
      citations: pickCites([m1?.month?.toLowerCase() || 'sep', 'late', 'coffee', '2026-09', '2026-03']),
      thinWarning: thinMonths.length
        ? `${thinMonths.join(', ')} has thin evidence (${monthly.find((m) => m.thinEvidence)?.sourceCount || 0} note), so it's excluded from worst-month ranking.`
        : undefined,
    };
  }

  if (q.includes('thin') || q.includes('weak') || q.includes('missing') || q.includes('gap')) {
    const flags = (ws.thinFlags || []).map((f) => `• **${f.area}:** ${f.reason}`).join('\n');
    return {
      text: `Here is where my evidence is **honestly weakest**:\n\n${flags || 'No thin flags recorded.'}\n\nUploading those missing logs will tighten confidence before you finalize next year's plan.`,
      citations: [],
      thinWarning: 'Flagged proactively so Tracy avoids inventing stories for missing months.',
    };
  }

  if (q.includes('turning') || q.includes('changed') || q.includes('best') || q.includes('peak')) {
    const tp = (ws.insights || []).find((i) => i.category === 'turning_point');
    return {
      text: `**${tp?.title || 'Key turning point'}**\n\n${tp?.claim || ''}\n\nYour highest-energy month followed closely: **${peak?.month}** (${peak?.energy}/100).`,
      citations: tp?.citations?.slice(0, 3) || pickCites(['may', 'turning', 'ankit', 'friday']),
    };
  }

  if (q.includes('spend') || q.includes('money') || q.includes('contradict') || q.includes('saas')) {
    const bs = (ws.insights || []).find((i) => i.id === 'ins-b2') || (ws.insights || []).find((i) => i.category === 'blind_spot');
    return {
      text: `**Where spending contradicted goals:**\n\n${bs?.claim || 'Silent recurring expenses showed up during high-load months.'}\n\nMeanwhile, spending on delegation/QA consistently produced your highest post-event energy ratings.`,
      citations: pickCites(['saas', 'analytics', 'delegation', 'renew', 'csv']),
      thinWarning: 'Without an invoice/revenue CSV, profitability per client remains unverified.',
    };
  }

  if (q.includes('pushback') || q.includes('reshape') || q.includes('stop') || q.includes('2027') || q.includes('next')) {
    const pbText = pushbacks.length
      ? pushbacks.map((p) => `• **${p.title}** (${p.pushbackStatus})${p.userNote ? ` — "${p.userNote}"` : ''}`).join('\n')
      : 'You have not pushed back on any findings yet — tap **Push Back / Reshape** on any card in Reflect.';
    const stopItems = (ws.plan || []).filter((p) => p.type === 'stop' || p.type === 'guardrail').slice(0, 3);
    return {
      text: `**Active pushbacks / feedback:**\n${pbText}\n\n**Top guardrails for ${Number(ws.year) + 1}:**\n${stopItems
        .map((s) => `• ${s.quarter}: ${s.title} (${s.metric})`)
        .join('\n')}`,
      citations: allCites.slice(0, 2),
    };
  }

  // Generic keyword citation match
  const words = q.split(/\W+/).filter((w) => w.length > 3);
  const matchingCites = pickCites(words);
  return {
    text: `Looking across your ${ws.sources?.length || 0} vault files for **"${question}"**:\n\nThe strongest anchor points to **${matchingCites[0]?.sourceName || 'your records'}** (${matchingCites[0]?.quote || ws.headlineSummary}). Your overall arc still centers on protecting focused energy and keeping delegation/guardrails intact.`,
    citations: matchingCites,
    thinWarning: thinMonths.length ? `Note: ${thinMonths.join(', ')} data is thin; interpret Q4 trends cautiously.` : undefined,
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://127.0.0.1:8787');
  const p = url.pathname;
  const method = req.method || 'GET';

  try {
    const cfg = loadConfig();
    const store = loadStore();

    if (p === '/api/health' && method === 'GET') {
      return sendJson(res, 200, { ok: true, meta: metaOf(cfg) });
    }

    if (p === '/api/workspace' && method === 'GET') {
      return sendJson(res, 200, { workspace: store.workspace, meta: metaOf(cfg) });
    }

    if (p === '/api/workspace' && method === 'PUT') {
      const body = await readBody(req);
      store.workspace = body.workspace;
      saveStore(store);
      return sendJson(res, 200, { ok: true, workspace: store.workspace });
    }

    if (p === '/api/workspace/pack' && method === 'POST') {
      const body = await readBody(req);
      // Let client supply canonical starter pack on reset or clear server snapshot
      store.workspace = null;
      saveStore(store);
      return sendJson(res, 200, { ok: true, workspace: body.workspace || null, meta: metaOf(cfg) });
    }

    if (p === '/api/analyze' && method === 'POST') {
      const body = await readBody(req);
      const ws = body.workspace;
      if (!ws) return sendJson(res, 400, { error: 'Missing workspace' });

      let note = 'Analysis refreshed using built-in Citation Engine (add Gemini key in /adminpanel for live LLM).';
      const updated = { ...ws, lastAnalyzedAt: new Date().toISOString() };

      if (cfg.apiKey) {
        try {
          const prompt = `Analyze this user's year files and return ONLY valid JSON with keys: headlineSummary (string), honestCaveat (string). Keep it brutally honest, warm, and note thin evidence.\n\nSOURCES:\n${buildCompactEvidence(ws)}`;
          const out = await callGemini({
            apiKey: cfg.apiKey,
            model: cfg.model,
            apiRevision: cfg.apiRevision,
            systemInstruction: cfg.systemPrompt,
            input: prompt,
          });
          const cleaned = out.text.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
          const parsed = JSON.parse(cleaned);
          if (parsed.headlineSummary) updated.headlineSummary = parsed.headlineSummary;
          if (parsed.honestCaveat) updated.honestCaveat = parsed.honestCaveat;
          updated.engine = 'gemini';
          updated.engineLabel = `Gemini Live (${cfg.model})`;
          note = `Live analysis complete via ${cfg.model} (${out.latencyMs}ms)`;
          addLog(store, 'analyze', cfg.model, 'ok', out.latencyMs, 'Live Gemini synthesis succeeded');
        } catch (err) {
          addLog(store, 'analyze', cfg.model, 'fallback', err.latencyMs || 0, err.message);
          note = `Gemini fallback (${err.message.slice(0, 70)}) — refreshed via Citation Engine.`;
        }
      } else {
        addLog(store, 'analyze', 'local', 'ok', 12, `Parsed ${ws.sources?.length || 0} sources`);
      }

      store.workspace = updated;
      saveStore(store);
      return sendJson(res, 200, { workspace: updated, meta: metaOf(cfg), note });
    }

    if (p === '/api/ask' && method === 'POST') {
      const body = await readBody(req);
      const { question, workspace } = body;
      if (!question || !workspace) return sendJson(res, 400, { error: 'Missing question or workspace' });

      if (cfg.apiKey) {
        try {
          const pushbacks = (workspace.insights || [])
            .filter((i) => i.pushbackStatus !== 'none')
            .map((i) => `- ${i.title}: [${i.pushbackStatus}] ${i.userNote || i.claim}`)
            .join('\n');
          const prompt = `User question: ${question}\n\nUser pushbacks to honor:\n${pushbacks || 'None yet'}\n\nSources:\n${buildCompactEvidence(workspace)}\n\nAnswer concisely in 2-4 crisp sentences citing exact filenames and line numbers (e.g. journal-notes-2026.md:9). Explicitly mention if evidence is thin.`;
          const out = await callGemini({
            apiKey: cfg.apiKey,
            model: cfg.model,
            apiRevision: cfg.apiRevision,
            systemInstruction: cfg.systemPrompt,
            input: prompt,
          });
          addLog(store, 'ask', cfg.model, 'ok', out.latencyMs, question.slice(0, 60));
          const fallback = localAnswerQuestion(question, workspace);
          return sendJson(res, 200, {
            message: {
              id: `msg-a-${Date.now()}`,
              role: 'assistant',
              text: out.text,
              citations: fallback.citations,
              thinWarning: fallback.thinWarning,
              engine: `Gemini Live · ${cfg.model}`,
              createdAt: new Date().toISOString(),
            },
            meta: metaOf(cfg),
          });
        } catch (err) {
          addLog(store, 'ask', cfg.model, 'fallback', err.latencyMs || 0, err.message);
        }
      }

      const local = localAnswerQuestion(question, workspace);
      addLog(store, 'ask', 'local', 'ok', 8, question.slice(0, 60));
      return sendJson(res, 200, {
        message: {
          id: `msg-a-${Date.now()}`,
          role: 'assistant',
          text: local.text,
          citations: local.citations,
          thinWarning: local.thinWarning,
          engine: 'Tracy Citation Engine',
          createdAt: new Date().toISOString(),
        },
        meta: metaOf(cfg),
      });
    }

    if (p === '/api/share' && method === 'POST') {
      const body = await readBody(req);
      const snapshot = body.snapshot;
      if (!snapshot) return sendJson(res, 400, { error: 'Missing snapshot' });
      const slug = `tracy-${crypto.randomBytes(4).toString('hex')}`;
      const publishedAt = new Date().toISOString();
      store.shares[slug] = { snapshot: { ...snapshot, slug }, publishedAt };
      saveStore(store);
      addLog(store, 'share_publish', 'privacy-shield', 'ok', 5, `Published ${slug} (${snapshot.strippedCount} stripped)`);
      return sendJson(res, 200, {
        slug,
        url: `/share/${slug}`,
        publishedAt,
        strippedCount: snapshot.strippedCount || 0,
      });
    }

    const shareMatch = p.match(/^\/api\/share\/([^/]+)$/);
    if (shareMatch && method === 'GET') {
      const item = store.shares[decodeURIComponent(shareMatch[1])];
      if (!item) return sendJson(res, 404, { error: 'Shared story not found or expired.' });
      return sendJson(res, 200, item);
    }

    // Admin endpoints
    if (p === '/api/admin/status' && method === 'GET') {
      const needsSetup = !cfg.adminPasswordHash;
      const authed = isAuthed(req);
      return sendJson(res, 200, {
        authenticated: authed,
        needsSetup,
        ...(authed ? { config: configView(cfg), db: dbStatus(), logs: store.logs } : {}),
      });
    }

    if (p === '/api/admin/login' && method === 'POST') {
      const body = await readBody(req);
      const pwd = String(body.password || '');
      if (!cfg.adminPasswordHash) {
        if (pwd.length < 6) return sendJson(res, 400, { error: 'Password must be at least 6 characters.' });
        cfg.adminPasswordHash = hashPwd(pwd);
        saveConfig(cfg);
      } else if (!verifyPwd(pwd, cfg.adminPasswordHash)) {
        return sendJson(res, 401, { error: 'Incorrect admin password.' });
      }
      const sid = crypto.randomBytes(24).toString('hex');
      sessions.set(sid, Date.now());
      return sendJson(
        res,
        200,
        { ok: true, authenticated: true, config: configView(cfg), db: dbStatus() },
        { 'Set-Cookie': `tracy_sid=${sid}; Path=/; HttpOnly; SameSite=Lax` }
      );
    }

    if (p === '/api/admin/logout' && method === 'POST') {
      const sid = parseCookies(req).tracy_sid;
      if (sid) sessions.delete(sid);
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': 'tracy_sid=; Path=/; Max-Age=0' });
    }

    if (p.startsWith('/api/admin/') && !isAuthed(req)) {
      return sendJson(res, 401, { error: 'Admin authentication required.' });
    }

    if (p === '/api/admin/config' && method === 'POST') {
      const body = await readBody(req);
      if (body.clearApiKey) cfg.apiKey = '';
      else if (typeof body.apiKey === 'string' && body.apiKey.trim()) cfg.apiKey = body.apiKey.trim();
      if (body.model) cfg.model = String(body.model);
      if (body.apiRevision) cfg.apiRevision = String(body.apiRevision);
      if (typeof body.systemPrompt === 'string') cfg.systemPrompt = body.systemPrompt;
      if (body.defaultCurrency) cfg.defaultCurrency = String(body.defaultCurrency);
      if (Array.isArray(body.customBlockedTerms)) cfg.customBlockedTerms = body.customBlockedTerms;
      saveConfig(cfg);
      addLog(store, 'admin_config', cfg.model, 'ok', 2, cfg.apiKey ? 'API key & settings updated' : 'Settings updated (no key)');
      return sendJson(res, 200, { ok: true, config: configView(cfg), db: dbStatus() });
    }

    if (p === '/api/admin/test-gemini' && method === 'POST') {
      const body = await readBody(req);
      const testKey = (body.apiKey || '').trim() || cfg.apiKey;
      const testModel = (body.model || '').trim() || cfg.model;
      if (!testKey) return sendJson(res, 400, { ok: false, error: 'Enter a Gemini API key first.' });
      try {
        const out = await callGemini({
          apiKey: testKey,
          model: testModel,
          apiRevision: cfg.apiRevision,
          systemInstruction: 'Reply in 5 words max confirming connection.',
          input: 'Say: Tracy Gemini connection verified.',
        });
        addLog(store, 'test_gemini', testModel, 'ok', out.latencyMs, `HTTP ${out.status}`);
        return sendJson(res, 200, { ok: true, model: testModel, status: out.status, latencyMs: out.latencyMs, reply: out.text });
      } catch (err) {
        addLog(store, 'test_gemini', testModel, 'error', err.latencyMs || 0, err.message);
        return sendJson(res, 200, { ok: false, model: testModel, error: err.message });
      }
    }

    if (p === '/api/admin/init-db' && method === 'POST') {
      return sendJson(res, 200, {
        ok: true,
        message: 'Local preview uses JSON files. On cPanel, this verifies & creates all MySQL tables in hickter_tracych.',
        db: dbStatus(),
      });
    }

    if (p === '/api/admin/reset-demo' && method === 'POST') {
      store.workspace = null;
      saveStore(store);
      return sendJson(res, 200, { ok: true, message: 'Workspace reset — reload Tracy to load clean demo pack.' });
    }

    if (p === '/api/admin/password' && method === 'POST') {
      const body = await readBody(req);
      if (!verifyPwd(String(body.currentPassword || ''), cfg.adminPasswordHash)) {
        return sendJson(res, 400, { error: 'Current password is incorrect.' });
      }
      if (String(body.newPassword || '').length < 6) {
        return sendJson(res, 400, { error: 'New password must be at least 6 characters.' });
      }
      cfg.adminPasswordHash = hashPwd(String(body.newPassword));
      saveConfig(cfg);
      return sendJson(res, 200, { ok: true, message: 'Admin password updated.' });
    }

    return sendJson(res, 404, { error: 'API route not found' });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Server error' });
  }
});

const PORT = 8787;
server.listen(PORT, '127.0.0.1', () => {
  console.log(`Tracy local API listening on http://127.0.0.1:${PORT}`);
});
