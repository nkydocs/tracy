import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  KeyRound,
  Languages,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  BookOpen,
  X,
  Plus,
} from 'lucide-react';
import { AdminConfigView, AdminUserItem, api, ApiLogEntry, clearSession, DbStatus, SessionUser } from '../lib/api';
import { AppSettings, LangCode } from '../types';
import { DEFAULT_APP_SETTINGS } from '../lib/i18n';
import { ThemeMode } from '../lib/theme';

interface AdminPanelViewProps {
  user: SessionUser;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBack: () => void;
  onLogout: () => void;
  onConfigUpdated: () => void;
}

type SectionKey = 'overview' | 'ai' | 'voice' | 'users' | 'database' | 'logs' | 'guide';

const NAV: Array<{ key: SectionKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'ai', label: 'Gemini AI Key', icon: KeyRound },
  { key: 'voice', label: 'Voice & Language', icon: Languages },
  { key: 'users', label: 'Users & Roles', icon: Users },
  { key: 'database', label: 'DB & Sync', icon: Database },
  { key: 'logs', label: 'Audit Log', icon: Activity },
  { key: 'guide', label: 'Setup Guide', icon: BookOpen },
];

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  user,
  theme,
  onToggleTheme,
  onBack,
  onLogout,
  onConfigUpdated,
}) => {
  const [section, setSection] = useState<SectionKey>('overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  const [config, setConfig] = useState<AdminConfigView | null>(null);
  const [db, setDb] = useState<DbStatus | null>(null);
  const [logs, setLogs] = useState<ApiLogEntry[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [stats, setStats] = useState({ shares: 0, docs: 0, changes: 0, apiCalls: 0 });

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [model, setModel] = useState('gemini-4-hydrogen');
  const [apiRevision, setApiRevision] = useState('2026-05-20');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [blockedTerms, setBlockedTerms] = useState('');
  const [currency, setCurrency] = useState('₹');
  const [appSettings, setAppSettings] = useState<AppSettings>({ ...DEFAULT_APP_SETTINGS });

  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  // User form
  const [newUser, setNewUser] = useState({ username: '', name: '', role: 'user' as 'user' | 'admin', password: '' });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.adminOverview();
      setConfig(res.config);
      setDb(res.db);
      setLogs(res.logs);
      setUsers(res.users);
      setStats(res.stats);
      setModel(res.config.model);
      setApiRevision(res.config.apiRevision);
      setSystemPrompt(res.config.systemPrompt);
      setBlockedTerms(res.config.customBlockedTerms.join(', '));
      setCurrency(res.config.defaultCurrency);
      if (res.config.appSettings) setAppSettings({ ...DEFAULT_APP_SETTINGS, ...res.config.appSettings });
    } catch (err: any) {
      setNotice({ type: 'err', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const flash = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice((n) => (n?.text === text ? null : n)), 4500);
  };

  const handleSaveConfig = async (clearApiKey = false) => {
    setSaving(true);
    try {
      const res = await api.adminSaveConfig({
        apiKey: apiKeyInput.trim(),
        clearApiKey,
        model,
        apiRevision: apiRevision.trim() || '2026-05-20',
        systemPrompt,
        defaultCurrency: currency || '₹',
        customBlockedTerms: blockedTerms
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        appSettings: { ...appSettings, currency: currency || '₹' },
      });
      setConfig(res.config);
      setDb(res.db);
      setApiKeyInput('');
      flash('ok', clearApiKey ? 'Gemini key cleared — fallback parser active.' : 'Settings saved & live across Tracy!');
      onConfigUpdated();
    } catch (err: any) {
      flash('err', err.message);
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
      await load();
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
      flash(res.ok ? 'ok' : 'err', res.message);
    } catch (err: any) {
      flash('err', err.message);
    }
  };

  const handleResetDemo = async (packId: 'solo_maya' | 'team_raipur') => {
    try {
      const res = await api.adminResetDemo(packId);
      flash('ok', res.message);
      onConfigUpdated();
      await load();
    } catch (err: any) {
      flash('err', err.message);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.adminSaveUser({ ...newUser, active: true });
      setUsers(res.users);
      setNewUser({ username: '', name: '', role: 'user', password: '' });
      flash('ok', 'User account saved.');
    } catch (err: any) {
      flash('err', err.message);
    }
  };

  const handleToggleUser = async (u: AdminUserItem) => {
    try {
      const res = await api.adminSaveUser({
        id: u.id,
        username: u.username,
        name: u.name,
        role: u.role,
        active: !u.active,
      });
      setUsers(res.users);
      flash('ok', `${u.username} ${u.active ? 'disabled' : 'enabled'}.`);
    } catch (err: any) {
      flash('err', err.message);
    }
  };

  const handleSignOut = () => {
    clearSession();
    onLogout();
  };

  return (
    <div className="min-h-dvh flex bg-ink text-foreground">
      {/* Desktop Left Sidebar (Collecto AdminLayout) */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-panel border-r border-line p-4">
        <div className="flex items-center gap-2.5 px-2 pb-4 border-b border-line">
          <div className="h-10 w-10 rounded-2xl bg-berry/20 border border-berry/40 flex items-center justify-center">
            <Sparkles className="h-5 w-5 text-gold" />
          </div>
          <div>
            <div className="font-display text-[16px] uppercase text-foreground leading-none">Tracy</div>
            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-gold mt-1">/admin Portal</div>
          </div>
        </div>

        <nav className="flex-1 py-4 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                onClick={() => setSection(item.key)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-[13px] font-bold transition-all ${
                  active
                    ? 'bg-gold text-[#0B070D]'
                    : 'text-muted hover:text-foreground hover:bg-panel-2'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-3 border-t border-line space-y-2">
          <button
            onClick={onBack}
            className="w-full min-h-[42px] px-3 rounded-xl bg-panel-2 hover:bg-line border border-line text-[12.5px] font-bold text-foreground inline-flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4 text-gold" /> Open User App
          </button>
          <button
            onClick={handleSignOut}
            className="w-full min-h-[42px] px-3 rounded-xl text-[12.5px] font-bold text-bad hover:bg-bad/15 inline-flex items-center gap-2"
          >
            <LogOut className="h-4 w-4" /> Sign Out ({user.username})
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Menu */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-black/65" onClick={() => setMenuOpen(false)} />
          <div className="relative z-10 w-64 bg-panel border-r border-line p-4 flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <span className="font-display text-[15px] uppercase text-gold">/admin Menu</span>
              <button onClick={() => setMenuOpen(false)} className="h-9 w-9 rounded-lg bg-panel-2 flex items-center justify-center">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="py-3 space-y-1 flex-1">
              {NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    onClick={() => {
                      setSection(item.key);
                      setMenuOpen(false);
                    }}
                    className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-[13px] font-bold ${
                      section === item.key ? 'bg-gold text-[#0B070D]' : 'text-muted'
                    }`}
                  >
                    <Icon className="h-4 w-4" /> {item.label}
                  </button>
                );
              })}
            </div>
            <button
              onClick={onBack}
              className="min-h-[42px] rounded-xl bg-panel-2 border border-line text-[12.5px] font-bold mb-2"
            >
              ← User App
            </button>
            <button
              onClick={handleSignOut}
              className="min-h-[42px] rounded-xl text-bad text-[12.5px] font-bold"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-panel/90 backdrop-blur-md border-b border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMenuOpen(true)}
              className="lg:hidden h-10 w-10 rounded-xl bg-panel-2 border border-line flex items-center justify-center"
              aria-label="Open menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <div className="min-w-0">
              <div className="font-display text-[16px] sm:text-[18px] uppercase truncate">
                {NAV.find((n) => n.key === section)?.label}
              </div>
              <div className="text-[11px] font-mono text-muted truncate">
                tracy.hickter.com · {db?.storageMode === 'mysql' ? 'MySQL Live' : 'JSON Dev Mode'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleTheme}
              className="h-10 w-10 rounded-full bg-panel-2 border border-line hover:border-gold/50 flex items-center justify-center text-muted hover:text-gold"
              aria-label="Toggle Day/Night"
            >
              {theme === 'night' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={onBack}
              className="hidden sm:inline-flex min-h-[40px] px-3.5 rounded-full bg-panel-2 border border-line hover:border-gold text-[12px] font-bold items-center gap-1.5"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-gold" /> User App
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-5">
          {notice && (
            <div
              className={`rounded-2xl px-4 py-3 text-[13px] font-semibold border flex items-center gap-2 ${
                notice.type === 'ok'
                  ? 'bg-good/15 border-good/40 text-good'
                  : 'bg-bad/15 border-bad/40 text-bad'
              }`}
            >
              {notice.type === 'ok' ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {notice.text}
            </div>
          )}

          {loading ? (
            <div className="py-20 text-center text-muted inline-flex w-full justify-center items-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin text-gold" /> Loading admin portal…
            </div>
          ) : (
            <>
              {/* OVERVIEW */}
              {section === 'overview' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <KpiCard label="GenAI Engine" value={config?.hasApiKey ? 'LIVE' : 'FALLBACK'} accent={config?.hasApiKey ? 'good' : 'gold'} />
                    <KpiCard label="Docs Stored" value={`${stats.docs}`} accent="info" />
                    <KpiCard label="Shared Stories" value={`${stats.shares}`} accent="berry" />
                    <KpiCard label="Sync Rev" value={`#${db?.rev ?? 0}`} accent="gold" />
                  </div>

                  <section className="hero-surface rounded-[26px] border border-line-2 p-6 shadow-card space-y-4">
                    <div className="label-caps text-gold">Quick Controls</div>
                    <h2 className="font-display text-[20px] uppercase">Ready for Evaluation</h2>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        onClick={() => setSection('ai')}
                        className="min-h-[44px] px-4 rounded-xl bg-gold text-[#0B070D] font-extrabold text-[13px] inline-flex items-center gap-1.5"
                      >
                        <KeyRound className="h-4 w-4" /> Configure Gemini Key
                      </button>
                      <button
                        onClick={() => handleResetDemo('solo_maya')}
                        className="min-h-[44px] px-4 rounded-xl bg-panel-2 border border-line-2 text-foreground font-bold text-[13px]"
                      >
                        Reset Solo Demo
                      </button>
                      <button
                        onClick={() => handleResetDemo('team_raipur')}
                        className="min-h-[44px] px-4 rounded-xl bg-panel-2 border border-line-2 text-foreground font-bold text-[13px]"
                      >
                        Reset Team Demo
                      </button>
                    </div>
                  </section>
                </div>
              )}

              {/* GEMINI AI KEY */}
              {section === 'ai' && (
                <section className="rounded-[26px] bg-panel border border-line p-5 sm:p-6 shadow-card space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-[19px] uppercase">Gemini API Settings</h2>
                      <p className="text-[12.5px] text-muted mt-0.5">
                        Uses current Gemini Interactions REST API (<code className="font-mono text-gold">v1beta/interactions</code>). Stored server-side in <code className="font-mono text-gold">docs</code>.
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase ${
                        config?.hasApiKey
                          ? 'bg-good/15 text-good border border-good/35'
                          : 'bg-gold/15 text-gold border border-gold/35'
                      }`}
                    >
                      {config?.hasApiKey ? `Key · ${config.apiKeyMasked}` : 'Fallback Engine'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className="label-caps block mb-1.5">Gemini API Key</label>
                      <input
                        type="password"
                        value={apiKeyInput}
                        onChange={(e) => setApiKeyInput(e.target.value)}
                        placeholder={config?.hasApiKey ? `Stored (${config.apiKeyMasked}) — enter new to replace` : 'AIza...'}
                        className="w-full min-h-[46px] rounded-xl bg-ink-2 border border-line-2 px-3.5 font-mono text-[13px] focus:border-gold focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="label-caps block mb-1.5">Model</label>
                      <select
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                        className="w-full min-h-[46px] rounded-xl bg-ink-2 border border-line-2 px-3.5 text-[13px] focus:border-gold focus:outline-none"
                      >
                        {(config?.availableModels || []).map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="label-caps block mb-1.5">API Revision</label>
                      <input
                        value={apiRevision}
                        onChange={(e) => setApiRevision(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl bg-ink-2 border border-line-2 px-3 font-mono text-[12.5px]"
                      />
                    </div>
                    <div>
                      <label className="label-caps block mb-1.5">Currency</label>
                      <input
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl bg-ink-2 border border-line-2 px-3 text-[13px]"
                      />
                    </div>
                    <div>
                      <label className="label-caps block mb-1.5">Blocked Terms (comma)</label>
                      <input
                        value={blockedTerms}
                        onChange={(e) => setBlockedTerms(e.target.value)}
                        className="w-full min-h-[44px] rounded-xl bg-ink-2 border border-line-2 px-3 text-[13px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label-caps block mb-1.5">System Instruction</label>
                    <textarea
                      value={systemPrompt}
                      onChange={(e) => setSystemPrompt(e.target.value)}
                      rows={4}
                      className="w-full rounded-2xl bg-ink-2 border border-line-2 p-3 font-mono text-[12.5px] focus:border-gold focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleSaveConfig(false)}
                      disabled={saving}
                      className="min-h-[46px] px-5 rounded-xl bg-gold hover:bg-gold-2 text-[#0B070D] font-extrabold text-[13px] disabled:opacity-50"
                    >
                      {saving ? 'Saving…' : 'Save & Activate'}
                    </button>
                    <button
                      onClick={handleTest}
                      disabled={testing}
                      className="min-h-[46px] px-4 rounded-xl bg-panel-2 border border-line-2 hover:border-good text-good font-bold text-[13px] inline-flex items-center gap-1.5"
                    >
                      <Activity className={`h-4 w-4 ${testing ? 'animate-spin' : ''}`} />
                      {testing ? 'Testing…' : 'Test API Connection'}
                    </button>
                    {config?.hasApiKey && (
                      <button
                        onClick={() => handleSaveConfig(true)}
                        className="min-h-[46px] px-4 rounded-xl bg-panel-2 text-bad border border-bad/30 font-bold text-[13px]"
                      >
                        Clear Key
                      </button>
                    )}
                  </div>

                  {testResult && (
                    <div
                      className={`rounded-2xl p-3.5 text-[12.5px] font-mono border ${
                        testResult.ok
                          ? 'bg-good/15 border-good/40 text-good'
                          : 'bg-bad/15 border-bad/40 text-bad'
                      }`}
                    >
                      {testResult.ok
                        ? `✓ Connected: ${testResult.model} · HTTP ${testResult.status} · ${testResult.latencyMs}ms · "${testResult.reply || testResult.text || 'OK'}"`
                        : `✗ Failed: ${testResult.error}`}
                    </div>
                  )}
                </section>
              )}

              {/* VOICE, TRANSLATION & BRAND CUSTOMIZATION */}
              {section === 'voice' && (
                <section className="rounded-[26px] bg-panel border border-line p-5 sm:p-6 shadow-card space-y-5">
                  <div>
                    <h2 className="font-display text-[19px] uppercase inline-flex items-center gap-2">
                      <Mic className="h-5 w-5 text-gold" /> Voice, Language &amp; Branding (v2.0)
                    </h2>
                    <p className="text-[12.5px] text-muted mt-1">
                      Customize realtime English / Hinglish / हिन्दी translation, voice asking, TTS speak-back, and app title live.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className="label-caps block mb-1.5">App Name</label>
                      <input
                        value={appSettings.appName}
                        onChange={(e) => setAppSettings({ ...appSettings, appName: e.target.value })}
                        className="w-full min-h-[46px] rounded-xl bg-ink-2 border border-line-2 px-3.5 text-[14px] text-foreground focus:border-gold focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="label-caps block mb-1.5">Tagline</label>
                      <input
                        value={appSettings.tagline}
                        onChange={(e) => setAppSettings({ ...appSettings, tagline: e.target.value })}
                        className="w-full min-h-[46px] rounded-xl bg-ink-2 border border-line-2 px-3.5 text-[14px] text-foreground focus:border-gold focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className="label-caps block mb-1.5">Default Language</label>
                      <select
                        value={appSettings.defaultLang}
                        onChange={(e) => setAppSettings({ ...appSettings, defaultLang: e.target.value as LangCode })}
                        className="w-full min-h-[46px] rounded-xl bg-ink-2 border border-line-2 px-3.5 text-[13.5px] text-foreground focus:border-gold focus:outline-none"
                      >
                        <option value="en">English (EN)</option>
                        <option value="hinglish">Hinglish (Roman Hindi + English)</option>
                        <option value="hi">हिन्दी (Devanagari)</option>
                      </select>
                    </div>
                    <div>
                      <label className="label-caps block mb-1.5">Default Speech Locale</label>
                      <select
                        value={appSettings.speechLocale}
                        onChange={(e) => setAppSettings({ ...appSettings, speechLocale: e.target.value })}
                        className="w-full min-h-[46px] rounded-xl bg-ink-2 border border-line-2 px-3.5 text-[13.5px] text-foreground focus:border-gold focus:outline-none"
                      >
                        <option value="en-IN">en-IN (India English / Hinglish)</option>
                        <option value="hi-IN">hi-IN (Hindi)</option>
                        <option value="en-US">en-US (US English)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { key: 'showLangSwitcher', label: 'Top Language Switcher (EN / Hinglish / हिन्दी)', desc: 'Show or hide language pills in top navbar' },
                      { key: 'enableVoice', label: 'Enable Voice Asking', desc: 'Show animated mic buttons in header, Ask bar & Voice Drawer' },
                      { key: 'autoSendVoice', label: 'Auto-Send After Speaking', desc: 'Submit transcript automatically when speech pauses' },
                      { key: 'enableTts', label: 'Speak Replies Aloud (TTS)', desc: 'Show Listen button on assistant messages' },
                      { key: 'realtimeTranslate', label: 'Realtime Translation', desc: 'Allow live switching & translating any reply' },
                      { key: 'showEngineBadge', label: 'Top Engine Badge (Gemini Live)', desc: 'Show or hide AI status pill in top navbar' },
                      { key: 'showThemeToggle', label: 'Top Day / Night Button', desc: 'Show or hide theme toggle in top navbar' },
                      { key: 'showAdminButton', label: 'Top /admin Shield Icon', desc: 'Show or hide admin shortcut icon in top navbar' },
                      { key: 'showQuickFab', label: 'Center + Quick Drawer Button', desc: 'Show or hide gold + button in bottom tabs dock' },
                      { key: 'showBottomBadges', label: 'Bottom Tab Count Badges', desc: 'Show or hide Vault & Thin-Evidence badges' },
                      { key: 'showInstallPrompt', label: 'Download & Install App (PWA)', desc: 'Show 1-time mobile/web install prompt & top Download button (auto-hides once installed)' },
                      { key: 'showStoryFileShare', label: 'Share File Buttons in Story Mode', desc: 'Show or hide per-file public share & social links inside Story Mode' },
                    ].map((opt) => {
                      const on = Boolean(appSettings[opt.key as keyof AppSettings]);
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setAppSettings({ ...appSettings, [opt.key]: !on })}
                          className={`rounded-2xl border p-4 text-left transition-all flex items-start justify-between gap-3 ${
                            on ? 'bg-leaf/25 border-emerald-500/60' : 'bg-panel-2 border-line'
                          }`}
                        >
                          <div>
                            <div className="font-bold text-[13.5px] text-foreground">{opt.label}</div>
                            <div className="text-[11.5px] text-muted mt-0.5">{opt.desc}</div>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                              on ? 'bg-good text-[#0B070D]' : 'bg-ink-2 text-dim border border-line'
                            }`}
                          >
                            {on ? 'ON' : 'OFF'}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => handleSaveConfig(false)}
                    disabled={saving}
                    className="min-h-[46px] px-6 rounded-xl bg-gold hover:bg-gold-2 text-[#0B070D] font-extrabold text-[13px] disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Save Voice & Language Settings'}
                  </button>
                </section>
              )}

              {/* USERS & ROLES */}
              {section === 'users' && (
                <div className="space-y-4">
                  <section className="rounded-[24px] bg-panel border border-line p-5 shadow-card space-y-3">
                    <h2 className="font-display text-[18px] uppercase">Accounts (RBAC)</h2>
                    <div className="space-y-2">
                      {users.map((u) => (
                        <div
                          key={u.id}
                          className="rounded-2xl bg-panel-2 border border-line p-3.5 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[14px] text-foreground">{u.username}</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                  u.role === 'admin'
                                    ? 'bg-berry/20 text-rose border border-berry/40'
                                    : 'bg-info/15 text-info border border-info/35'
                                }`}
                              >
                                {u.role}
                              </span>
                              {!u.active && (
                                <span className="px-2 py-0.5 rounded-full bg-bad/15 text-bad text-[10px] font-bold">
                                  Disabled
                                </span>
                              )}
                            </div>
                            <div className="text-[12px] text-muted">{u.name}</div>
                          </div>
                          {u.username !== 'admin' && (
                            <button
                              onClick={() => handleToggleUser(u)}
                              className="min-h-[36px] px-3 rounded-lg bg-ink-2 border border-line text-[12px] font-bold text-foreground hover:border-gold"
                            >
                              {u.active ? 'Disable' : 'Enable'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  <form
                    onSubmit={handleAddUser}
                    className="rounded-[24px] bg-panel border border-line p-5 shadow-card space-y-3"
                  >
                    <h3 className="font-bold text-[14px] inline-flex items-center gap-1.5">
                      <Plus className="h-4 w-4 text-gold" /> Add / Reset Password for User
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <input
                        value={newUser.username}
                        onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                        placeholder="username"
                        required
                        className="min-h-[42px] rounded-xl bg-ink-2 border border-line-2 px-3 text-[13px]"
                      />
                      <input
                        value={newUser.name}
                        onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                        placeholder="Full name"
                        required
                        className="min-h-[42px] rounded-xl bg-ink-2 border border-line-2 px-3 text-[13px]"
                      />
                      <select
                        value={newUser.role}
                        onChange={(e) => setNewUser({ ...newUser, role: e.target.value as any })}
                        className="min-h-[42px] rounded-xl bg-ink-2 border border-line-2 px-3 text-[13px]"
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                      <input
                        type="password"
                        value={newUser.password}
                        onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                        placeholder="Password (6+)"
                        required
                        minLength={6}
                        className="min-h-[42px] rounded-xl bg-ink-2 border border-line-2 px-3 text-[13px]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="min-h-[42px] px-4 rounded-xl bg-leaf text-snow text-[12.5px] font-bold"
                    >
                      Save Account
                    </button>
                  </form>
                </div>
              )}

              {/* DATABASE & SYNC */}
              {section === 'database' && (
                <section className="rounded-[24px] bg-panel border border-line p-5 sm:p-6 shadow-card space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-[19px] uppercase">MySQL Document Store</h2>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase ${
                        db?.connected ? 'bg-good/15 text-good' : 'bg-gold/15 text-gold'
                      }`}
                    >
                      {db?.storageMode === 'mysql' ? 'MySQL Connected' : 'Local JSON Fallback'}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-ink-2 border border-line p-4 font-mono text-[12.5px] space-y-1.5 text-muted">
                    <div>Database: <strong className="text-foreground">{db?.database}</strong></div>
                    <div>Host: <strong className="text-foreground">{db?.host}</strong></div>
                    <div>Realtime change rev: <strong className="text-gold">#{db?.rev ?? 0}</strong></div>
                    {db?.error && <div className="text-gold pt-1">{db.error}</div>}
                    <div className="pt-2 border-t border-line space-y-1">
                      {(db?.tables || []).map((t) => (
                        <div key={t.name} className="flex justify-between">
                          <span>{t.name}</span>
                          <span className="text-foreground font-bold">{t.rows} rows</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={handleInitDb}
                    className="min-h-[44px] px-5 rounded-xl bg-gold text-[#0B070D] font-extrabold text-[13px]"
                  >
                    Verify / Install docs &amp; changes Schema
                  </button>
                </section>
              )}

              {/* AUDIT LOG */}
              {section === 'logs' && (
                <section className="rounded-[24px] bg-panel border border-line p-5 shadow-card">
                  <h2 className="font-display text-[18px] uppercase mb-3">Recent Activity Log</h2>
                  {logs.length === 0 ? (
                    <p className="text-[13px] text-muted">No entries logged yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-[12px] font-mono">
                        <thead>
                          <tr className="text-dim border-b border-line">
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
                            <tr key={l.id} className="border-b border-line/60 last:border-0">
                              <td className="py-2 pr-3 text-muted whitespace-nowrap">
                                {new Date(l.timestamp).toLocaleTimeString()}
                              </td>
                              <td className="py-2 pr-3 text-foreground">{l.action}</td>
                              <td className="py-2 pr-3 text-gold">{l.engine}</td>
                              <td className="py-2 pr-3">{l.status}</td>
                              <td className="py-2 pr-3">{l.latencyMs}ms</td>
                              <td className="py-2 text-muted max-w-[260px] truncate">{l.note}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* SETUP GUIDE */}
              {section === 'guide' && (
                <section className="rounded-[24px] bg-panel border border-line p-6 shadow-card space-y-3 text-[13.5px] text-muted leading-relaxed">
                  <h2 className="font-display text-[19px] uppercase text-foreground">cPanel &amp; /install Guide</h2>
                  <ol className="list-decimal pl-5 space-y-2">
                    <li>Upload <code className="font-mono text-gold">deploy/tracy-cpanel.zip</code> into <code className="font-mono text-foreground">/tracy</code> and extract.</li>
                    <li>Open <code className="font-mono text-gold">https://tracy.hickter.com/install</code> — the step-by-step installer verifies PHP 8+, installs <code className="font-mono">docs</code> + <code className="font-mono">changes</code> tables, seeds <code className="font-mono">user</code> & <code className="font-mono">admin</code>, and locks itself.</li>
                    <li>Open <code className="font-mono text-gold">/admin</code> → Gemini AI Key → paste your key → Save & Test.</li>
                    <li>Share <code className="font-mono text-gold">https://tracy.hickter.com/</code> with evaluators — public Story links work without login at <code className="font-mono">/share/:slug</code>.</li>
                  </ol>
                  <div className="rounded-xl bg-good/15 border border-good/30 p-3 text-good text-[12.5px] font-semibold flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    Collecto blueprint active: single POST /api/ endpoint, MySQL docs + changes store, HS256 JWT, RBAC, realtime polling.
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
};

const KpiCard: React.FC<{ label: string; value: string; accent: 'gold' | 'good' | 'info' | 'berry' }> = ({
  label,
  value,
  accent,
}) => {
  const cls = {
    gold: 'text-gold border-gold/30',
    good: 'text-good border-good/30',
    info: 'text-info border-info/30',
    berry: 'text-rose border-berry/35',
  }[accent];
  return (
    <div className={`rounded-[22px] bg-panel border p-4 shadow-card ${cls}`}>
      <div className="label-caps !text-[10px]">{label}</div>
      <div className="font-display text-[22px] mt-1">{value}</div>
    </div>
  );
};
