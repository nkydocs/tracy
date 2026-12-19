import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Languages,
  LogOut,
  Mic,
  Moon,
  Shield,
  Smartphone,
  Sparkles,
  Sun,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AnalysisMeta,
  AppSettings,
  Citation,
  DrawerMode,
  LangCode,
  PlanItem,
  PrivacyRules,
  PushbackStatus,
  RedactedStorySnapshot,
  SourceDocument,
  TabKey,
  WorkspaceState,
} from './types';
import { api, clearSession, getStoredUser, getToken, SessionUser } from './lib/api';
import { applyTheme, getInitialTheme, ThemeMode } from './lib/theme';
import { DEFAULT_APP_SETTINGS, LANG_META, speakText, UI_LABELS } from './lib/i18n';
import { usePwaInstall } from './lib/usePwaInstall';
import { parseVoiceCommand } from './lib/voiceCommands';
import { runStructuredAnalysis } from './lib/analyzer';
import { createMayaPack, createTeamPack } from './data/demoPacks';
import { BottomTabs } from './components/BottomTabs';
import { SwingingDrawer } from './components/SwingingDrawer';
import { VoiceDrawerBody } from './components/VoiceDrawer';
import { PermissionsDrawer } from './components/PermissionsDrawer';
import {
  CitationDrawerBody,
  LanguageDrawerBody,
  MoreDrawerBody,
  PlanItemDrawerBody,
  PrivacyAuditDrawerBody,
  PushbackDrawerBody,
  QuickActionsDrawerBody,
  SourceDrawerBody,
  UploadDrawerBody,
} from './components/DrawerContents';
import { VaultView } from './views/VaultView';
import { ReflectView } from './views/ReflectView';
import { AskView } from './views/AskView';
import { PlanView } from './views/PlanView';
import { StoryView } from './views/StoryView';
import { AdminPanelView } from './views/AdminPanelView';
import { SharedStoryView } from './views/SharedStoryView';
import { SharedFileView } from './views/SharedFileView';
import { PublicHomeView } from './views/PublicHomeView';
import { DemoVideoView } from './views/DemoVideoView';
import { LoginView } from './views/LoginView';

function parseRoute(): { page: 'app' | 'login' | 'admin' | 'share' | 'file' | 'demo'; slug?: string } {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/admin' || path === '/adminpanel' || path.startsWith('/admin/')) return { page: 'admin' };
  if (path === '/login') return { page: 'login' };
  if (path === '/demo') return { page: 'demo' };
  const match = path.match(/^\/share\/([^/]+)$/);
  if (match) return { page: 'share', slug: decodeURIComponent(match[1]) };
  const fmatch = path.match(/^\/file\/([^/]+)$/);
  if (fmatch) return { page: 'file', slug: decodeURIComponent(fmatch[1]) };
  return { page: 'app' };
}

export default function App() {
  const [route, setRoute] = useState(parseRoute);
  const [theme, setTheme] = useState<ThemeMode>(() => getInitialTheme());
  const [user, setUser] = useState<SessionUser | null>(() => (getToken() ? getStoredUser() : null));
  const [authReady, setAuthReady] = useState(false);

  const [tab, setTab] = useState<TabKey>('reflect');
  const [vaultFilter, setVaultFilter] = useState<'all' | 'public' | 'private'>('all');
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => createMayaPack());
  const [meta, setMeta] = useState<AnalysisMeta>({
    engine: 'local',
    model: 'gemini-4-hydrogen',
    geminiConfigured: false,
    dbConnected: false,
    storageMode: 'json',
    settings: DEFAULT_APP_SETTINGS,
  });
  const [lang, setLang] = useState<LangCode>('en');
  const appSettings: AppSettings = { ...DEFAULT_APP_SETTINGS, ...(meta.settings || {}) };
  const pwa = usePwaInstall(Boolean(user) && route.page === 'app' && appSettings.showInstallPrompt);
  const revRef = useRef<number>(0);

  const [drawer, setDrawer] = useState<DrawerMode>({ type: 'closed' });
  const [analyzing, setAnalyzing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone?: 'ok' | 'err' } | null>(null);
  const [showPermDrawer, setShowPermDrawer] = useState(false);

  // One-time initial Voice / Notifications / PWA permission prompt on first load
  useEffect(() => {
    if (!authReady) return;
    if (route.page === 'admin' || route.page === 'share' || route.page === 'file') return;
    try {
      const asked = localStorage.getItem('tracy_perm_setup_seen') === '1';
      if (!asked) {
        const t = window.setTimeout(() => setShowPermDrawer(true), 900);
        return () => window.clearTimeout(t);
      }
    } catch {}
  }, [authReady, route.page]);

  const dismissPermDrawer = () => {
    setShowPermDrawer(false);
    pwa.dismissPrompt();
    try {
      localStorage.setItem('tracy_perm_setup_seen', '1');
    } catch {}
  };

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'night' ? 'day' : 'night'));

  const showToast = useCallback((msg: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ msg, tone });
    setTimeout(() => setToast((t) => (t?.msg === msg ? null : t)), 3200);
  }, []);

  const navigate = (to: string) => {
    window.history.pushState({}, '', to);
    setRoute(parseRoute());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPop = () => setRoute(parseRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Verify existing JWT session on boot
  useEffect(() => {
    if (!getToken()) {
      setUser(null);
      setAuthReady(true);
      return;
    }
    api
      .session()
      .then((res) => {
        setUser(res.user);
        setMeta(res.meta);
        revRef.current = res.rev;
      })
      .catch(() => {
        clearSession();
        setUser(null);
      })
      .finally(() => setAuthReady(true));
  }, []);

  const loadWorkspace = useCallback(async () => {
    if (!getToken()) return;
    try {
      const res = await api.getWorkspace();
      if (res.workspace?.sources?.length) setWorkspace(res.workspace);
      if (res.meta) {
        setMeta(res.meta);
        if (res.meta.settings?.defaultLang) setLang(res.meta.settings.defaultLang);
      }
      if (typeof res.rev === 'number') revRef.current = res.rev;
    } catch {
      // Keep starter pack if empty
    }
  }, []);

  useEffect(() => {
    if (user) loadWorkspace();
  }, [user, loadWorkspace]);

  // Collecto realtime polling (`sync.changes`) every 6 seconds
  useEffect(() => {
    if (!user || route.page !== 'app') return;
    const timer = window.setInterval(async () => {
      try {
        const res = await api.syncChanges(revRef.current);
        setMeta(res.meta);
        if (res.rev > revRef.current) {
          revRef.current = res.rev;
          if (res.changedCols.includes('workspaces')) {
            const wsRes = await api.getWorkspace();
            if (wsRes.workspace?.sources?.length) setWorkspace(wsRes.workspace);
          }
        }
      } catch {
        // Silent retry
      }
    }, 6000);
    return () => window.clearInterval(timer);
  }, [user, route.page]);

  const persistWorkspace = useCallback(async (next: WorkspaceState) => {
    setWorkspace(next);
    try {
      const res = await api.saveWorkspace(next);
      if (typeof res.rev === 'number') revRef.current = res.rev;
    } catch {
      // Non-fatal
    }
  }, []);

  const handleCitationClick = (citation: Citation) => {
    const source = workspace.sources.find((s) => s.id === citation.sourceId);
    setDrawer({ type: 'citation', citation, source });
  };

  const handleAddSource = (doc: Omit<SourceDocument, 'id' | 'uploadedAt'>) => {
    const created: SourceDocument = {
      ...doc,
      id: `src-${Date.now()}`,
      uploadedAt: new Date().toISOString(),
    };
    const nextSources = [created, ...workspace.sources];
    const computed = runStructuredAnalysis(nextSources, workspace.currency);
    persistWorkspace({
      ...workspace,
      sources: nextSources,
      monthly: computed.monthly,
      thinFlags: computed.thinFlags,
      insights: computed.insights,
      plan: computed.plan,
      headlineSummary: computed.headlineSummary,
      honestCaveat: computed.honestCaveat,
      lastAnalyzedAt: new Date().toISOString(),
    });
    showToast(`Added "${created.name}" & recomputed ${computed.insights.length} insights`);
  };

  const handleTogglePrivate = (sourceId: string) => {
    const nextSources = workspace.sources.map((s) =>
      s.id === sourceId
        ? {
            ...s,
            isPrivate: !s.isPrivate,
            privateLineCount: !s.isPrivate ? s.lineCount : countTaggedPrivateLines(s.content),
          }
        : s
    );
    persistWorkspace({ ...workspace, sources: nextSources });
    const target = nextSources.find((s) => s.id === sourceId);
    showToast(target?.isPrivate ? 'Locked Private — excluded from Story' : 'Marked Shareable');
  };

  const handleToggleFileShare = async (source: SourceDocument) => {
    const nextEnabled = !(source.publicShare?.enabled);
    try {
      const res = await api.toggleFileShare({
        sourceId: source.id,
        name: source.name,
        kind: source.kind,
        dateRange: source.dateRange,
        content: source.content,
        enabled: nextEnabled,
        existingSlug: source.publicShare?.slug,
      });
      const fullUrl = `${window.location.origin}${res.url}`;
      const nextSources = workspace.sources.map((s) =>
        s.id === source.id
          ? {
              ...s,
              publicShare: {
                enabled: res.enabled,
                slug: res.slug,
                url: fullUrl,
                strippedCount: res.strippedCount,
                updatedAt: res.updatedAt,
              },
            }
          : s
      );
      await persistWorkspace({ ...workspace, sources: nextSources });
      showToast(
        res.enabled
          ? `Public link enabled for ${source.name}${res.strippedCount ? ` (${res.strippedCount} private lines stripped)` : ''}`
          : `Public link disabled for ${source.name}`
      );
    } catch (err: any) {
      showToast(err.message || 'Could not update share link', 'err');
    }
  };

  const handleDeleteSource = (sourceId: string) => {
    const nextSources = workspace.sources.filter((s) => s.id !== sourceId);
    const computed = runStructuredAnalysis(nextSources, workspace.currency);
    persistWorkspace({
      ...workspace,
      sources: nextSources,
      monthly: computed.monthly,
      thinFlags: computed.thinFlags,
      insights: computed.insights,
      plan: computed.plan,
      headlineSummary: computed.headlineSummary,
      honestCaveat: computed.honestCaveat,
      lastAnalyzedAt: new Date().toISOString(),
    });
    showToast('Source removed & analysis updated');
  };

  const handleSwitchPack = async (packId: 'solo_maya' | 'team_raipur') => {
    try {
      const res = await api.resetPack(packId);
      setMeta(res.meta);
      revRef.current = res.rev;
    } catch {}
    const fresh = packId === 'solo_maya' ? createMayaPack() : createTeamPack();
    await persistWorkspace(fresh);
    showToast(packId === 'solo_maya' ? 'Loaded Solo Pack (Maya)' : 'Loaded Team Pack (Kaveri)');
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const res = await api.analyze(workspace);
      setWorkspace(res.workspace);
      setMeta(res.meta);
      revRef.current = res.rev;
      setTab('reflect');
      showToast(res.note || 'Analysis updated');
    } catch (err: any) {
      showToast(err.message || 'Analysis failed', 'err');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleQuickConfirm = (insightId: string) => {
    const nextInsights = workspace.insights.map((i) =>
      i.id === insightId
        ? { ...i, pushbackStatus: (i.pushbackStatus === 'confirmed' ? 'none' : 'confirmed') as PushbackStatus }
        : i
    );
    persistWorkspace({ ...workspace, insights: nextInsights });
    showToast('Feedback saved for future Q&A');
  };

  const handleSavePushback = (id: string, status: PushbackStatus, userNote: string, claim: string) => {
    const nextInsights = workspace.insights.map((i) =>
      i.id === id
        ? {
            ...i,
            pushbackStatus: status,
            userNote,
            originalClaim: i.originalClaim || i.claim,
            claim: status === 'reshaped' ? claim : i.claim,
            updatedAt: new Date().toISOString(),
          }
        : i
    );
    persistWorkspace({ ...workspace, insights: nextInsights });
    showToast(status === 'disputed' ? 'Disputed — removed from Story' : 'Conclusion reshaped & saved');
  };

  const handleAsk = async (question: string, askLang: LangCode = lang, viaVoice = false) => {
    // Check direct voice/chat "open file" or "open tab" commands first!
    const cmd = parseVoiceCommand(question, workspace.sources);
    if (cmd.kind === 'open_file') {
      const replyText =
        askLang === 'hi'
          ? `**${cmd.source.name}** खोल दिया गया है (${cmd.source.lineCount} लाइनें)।`
          : askLang === 'hinglish'
          ? `**${cmd.source.name}** open kar diya hai (${cmd.source.lineCount} lines).`
          : `Opened **${cmd.source.name}** (${cmd.source.lineCount} lines) right in the viewer drawer.`;
      const nextMsgs = [
        ...workspace.messages,
        { id: `msg-u-${Date.now()}`, role: 'user' as const, text: viaVoice ? `🎙 ${question}` : question, createdAt: new Date().toISOString() },
        { id: `msg-a-${Date.now() + 1}`, role: 'assistant' as const, text: replyText, engine: 'Voice Command', createdAt: new Date().toISOString() },
      ];
      persistWorkspace({ ...workspace, messages: nextMsgs });
      window.setTimeout(() => setDrawer({ type: 'source', source: cmd.source }), 40);
      showToast(`Opened ${cmd.source.name}`);
      if (viaVoice && appSettings.enableTts) speakText(replyText, askLang);
      return;
    }
    if (cmd.kind === 'open_tab') {
      setTab(cmd.tab);
      showToast(`Switched to ${UI_LABELS[askLang].tabs[cmd.tab]}`);
      return;
    }

    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: 'user' as const,
      text: viaVoice ? `🎙 ${question}` : question,
      createdAt: new Date().toISOString(),
    };
    const optimistic: WorkspaceState = { ...workspace, messages: [...workspace.messages, userMsg] };
    setWorkspace(optimistic);
    setTab('ask');
    setAsking(true);
    try {
      const res = await api.ask(question, optimistic, askLang, viaVoice);
      setMeta(res.meta);
      await persistWorkspace({ ...optimistic, messages: [...optimistic.messages, res.message] });
    } catch (err: any) {
      await persistWorkspace({
        ...optimistic,
        messages: [
          ...optimistic.messages,
          {
            id: `msg-e-${Date.now()}`,
            role: 'assistant',
            text: `Couldn't reach the backend (${err.message}).`,
            createdAt: new Date().toISOString(),
          },
        ],
      });
    } finally {
      setAsking(false);
    }
  };

  const handleSavePlanItem = (item: PlanItem) => {
    const exists = workspace.plan.some((p) => p.id === item.id);
    const nextPlan = exists
      ? workspace.plan.map((p) => (p.id === item.id ? item : p))
      : [...workspace.plan, item];
    persistWorkspace({ ...workspace, plan: nextPlan });
    showToast(exists ? 'Goal updated' : `Added to ${item.quarter}`);
  };

  const handleTogglePlanDone = (id: string) => {
    persistWorkspace({
      ...workspace,
      plan: workspace.plan.map((p) =>
        p.id === id ? { ...p, status: (p.status === 'done' ? 'planned' : 'done') as PlanItem['status'] } : p
      ),
    });
  };

  const handleDeletePlanItem = (id: string) => {
    persistWorkspace({ ...workspace, plan: workspace.plan.filter((p) => p.id !== id) });
    showToast('Goal removed');
  };

  const handleUpdatePrivacy = (rules: PrivacyRules) => {
    persistWorkspace({ ...workspace, privacyRules: rules });
  };

  const handlePublishShare = async (snapshot: RedactedStorySnapshot) => {
    setPublishing(true);
    try {
      const res = await api.publishShare(snapshot);
      const url = `${window.location.origin}/share/${res.slug}`;
      await persistWorkspace({
        ...workspace,
        publishedShare: { slug: res.slug, url, publishedAt: res.publishedAt, strippedCount: res.strippedCount },
      });
      showToast(`Published safe link (${res.strippedCount} private items stripped)`);
    } catch (err: any) {
      showToast(err.message || 'Publish failed', 'err');
    } finally {
      setPublishing(false);
    }
  };

  const handleLogout = () => {
    clearSession();
    setUser(null);
    navigate('/');
  };

  const handleInstallClick = async () => {
    const outcome = await pwa.triggerInstall();
    if (outcome === 'accepted') {
      showToast(`${appSettings.appName} installed!`);
    } else if (outcome === 'ios') {
      showToast('iPhone/iPad: Tap Share → "Add to Home Screen"');
    } else if (outcome === 'manual') {
      showToast('Browser menu (⋮) → "Install app" or "Add to Home screen"');
    }
  };

  // Public 2-minute animated Hinglish Demo — no login required!
  if (route.page === 'demo') {
    return <DemoVideoView onBack={() => navigate('/')} />;
  }

  // Public shared story or single file — no login required!
  if (route.page === 'share' && route.slug) {
    return <SharedStoryView slug={route.slug} onBack={() => navigate('/')} />;
  }
  if (route.page === 'file' && route.slug) {
    return <SharedFileView slug={route.slug} onBack={() => navigate('/')} />;
  }

  if (!authReady) {
    return (
      <div className="min-h-dvh flex items-center justify-center text-muted text-[13px] font-mono">
        Booting Tracy…
      </div>
    );
  }

  // Admin route
  if (route.page === 'admin') {
    if (!user || user.role !== 'admin') {
      return (
        <LoginView
          mode="admin"
          theme={theme}
          onToggleTheme={toggleTheme}
          onSwitchMode={(m) => navigate(m === 'admin' ? '/admin' : '/')}
          onSuccess={(u) => {
            setUser(u);
            navigate('/admin');
          }}
        />
      );
    }
    return (
      <AdminPanelView
        user={user}
        theme={theme}
        onToggleTheme={toggleTheme}
        onBack={() => navigate('/')}
        onLogout={handleLogout}
        onConfigUpdated={loadWorkspace}
      />
    );
  }

  // Dedicated login route
  if (route.page === 'login') {
    return (
      <LoginView
        mode="user"
        theme={theme}
        onToggleTheme={toggleTheme}
        onSwitchMode={(m) => navigate(m === 'admin' ? '/admin' : '/login')}
        onSuccess={(u) => {
          setUser(u);
          navigate('/');
        }}
      />
    );
  }

  // Public Homepage at `/` when logged OUT — shows ONLY public Announcements, Files & Events!
  if (!user) {
    return (
      <>
        <PublicHomeView
          theme={theme}
          appName={appSettings.appName}
          tagline={appSettings.tagline}
          showInstall={appSettings.showInstallPrompt && !pwa.isInstalled}
          onToggleTheme={toggleTheme}
          onInstall={handleInstallClick}
          onOpenLogin={(mode) => navigate(mode === 'admin' ? '/admin' : '/login')}
          onOpenDemo={() => navigate('/demo')}
        />
        <PermissionsDrawer
          open={showPermDrawer}
          appName={appSettings.appName}
          enableVoice={appSettings.enableVoice}
          canInstall={appSettings.showInstallPrompt && !pwa.isInstalled}
          isIos={pwa.isIos}
          onClose={dismissPermDrawer}
          onInstall={handleInstallClick}
          onToast={showToast}
        />
      </>
    );
  }

  const drawerMeta = getDrawerMeta(drawer, lang);

  return (
    <div className="min-h-dvh flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 no-print bg-panel/85 backdrop-blur-lg border-b border-line">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <button onClick={() => setTab('reflect')} className="flex items-center gap-2.5 shrink-0">
            <div className="h-9 w-9 rounded-xl bg-ink-2 border border-gold/50 text-foreground flex items-center justify-center relative">
              <span className="font-display text-[17px] leading-none">T</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-gold" />
            </div>
            <div className="text-left leading-tight">
              <div className="font-display text-[17px] uppercase leading-none text-foreground">
                {appSettings.appName}
              </div>
              <div className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-muted hidden sm:block mt-0.5">
                {appSettings.tagline}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Clean Translate Drawer Trigger (no crowded inline pills!) */}
            {appSettings.showLangSwitcher && (
              <button
                type="button"
                onClick={() => setDrawer({ type: 'language' })}
                title="Change Language / Realtime Translation"
                aria-label="Translate / Language"
                className="min-h-[38px] px-3 rounded-full bg-panel-2 border border-line hover:border-gold text-foreground text-[11.5px] font-bold inline-flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Languages className="h-4 w-4 text-gold shrink-0" />
                <span>{LANG_META[lang].short}</span>
              </button>
            )}

            {appSettings.enableVoice && (
              <motion.button
                whileTap={{ scale: 0.93 }}
                onClick={() => setDrawer({ type: 'voice', autoStart: true })}
                title={UI_LABELS[lang].askByVoice}
                aria-label={UI_LABELS[lang].askByVoice}
                className="min-h-[38px] px-3 sm:px-3.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 bg-gold hover:bg-gold-2 text-[#0B070D] shadow-sm transition-colors shrink-0"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0B070D] opacity-45" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#0B070D]" />
                </span>
                <Mic className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline">{UI_LABELS[lang].askByVoice}</span>
              </motion.button>
            )}

            {appSettings.showInstallPrompt && !pwa.isInstalled && (
              <button
                onClick={handleInstallClick}
                title={UI_LABELS[lang].downloadInstall}
                aria-label={UI_LABELS[lang].downloadInstall}
                className="min-h-[38px] px-2.5 sm:px-3 rounded-full text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 bg-leaf hover:bg-emerald-600 text-snow shadow-sm transition-colors shrink-0"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">{UI_LABELS[lang].installApp}</span>
              </button>
            )}

            {appSettings.showEngineBadge && (
              <button
                onClick={() => navigate('/admin')}
                className={`min-h-[38px] px-3 rounded-full text-[10.5px] font-bold uppercase tracking-wider hidden lg:inline-flex items-center gap-1.5 border transition-colors ${
                  meta.geminiConfigured
                    ? 'bg-good/15 border-good/35 text-good'
                    : 'bg-panel-2 border-line text-gold hover:border-gold/50'
                }`}
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>{meta.geminiConfigured ? UI_LABELS[lang].geminiLive : UI_LABELS[lang].citationEngine}</span>
              </button>
            )}

            {appSettings.showThemeToggle && (
              <button
                onClick={toggleTheme}
                aria-label="Toggle Day/Night"
                className="h-9 w-9 rounded-full bg-panel-2 border border-line hover:border-gold text-muted hover:text-gold hidden sm:flex items-center justify-center transition-colors shrink-0"
              >
                {theme === 'night' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            )}

            {appSettings.showAdminButton && (
              <button
                onClick={() => navigate('/admin')}
                aria-label="Admin Portal"
                title="/admin Portal"
                className="h-9 w-9 rounded-full bg-panel-2 border border-line hover:border-berry text-muted hover:text-rose hidden sm:flex items-center justify-center transition-colors shrink-0"
              >
                <Shield className="h-4 w-4" />
              </button>
            )}

            <button
              onClick={handleLogout}
              aria-label="Sign out"
              title={`Sign out (${user.username})`}
              className="h-9 w-9 rounded-full bg-panel-2 border border-line hover:border-bad text-muted hover:text-bad hidden md:flex items-center justify-center transition-colors shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 pb-dock focus:outline-none">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {tab === 'vault' && (
              <VaultView
                workspace={workspace}
                analyzing={analyzing}
                defaultFilter={vaultFilter}
                onOpenUpload={() => setDrawer({ type: 'upload' })}
                onOpenSource={(source) => setDrawer({ type: 'source', source })}
                onTogglePrivate={handleTogglePrivate}
                onToggleFileShare={handleToggleFileShare}
                onDeleteSource={handleDeleteSource}
                onAnalyze={handleAnalyze}
                onSwitchPack={handleSwitchPack}
              />
            )}
            {tab === 'reflect' && (
              <ReflectView
                workspace={workspace}
                onCitationClick={handleCitationClick}
                onPushbackClick={(insight) => setDrawer({ type: 'pushback', insight })}
                onQuickConfirm={handleQuickConfirm}
                onAskAbout={handleAsk}
                onGoVault={() => setTab('vault')}
              />
            )}
            {tab === 'ask' && (
              <AskView
                workspace={workspace}
                sending={asking}
                lang={lang}
                enableVoice={appSettings.enableVoice}
                enableTts={appSettings.enableTts}
                realtimeTranslate={appSettings.realtimeTranslate}
                onChangeLang={setLang}
                onOpenVoice={() => setDrawer({ type: 'voice', autoStart: true })}
                onSend={handleAsk}
                onCitationClick={handleCitationClick}
                onClearChat={() =>
                  persistWorkspace({
                    ...workspace,
                    messages: [workspace.messages[0]].filter(Boolean),
                  })
                }
              />
            )}
            {tab === 'plan' && (
              <PlanView
                workspace={workspace}
                onAddGoal={(defaultQuarter) => setDrawer({ type: 'plan_item', defaultQuarter })}
                onEditGoal={(item) => setDrawer({ type: 'plan_item', item })}
                onToggleDone={handleTogglePlanDone}
                onDeleteGoal={handleDeletePlanItem}
              />
            )}
            {tab === 'story' && (
              <StoryView
                workspace={workspace}
                publishing={publishing}
                showStoryFileShare={appSettings.showStoryFileShare}
                onUpdatePrivacy={handleUpdatePrivacy}
                onOpenPrivacyAudit={(snapshot) => setDrawer({ type: 'privacy', snapshot })}
                onPublishShare={handlePublishShare}
                onToggleFileShare={handleToggleFileShare}
                onCitationClick={handleCitationClick}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomTabs
        active={tab}
        lang={lang}
        showQuickFab={appSettings.showQuickFab}
        showBadges={appSettings.showBottomBadges}
        privateCount={workspace.sources.filter((s) => s.isPrivate || s.privateLineCount > 0).length}
        thinCount={workspace.thinFlags.length}
        moreActive={drawer.type === 'more'}
        onOpenPrivate={() => {
          setVaultFilter('private');
          setTab('vault');
        }}
        onOpenStory={() => setTab('story')}
        onQuickAction={() => setDrawer({ type: 'quick_actions' })}
        onOpenAsk={() => setTab('ask')}
        onOpenMore={() => setDrawer({ type: 'more' })}
      />

      <SwingingDrawer
        open={drawer.type !== 'closed'}
        onClose={() => setDrawer({ type: 'closed' })}
        kicker={drawerMeta.kicker}
        title={drawerMeta.title}
        subtitle={drawerMeta.subtitle}
        accent={drawerMeta.accent}
        size={drawer.type === 'source' || drawer.type === 'privacy' ? 'tall' : 'auto'}
      >
        {drawer.type === 'citation' && (
          <CitationDrawerBody citation={drawer.citation} source={drawer.source} />
        )}
        {drawer.type === 'pushback' && (
          <PushbackDrawerBody
            insight={drawer.insight}
            onSave={handleSavePushback}
            onClose={() => setDrawer({ type: 'closed' })}
          />
        )}
        {drawer.type === 'upload' && (
          <UploadDrawerBody
            onAdd={handleAddSource}
            onClose={() => setDrawer({ type: 'closed' })}
          />
        )}
        {drawer.type === 'source' && <SourceDrawerBody source={drawer.source} />}
        {drawer.type === 'privacy' && <PrivacyAuditDrawerBody snapshot={drawer.snapshot} />}
        {drawer.type === 'plan_item' && (
          <PlanItemDrawerBody
            item={drawer.item}
            defaultQuarter={drawer.defaultQuarter}
            onSave={handleSavePlanItem}
            onClose={() => setDrawer({ type: 'closed' })}
          />
        )}
        {drawer.type === 'voice' && (
          <VoiceDrawerBody
            lang={lang}
            onChangeLang={setLang}
            autoSend={appSettings.autoSendVoice}
            autoStart={drawer.autoStart}
            onSubmit={(text, voiceLang) => handleAsk(text, voiceLang, true)}
            onClose={() => setDrawer({ type: 'closed' })}
          />
        )}
        {drawer.type === 'language' && (
          <LanguageDrawerBody
            lang={lang}
            onSelect={(next) => {
              setLang(next);
              showToast(`Language: ${LANG_META[next].label}`);
            }}
            onClose={() => setDrawer({ type: 'closed' })}
          />
        )}
        {drawer.type === 'more' && (
          <MoreDrawerBody
            lang={lang}
            theme={theme}
            thinCount={workspace.thinFlags.length}
            sourceCount={workspace.sources.length}
            canInstall={appSettings.showInstallPrompt && !pwa.isInstalled}
            onJump={(t) => setTab(t)}
            onOpenVaultAll={() => {
              setVaultFilter('all');
              setTab('vault');
            }}
            onOpenVoice={() => setDrawer({ type: 'voice', autoStart: true })}
            onOpenLanguage={() => setDrawer({ type: 'language' })}
            onToggleTheme={toggleTheme}
            onOpenAdmin={() => navigate('/admin')}
            onInstall={handleInstallClick}
            onLogout={handleLogout}
            onClose={() => setDrawer({ type: 'closed' })}
          />
        )}
        {drawer.type === 'quick_actions' && (
          <QuickActionsDrawerBody
            onUpload={() => setDrawer({ type: 'upload' })}
            onAnalyze={handleAnalyze}
            onJump={(t) => setTab(t)}
            onAskPreset={handleAsk}
            onAddGoal={() => setDrawer({ type: 'plan_item', defaultQuarter: 'Q1' })}
            onClose={() => setDrawer({ type: 'closed' })}
          />
        )}
      </SwingingDrawer>

      {/* Unified one-time Voice, Alerts & PWA Install Setup Drawer (mobile + desktop) */}
      <PermissionsDrawer
        open={showPermDrawer && drawer.type === 'closed'}
        appName={appSettings.appName}
        enableVoice={appSettings.enableVoice}
        canInstall={appSettings.showInstallPrompt && !pwa.isInstalled}
        isIos={pwa.isIos}
        onClose={dismissPermDrawer}
        onInstall={handleInstallClick}
        onToast={showToast}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 no-print"
          >
            <div
              role={toast.tone === 'err' ? 'alert' : 'status'}
              aria-live={toast.tone === 'err' ? 'assertive' : 'polite'}
              aria-atomic="true"
              className={`px-4 py-2.5 rounded-full shadow-lg text-[13px] font-bold inline-flex items-center gap-2 border ${
                toast.tone === 'err'
                  ? 'bg-bad text-snow border-red-400'
                  : 'bg-panel border-gold/50 text-foreground'
              }`}
            >
              {toast.tone === 'err' ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-good" />
              )}
              {toast.msg}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function getDrawerMeta(drawer: DrawerMode, lang: LangCode = 'en'): {
  kicker?: string;
  title?: string;
  subtitle?: string;
  accent?: 'terra' | 'pattern' | 'turn' | 'blind' | 'ink' | 'slate';
} {
  const lbl = UI_LABELS[lang]?.drawer || UI_LABELS.en.drawer;
  switch (drawer.type) {
    case 'citation':
      return {
        kicker: 'Verified Citation',
        title: drawer.citation.sourceName,
        subtitle: `Lines ${drawer.citation.lineStart}–${drawer.citation.lineEnd}`,
        accent: 'terra',
      };
    case 'pushback':
      return {
        kicker: 'Push Back & Reshape',
        title: drawer.insight.title,
        subtitle: 'Refinements ripple into Ask & Story immediately.',
        accent: 'turn',
      };
    case 'upload':
      return {
        kicker: 'Evidence Vault',
        title: 'Add Source File',
        subtitle: '.csv, .ics, .md, .txt, .json or pasted notes',
        accent: 'terra',
      };
    case 'source':
      return {
        kicker: drawer.source.isPrivate ? 'Private Source (Excluded)' : 'Source Inspector',
        title: drawer.source.name,
        subtitle: `${drawer.source.lineCount} lines · Gold-highlighted lines auto-redact`,
        accent: drawer.source.isPrivate ? 'terra' : 'pattern',
      };
    case 'privacy':
      return {
        kicker: 'Privacy Shield Audit',
        title: `${drawer.snapshot.strippedCount} Stripped`,
        subtitle: 'Physically excluded from published Story JSON.',
        accent: 'pattern',
      };
    case 'plan_item':
      return {
        kicker: 'Upcoming Year Plan',
        title: drawer.item ? 'Edit Goal' : 'New Goal',
        accent: 'pattern',
      };
    case 'voice':
      return {
        kicker: lbl.voiceKicker,
        title: lbl.voiceTitle,
        subtitle: lbl.voiceSub,
        accent: 'terra',
      };
    case 'language':
      return {
        kicker: lbl.langKicker,
        title: lbl.langTitle,
        subtitle: lbl.langSub,
        accent: 'pattern',
      };
    case 'more':
      return {
        kicker: lbl.moreKicker,
        title: lbl.moreTitle,
        subtitle: lbl.moreSub,
        accent: 'ink',
      };
    case 'quick_actions':
      return {
        kicker: 'Command Drawer',
        title: lbl.quickTitle,
        subtitle: lbl.quickSub,
        accent: 'ink',
      };
    default:
      return {};
  }
}

function countTaggedPrivateLines(content: string): number {
  let c = 0;
  let inBlock = false;
  for (const l of content.split('\n')) {
    if (/\[PRIVATE\]/i.test(l)) inBlock = true;
    if (inBlock || /#private/i.test(l)) c++;
    if (/\[\/PRIVATE\]/i.test(l)) inBlock = false;
  }
  return c;
}
