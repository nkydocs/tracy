import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  Lock,
  Activity,
} from 'lucide-react';
import { AdminConfigView, api, ApiLogEntry, DbStatus } from '../lib/api';

interface AdminPanelViewProps {
  onBack: () => void;
  onConfigUpdated: () => void;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({ onBack, onConfigUpdated }) => {
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [config, setConfig] = useState<AdminConfigView | null>(null);
  const [db, setDb] = useState<DbStatus | null>(null);
  const [logs, setLogs] = useState<ApiLogEntry[]>([]);

  // Form fields
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [model, setModel] = useState('gemini-4-hydrogen');
  const [apiRevision, setApiRevision] = useState('2026-05-20');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [blockedTerms, setBlockedTerms] = useState('');
  const [currency, setCurrency] = useState('₹');

  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  const [oldPwd, setOldPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await api.adminStatus();
      setAuthenticated(res.authenticated);
      setNeedsSetup(res.needsSetup);
      if (res.config) {
        setConfig(res.config);
        setModel(res.config.model);
        setApiRevision(res.config.apiRevision);
        setSystemPrompt(res.config.systemPrompt);
        setBlockedTerms(res.config.customBlockedTerms.join(', '));
        setCurrency(res.config.defaultCurrency);
      }
      if (res.db) setDb(res.db);
      if (res.logs) setLogs(res.logs);
    } catch (err: any) {
      setNotice({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      await api.adminLogin(password, needsSetup);
      setPassword('');
      await loadStatus();
      onConfigUpdated();
    } catch (err: any) {
      setAuthError(err.message);
    }
  };

  const handleSave = async (clearKey = false) => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await api.adminSaveConfig({
        apiKey: apiKeyInput.trim(),
        clearApiKey: clearKey,
        model,
        apiRevision: apiRevision.trim() || '2026-05-20',
        systemPrompt,
        allowPublicDemo: true,
        defaultCurrency: currency || '₹',
        customBlockedTerms: blockedTerms
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setConfig(res.config);
      setDb(res.db);
      setApiKeyInput('');
      setNotice({ type: 'ok', text: clearKey ? 'API key cleared. Tracy uses local engine.' : 'Saved! Tracy configuration is now live.' });
      onConfigUpdated();
    } catch (err: any) {
      setNotice({ type: 'err', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.adminTestGemini(apiKeyInput.trim(), model);
      setTestResult(res);
      await loadStatus();
    } catch (err: any) {
      setTestResult({ ok: false, error: err.message });
    } finally {
      setTesting(false);
    }
  };

  const handleInitDb = async () => {
    try {
      const res = await api.adminInitDb();
      setDb(res.db);
      setNotice({ type: 'ok', text: res.message });
    } catch (err: any) {
      setNotice({ type: 'err', text: err.message });
    }
  };

  const handleResetDemo = async (packId: 'solo_maya' | 'team_raipur') => {
    try {
      const res = await api.adminResetDemo(packId);
      setNotice({ type: 'ok', text: res.message });
      onConfigUpdated();
    } catch (err: any) {
      setNotice({ type: 'err', text: err.message });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.adminChangePassword(oldPwd, newPwd);
      setNotice({ type: 'ok', text: res.message });
      setOldPwd('');
      setNewPwd('');
    } catch (err: any) {
      setNotice({ type: 'err', text: err.message });
    }
  };

  const handleLogout = async () => {
    await api.adminLogout();
    setAuthenticated(false);
    setConfig(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="inline-flex items-center gap-2 text-ink-soft font-medium">
          <RefreshCw className="h-4 w-4 animate-spin text-terra" /> Loading Tracy Admin Panel…
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-[28px] bg-[#FFFDF9] border border-stone-200 shadow-card p-6 sm:p-8">
          <button
            onClick={onBack}
            className="text-[12px] font-semibold text-ink-muted hover:text-ink inline-flex items-center gap-1 mb-5"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Tracy
          </button>

          <div className="h-12 w-12 rounded-2xl bg-ink text-paper flex items-center justify-center mb-4">
            <KeyRound className="h-5 w-5 text-terra" />
          </div>
          <h1 className="font-display text-[34px] leading-tight text-ink">
            {needsSetup ? 'Set up Tracy Admin' : 'Tracy Admin Panel'}
          </h1>
          <p className="text-[13px] text-ink-soft mt-1.5">
            {needsSetup
              ? 'Create your admin password once to securely manage your Gemini API key, model, database, and privacy defaults.'
              : 'Sign in to configure your Gemini API key, test live inference, and inspect database health.'}
          </p>

          <form onSubmit={handleAuth} className="mt-5 space-y-3">
            <div>
              <label className="block text-[12px] font-semibold mb-1">
                {needsSetup ? 'Choose Admin Password (min 6 chars)' : 'Admin Password'}
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={needsSetup ? 6 : 1}
                placeholder="Enter password"
                className="w-full rounded-xl bg-white border border-stone-300 px-3.5 py-2.5 text-[14px] focus:border-terra focus:outline-none focus:ring-2 focus:ring-terra/20"
              />
            </div>
            {authError && (
              <div className="rounded-xl bg-blind-soft border border-blind/30 text-blind text-[12.5px] px-3 py-2">
                {authError}
              </div>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-ink hover:bg-terra text-paper font-semibold text-[14px] transition-colors"
            >
              {needsSetup ? 'Create Password & Open Panel' : 'Unlock Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Top bar */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button
            onClick={onBack}
            className="text-[12px] font-semibold text-ink-muted hover:text-ink inline-flex items-center gap-1 mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Tracy App
          </button>
          <h1 className="font-display text-[36px] leading-none text-ink">Admin Control Panel</h1>
          <p className="text-[13px] text-ink-muted mt-1">
            tracy.hickter.com · Configure Gemini API key, model & MySQL health
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-ink-soft text-[12.5px] font-semibold inline-flex items-center gap-1.5"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </header>

      {notice && (
        <div
          className={`rounded-2xl px-4 py-3 text-[13px] font-medium border flex items-center gap-2 ${
            notice.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-blind-soft border-blind/30 text-blind'
          }`}
        >
          {notice.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          {notice.text}
        </div>
      )}

      {/* Gemini API Card */}
      <section className="rounded-[26px] bg-[#FFFDF9] border border-stone-200 shadow-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-2xl bg-terra-soft text-terra-deep flex items-center justify-center">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-semibold text-[16px] text-ink">Gemini API Configuration</h2>
              <p className="text-[12px] text-ink-muted">
                Calls Gemini Interactions REST API (`v1beta/interactions`). Key never leaves server.
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
              config?.hasApiKey
                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                : 'bg-amber-100 text-amber-900 border border-amber-200'
            }`}
          >
            {config?.hasApiKey ? `Active · ${config.apiKeyMasked}` : 'Fallback Engine (No Key)'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-semibold mb-1">Gemini API Key</label>
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder={config?.hasApiKey ? `Stored (${config.apiKeyMasked}) — enter new to replace` : 'AIza...'}
              className="w-full rounded-xl bg-white border border-stone-300 px-3.5 py-2.5 font-mono text-[13px] focus:border-terra focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">Model</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full rounded-xl bg-white border border-stone-300 px-3.5 py-2.5 text-[13px] focus:border-terra focus:outline-none"
            >
              {(config?.availableModels || [
                { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Recommended)', note: 'Fast, balanced reasoning' },
                { id: 'gemini-4-neon', label: 'Gemini 4 Neon', note: 'Frontier intelligence' },
                { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon', note: 'Deepest analysis' },
                { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite', note: 'Fastest & lowest cost' },
                { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite', note: 'Ultra lightweight' },
              ]).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[12px] font-semibold mb-1">API Revision</label>
            <input
              value={apiRevision}
              onChange={(e) => setApiRevision(e.target.value)}
              className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 font-mono text-[12.5px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">Default Currency</label>
            <input
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold mb-1">Global Redacted Terms (comma)</label>
            <input
              value={blockedTerms}
              onChange={(e) => setBlockedTerms(e.target.value)}
              placeholder="therapy, salary, medical"
              className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-[13px]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-semibold mb-1">System Instruction Override</label>
          <textarea
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            rows={3}
            className="w-full rounded-2xl bg-white border border-stone-300 p-3 text-[12.5px] font-mono focus:border-terra focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            onClick={() => handleSave(false)}
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-ink hover:bg-terra text-paper text-[13px] font-semibold transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save & Activate'}
          </button>
          <button
            onClick={handleTest}
            disabled={testing}
            className="px-4 py-2.5 rounded-xl bg-pattern-soft hover:bg-pattern hover:text-white text-pattern text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Activity className={`h-4 w-4 ${testing ? 'animate-spin' : ''}`} />
            {testing ? 'Testing…' : 'Test API Connection'}
          </button>
          {config?.hasApiKey && (
            <button
              onClick={() => handleSave(true)}
              className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-blind-soft hover:text-blind text-ink-soft text-[12.5px] font-semibold"
            >
              Clear Key
            </button>
          )}
        </div>

        {testResult && (
          <div
            className={`rounded-2xl p-3.5 text-[12.5px] font-mono border ${
              testResult.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                : 'bg-blind-soft border-blind/30 text-blind'
            }`}
          >
            {testResult.ok ? (
              <>
                <strong>✓ Connected!</strong> {testResult.model} · HTTP {testResult.status} · {testResult.latencyMs} ms
                {testResult.reply && <div className="mt-1 opacity-85">Reply: “{testResult.reply}”</div>}
              </>
            ) : (
              <>
                <strong>✗ Failed:</strong> {testResult.error}
              </>
            )}
          </div>
        )}
      </section>

      {/* Database & Demo Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="rounded-[24px] bg-[#FFFDF9] border border-stone-200 shadow-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-[15px] inline-flex items-center gap-2">
              <Database className="h-4 w-4 text-pattern" /> Storage / MySQL
            </h2>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                db?.connected ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
              }`}
            >
              {db?.storageMode === 'mysql' ? 'MySQL Connected' : 'Local JSON Mode'}
            </span>
          </div>
          <div className="text-[12.5px] font-mono text-ink-soft space-y-1 bg-stone-50 rounded-xl p-3 border border-stone-200/70">
            <div>DB: {db?.database || 'hickter_tracych'}</div>
            <div>Host: {db?.host || 'localhost'}</div>
            {db?.error && <div className="text-amber-800">Note: {db.error}</div>}
            {db?.tables?.map((t) => (
              <div key={t.name} className="flex justify-between">
                <span>{t.name}</span>
                <span className="font-semibold">{t.rows} rows</span>
              </div>
            ))}
          </div>
          <button
            onClick={handleInitDb}
            className="w-full py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-ink text-[12.5px] font-semibold"
          >
            Verify / Install Schema Tables
          </button>
        </section>

        <section className="rounded-[24px] bg-[#FFFDF9] border border-stone-200 shadow-card p-5 space-y-3">
          <h2 className="font-semibold text-[15px] inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-terra" /> Demo Workspace Controls
          </h2>
          <p className="text-[12.5px] text-ink-soft">
            Reset live demo state back to clean starter data before pitching judges.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleResetDemo('solo_maya')}
              className="py-2 rounded-xl bg-terra-soft text-terra-deep hover:bg-terra hover:text-white text-[12.5px] font-semibold transition-colors"
            >
              Reset Maya Pack
            </button>
            <button
              onClick={() => handleResetDemo('team_raipur')}
              className="py-2 rounded-xl bg-pattern-soft text-pattern hover:bg-pattern hover:text-white text-[12.5px] font-semibold transition-colors"
            >
              Reset Team Pack
            </button>
          </div>

          <form onSubmit={handleChangePassword} className="pt-2 border-t border-stone-200 space-y-2">
            <div className="text-[12px] font-semibold inline-flex items-center gap-1">
              <Lock className="h-3 w-3" /> Change Admin Password
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                value={oldPwd}
                onChange={(e) => setOldPwd(e.target.value)}
                placeholder="Current"
                className="flex-1 min-w-0 rounded-lg border border-stone-300 px-2.5 py-1.5 text-[12px]"
                required
              />
              <input
                type="password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="New (6+)"
                minLength={6}
                className="flex-1 min-w-0 rounded-lg border border-stone-300 px-2.5 py-1.5 text-[12px]"
                required
              />
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-ink text-paper text-[12px] font-semibold">
                Set
              </button>
            </div>
          </form>
        </section>
      </div>

      {/* Recent API Activity Logs */}
      <section className="rounded-[24px] bg-[#FFFDF9] border border-stone-200 shadow-card p-5">
        <h2 className="font-semibold text-[15px] mb-3">Recent Engine & API Activity</h2>
        {logs.length === 0 ? (
          <p className="text-[12.5px] text-ink-muted">No API calls logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px] font-mono">
              <thead>
                <tr className="text-ink-muted border-b border-stone-200">
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Engine</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Latency</th>
                  <th className="py-2">Note</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-b border-stone-100 last:border-0">
                    <td className="py-2 pr-3 text-ink-muted whitespace-nowrap">
                      {new Date(l.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2 pr-3">{l.action}</td>
                    <td className="py-2 pr-3">{l.engine}</td>
                    <td className="py-2 pr-3">{l.status}</td>
                    <td className="py-2 pr-3">{l.latencyMs}ms</td>
                    <td className="py-2 text-ink-soft max-w-[240px] truncate">{l.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
