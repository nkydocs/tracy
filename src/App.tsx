import React, { useCallback, useEffect, useState } from 'react';
import { Settings2, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AnalysisMeta,
  Citation,
  DrawerMode,
  PlanItem,
  PrivacyRules,
  PushbackStatus,
  RedactedStorySnapshot,
  SourceDocument,
  TabKey,
  WorkspaceState,
} from './types';
import { api } from './lib/api';
import { createMayaPack, createTeamPack } from './data/demoPacks';
import { BottomTabs } from './components/BottomTabs';
import { SwingingDrawer } from './components/SwingingDrawer';
import {
  CitationDrawerBody,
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

function parseRoute(): { page: 'app' | 'admin' | 'share'; slug?: string } {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/adminpanel' || path.startsWith('/adminpanel/')) return { page: 'admin' };
  const match = path.match(/^\/share\/([^/]+)$/);
  if (match) return { page: 'share', slug: decodeURIComponent(match[1]) };
  return { page: 'app' };
}

export default function App() {
  const [route, setRoute] = useState(parseRoute);
  const [tab, setTab] = useState<TabKey>('reflect');
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => createMayaPack());
  const [meta, setMeta] = useState<AnalysisMeta>({
    engine: 'local',
    model: 'gemini-4-hydrogen',
    geminiConfigured: false,
    dbConnected: false,
    storageMode: 'json',
  });
  const [drawer, setDrawer] = useState<DrawerMode>({ type: 'closed' });
  const [analyzing, setAnalyzing] = useState(false);
  const [asking, setAsking] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ msg: string; tone?: 'ok' | 'err' } | null>(null);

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

  const loadFromServer = useCallback(async () => {
    try {
      const res = await api.getWorkspace();
      if (res.workspace?.sources?.length) setWorkspace(res.workspace);
      if (res.meta) setMeta(res.meta);
    } catch {
      // Keep pre-loaded client demo state gracefully if backend unreachable
    }
  }, []);

  useEffect(() => {
    loadFromServer();
  }, [loadFromServer]);

  const persistWorkspace = useCallback(async (next: WorkspaceState) => {
    setWorkspace(next);
    try {
      await api.saveWorkspace(next);
    } catch {
      // Non-fatal in offline demo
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
    const next = { ...workspace, sources: [created, ...workspace.sources] };
    persistWorkspace(next);
    showToast(`Added "${created.name}" (${created.lineCount} lines)`);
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

  const handleDeleteSource = (sourceId: string) => {
    const next = { ...workspace, sources: workspace.sources.filter((s) => s.id !== sourceId) };
    persistWorkspace(next);
    showToast('Source removed from vault');
  };

  const handleSwitchPack = async (packId: 'solo_maya' | 'team_raipur') => {
    try {
      const res = await api.loadPack(packId);
      setWorkspace(res.workspace);
      setMeta(res.meta);
    } catch {
      setWorkspace(packId === 'solo_maya' ? createMayaPack() : createTeamPack());
    }
    showToast(packId === 'solo_maya' ? 'Loaded Solo Founder (Maya)' : 'Loaded Team Crew (Kaveri)');
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const res = await api.analyze(workspace);
      setWorkspace(res.workspace);
      setMeta(res.meta);
      setTab('reflect');
      showToast(res.note || `Analysis refreshed (${res.meta.engine === 'gemini' ? 'Gemini Live' : 'Citation Engine'})`);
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
    showToast('Feedback saved — future Q&A will honor this');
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
    showToast(status === 'disputed' ? 'Marked disputed — hidden from Story' : 'Conclusion reshaped & saved');
  };

  const handleAsk = async (question: string) => {
    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: 'user' as const,
      text: question,
      createdAt: new Date().toISOString(),
    };
    const optimistic: WorkspaceState = { ...workspace, messages: [...workspace.messages, userMsg] };
    setWorkspace(optimistic);
    setTab('ask');
    setAsking(true);
    try {
      const res = await api.ask(question, optimistic);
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
            text: `Couldn't reach the backend (${err.message}). Try again or check /adminpanel.`,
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
    showToast(exists ? 'Commitment updated' : `Added to ${item.quarter}`);
  };

  const handleTogglePlanDone = (id: string) => {
    const nextPlan = workspace.plan.map((p) =>
      p.id === id ? { ...p, status: (p.status === 'done' ? 'planned' : 'done') as PlanItem['status'] } : p
    );
    persistWorkspace({ ...workspace, plan: nextPlan });
  };

  const handleDeletePlanItem = (id: string) => {
    persistWorkspace({ ...workspace, plan: workspace.plan.filter((p) => p.id !== id) });
    showToast('Commitment removed');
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
      showToast(`Published safe story (${res.strippedCount} private items stripped)`);
    } catch (err: any) {
      showToast(err.message || 'Publish failed', 'err');
    } finally {
      setPublishing(false);
    }
  };

  // Sub-routes
  if (route.page === 'admin') {
    return (
      <AdminPanelView
        onBack={() => navigate('/')}
        onConfigUpdated={() => {
          loadFromServer();
        }}
      />
    );
  }

  if (route.page === 'share' && route.slug) {
    return <SharedStoryView slug={route.slug} onBack={() => navigate('/')} />;
  }

  // Drawer title metadata
  const drawerMeta = getDrawerMeta(drawer);

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 no-print bg-paper/85 backdrop-blur-md border-b border-stone-200/70">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button onClick={() => setTab('reflect')} className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-[12px] bg-ink text-paper flex items-center justify-center relative shrink-0 shadow-sm">
              <span className="font-display text-[22px] leading-none">T</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-terra border-2 border-paper" />
            </div>
            <div className="text-left leading-tight">
              <div className="font-display text-[24px] leading-none text-ink tracking-tight">Tracy</div>
              <div className="text-[10.5px] font-medium text-ink-muted hidden sm:block">
                Evidence-backed year reflection
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/adminpanel')}
              title="Open /adminpanel to configure Gemini API key"
              className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                meta.geminiConfigured
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-[#FFFDF9] border-stone-200 text-ink-soft hover:border-terra/40'
              }`}
            >
              <Sparkles className={`h-3 w-3 ${meta.geminiConfigured ? 'text-emerald-600' : 'text-terra'}`} />
              <span className="hidden sm:inline">
                {meta.geminiConfigured ? `Gemini Live` : 'Citation Engine'}
              </span>
              <span className="sm:hidden">{meta.geminiConfigured ? 'Live' : 'Demo'}</span>
            </button>

            <button
              onClick={() => navigate('/adminpanel')}
              aria-label="Admin Panel"
              title="/adminpanel"
              className="h-9 w-9 rounded-full bg-[#FFFDF9] border border-stone-200 hover:border-ink text-ink-soft hover:text-ink flex items-center justify-center transition-colors"
            >
              <Settings2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-5 pb-dock">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {tab === 'vault' && (
              <VaultView
                workspace={workspace}
                analyzing={analyzing}
                onOpenUpload={() => setDrawer({ type: 'upload' })}
                onOpenSource={(source) => setDrawer({ type: 'source', source })}
                onTogglePrivate={handleTogglePrivate}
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
                onUpdatePrivacy={handleUpdatePrivacy}
                onOpenPrivacyAudit={(snapshot) => setDrawer({ type: 'privacy', snapshot })}
                onPublishShare={handlePublishShare}
                onCitationClick={handleCitationClick}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Floating Tabs + Quick Swinging Drawer FAB */}
      <BottomTabs
        active={tab}
        onChange={setTab}
        onQuickAction={() => setDrawer({ type: 'quick_actions' })}
        sourceCount={workspace.sources.length}
        thinCount={workspace.thinFlags.length}
      />

      {/* Signature Swinging Bottom Drawer */}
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

      {/* Toast notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 no-print"
          >
            <div
              className={`px-4 py-2 rounded-full shadow-lg text-[13px] font-semibold inline-flex items-center gap-2 ${
                toast.tone === 'err' ? 'bg-blind text-white' : 'bg-ink text-paper'
              }`}
            >
              {toast.tone === 'err' ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              )}
              {toast.msg}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function getDrawerMeta(drawer: DrawerMode): {
  kicker?: string;
  title?: string;
  subtitle?: string;
  accent?: 'terra' | 'pattern' | 'turn' | 'blind' | 'ink' | 'slate';
} {
  switch (drawer.type) {
    case 'citation':
      return {
        kicker: 'Verified Citation',
        title: drawer.citation.sourceName,
        subtitle: `Anchored to lines ${drawer.citation.lineStart}–${drawer.citation.lineEnd}`,
        accent: 'terra',
      };
    case 'pushback':
      return {
        kicker: 'Push Back & Reshape',
        title: drawer.insight.title,
        subtitle: 'Tell Tracy where context differs — changes ripple across Ask & Story.',
        accent: 'turn',
      };
    case 'upload':
      return {
        kicker: 'Evidence Vault',
        title: 'Add a Source File or Note',
        subtitle: 'Upload .csv, .ics, .md, .txt, .json or paste raw entries.',
        accent: 'terra',
      };
    case 'source':
      return {
        kicker: drawer.source.isPrivate ? 'Private Source (Excluded from Story)' : 'Source Inspector',
        title: drawer.source.name,
        subtitle: `${drawer.source.lineCount} indexed lines · Amber lines are auto-redacted`,
        accent: drawer.source.isPrivate ? 'turn' : 'pattern',
      };
    case 'privacy':
      return {
        kicker: 'Privacy Shield Audit',
        title: `${drawer.snapshot.strippedCount} Private Items Stripped`,
        subtitle: 'Zero private text enters the published share link.',
        accent: 'pattern',
      };
    case 'plan_item':
      return {
        kicker: 'Upcoming Year Plan',
        title: drawer.item ? 'Edit Commitment' : 'New Realistic Commitment',
        accent: 'pattern',
      };
    case 'quick_actions':
      return {
        kicker: 'Tracy Command Drawer',
        title: 'Jump, Upload, or Ask',
        subtitle: 'Swipe down anytime to tuck this drawer back into the dock.',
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
