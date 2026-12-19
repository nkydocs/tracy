import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileUp,
  FolderArchive,
  Languages,
  Lock,
  LogOut,
  MessageSquareQuote,
  Mic,
  Moon,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
  Undo2,
  XCircle,
  BookOpenCheck,
  CalendarCheck2,
  FolderPlus,
} from 'lucide-react';
import {
  Citation,
  Insight,
  LangCode,
  PlanItem,
  PushbackStatus,
  RedactedStorySnapshot,
  SourceDocument,
  TabKey,
} from '../types';
import { LANG_META } from '../lib/i18n';
import { ThemeMode } from '../lib/theme';
import { detectSourceKind } from '../lib/api';

/* ---------- 1. Citation Evidence Drawer ---------- */
export const CitationDrawerBody: React.FC<{
  citation: Citation;
  source?: SourceDocument;
}> = ({ citation, source }) => {
  const lines = source ? source.content.split('\n') : [];
  const startIdx = Math.max(0, citation.lineStart - 3);
  const endIdx = source ? Math.min(lines.length, citation.lineEnd + 2) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gold/10 border border-gold/30 p-4">
        <div className="text-[10.5px] font-mono font-bold text-gold uppercase tracking-[0.12em] mb-1">
          Verified Evidence · {citation.date || 'Undated'}
        </div>
        <blockquote className="text-[14px] text-foreground font-medium leading-relaxed">
          “{citation.quote}”
        </blockquote>
      </div>

      {source ? (
        <div>
          <div className="flex items-center justify-between text-[12px] text-muted mb-2 font-mono">
            <span>{source.name}</span>
            <span>
              Lines {citation.lineStart}–{citation.lineEnd} / {source.lineCount}
            </span>
          </div>
          <div className="rounded-2xl bg-[#0B070D] border border-line-2 text-stone-200 p-3 font-mono text-[12px] overflow-x-auto space-y-1">
            {lines.slice(startIdx, endIdx).map((line, i) => {
              const ln = startIdx + i + 1;
              const active = ln >= citation.lineStart && ln <= citation.lineEnd;
              const isPriv = /\[PRIVATE\]|#private/i.test(line);
              return (
                <div
                  key={ln}
                  className={`flex gap-3 px-2 py-1 rounded-lg ${
                    active ? 'bg-gold/25 text-white font-semibold' : 'text-stone-400'
                  }`}
                >
                  <span className="w-6 text-right opacity-60 shrink-0 select-none">{ln}</span>
                  <span className="whitespace-pre-wrap break-words flex-1">
                    {line || ' '}
                    {isPriv && (
                      <span className="ml-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/30 text-amber-200 text-[10px]">
                        <Lock className="h-2.5 w-2.5" /> PRIVATE
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="text-[13px] text-muted">Original file is not currently in the vault.</p>
      )}
    </div>
  );
};

/* ---------- 2. Pushback & Reshape Drawer ---------- */
export const PushbackDrawerBody: React.FC<{
  insight: Insight;
  onSave: (id: string, status: PushbackStatus, userNote: string, reshapedClaim: string) => void;
  onClose: () => void;
}> = ({ insight, onSave, onClose }) => {
  const [mode, setMode] = useState<PushbackStatus>(
    insight.pushbackStatus === 'none' ? 'reshaped' : insight.pushbackStatus
  );
  const [note, setNote] = useState(insight.userNote || '');
  const [claim, setClaim] = useState(insight.claim);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-panel-2 border border-line p-3.5 text-[13px] text-muted">
        <div className="label-caps mb-1">Original Finding</div>
        {insight.originalClaim || insight.claim}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { key: 'reshaped' as const, label: 'Reshape', icon: Undo2, desc: 'Add nuance' },
          { key: 'disputed' as const, label: 'Dispute', icon: XCircle, desc: 'Hide in Story' },
          { key: 'confirmed' as const, label: 'Confirm', icon: CheckCircle2, desc: 'Verified' },
        ].map((opt) => {
          const Icon = opt.icon;
          const active = mode === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setMode(opt.key)}
              className={`min-h-[76px] rounded-2xl border p-3 text-left transition-all ${
                active
                  ? 'bg-leaf text-snow border-emerald-500'
                  : 'bg-panel-2 text-muted border-line hover:border-line-2'
              }`}
            >
              <Icon className="h-4 w-4 mb-1.5" />
              <div className="font-bold text-[13px]">{opt.label}</div>
              <div className={`text-[11px] ${active ? 'text-emerald-100' : 'text-dim'}`}>{opt.desc}</div>
            </button>
          );
        })}
      </div>

      <div>
        <label className="label-caps block mb-1.5">Your Pushback / Context</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder='e.g. "That August dip was a planned family trip — not client burnout."'
          className="w-full rounded-2xl bg-ink-2 border border-line-2 text-foreground focus:border-gold focus:outline-none p-3 text-[13.5px]"
        />
      </div>

      {mode === 'reshaped' && (
        <div>
          <label className="label-caps block mb-1.5">Reframed Conclusion</label>
          <textarea
            value={claim}
            onChange={(e) => setClaim(e.target.value)}
            rows={3}
            className="w-full rounded-2xl bg-ink-2 border border-line-2 text-foreground focus:border-gold focus:outline-none p-3 text-[13.5px]"
          />
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-panel-2 text-muted border border-line text-[13px] font-semibold"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onSave(insight.id, mode, note.trim(), claim.trim());
            onClose();
          }}
          className="min-h-[44px] px-5 py-2 rounded-xl bg-gold hover:bg-gold-2 text-[#0B070D] text-[13px] font-extrabold shadow-sm"
        >
          Save Reshape
        </button>
      </div>
    </div>
  );
};

/* ---------- 3. Upload / Paste Source Drawer ---------- */
export const UploadDrawerBody: React.FC<{
  onAdd: (doc: Omit<SourceDocument, 'id' | 'uploadedAt'>) => void;
  onClose: () => void;
}> = ({ onAdd, onClose }) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [dateRange, setDateRange] = useState('2026');
  const [isPrivate, setIsPrivate] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setName(file.name);
    setContent(text.slice(0, 80000));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    const finalName = name.trim() || `note-${new Date().toISOString().slice(0, 10)}.md`;
    const lines = content.split('\n');
    let priv = 0;
    let inBlock = false;
    for (const l of lines) {
      if (/\[PRIVATE\]/i.test(l)) inBlock = true;
      if (inBlock || /#private/i.test(l)) priv++;
      if (/\[\/PRIVATE\]/i.test(l)) inBlock = false;
    }
    onAdd({
      name: finalName,
      kind: detectSourceKind(finalName, content),
      content: content.trim(),
      lineCount: lines.length,
      dateRange: dateRange.trim() || '2026',
      isPrivate,
      privateLineCount: isPrivate ? lines.length : priv,
      tags: isPrivate ? ['private'] : ['uploaded'],
      summary: lines.find((l) => l.trim())?.slice(0, 110) || 'Uploaded source file.',
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div
        onClick={() => fileRef.current?.click()}
        className="rounded-2xl border-2 border-dashed border-line-2 hover:border-gold bg-panel-2 p-5 text-center cursor-pointer transition-all"
      >
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.md,.csv,.ics,.json,.tsv"
          className="hidden"
          onChange={handleFile}
        />
        <FileUp className="h-6 w-6 mx-auto text-gold mb-1.5" />
        <div className="font-bold text-[14px] text-foreground">
          Tap to pick a file (.csv, .ics, .md, .txt, .json)
        </div>
        <div className="text-[12px] text-muted mt-0.5">Or paste raw journal / retro / CSV lines below</div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="label-caps block mb-1.5">File Label</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="november-journal.md"
            className="w-full min-h-[44px] rounded-xl bg-ink-2 border border-line-2 px-3 py-2 text-[13px] text-foreground focus:border-gold focus:outline-none"
          />
        </div>
        <div>
          <label className="label-caps block mb-1.5">Date Range</label>
          <input
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            placeholder="Nov 2026"
            className="w-full min-h-[44px] rounded-xl bg-ink-2 border border-line-2 px-3 py-2 text-[13px] text-foreground focus:border-gold focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="label-caps block mb-1.5">Raw Content (tag secrets with [PRIVATE]…[/PRIVATE])</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={6}
          placeholder={`2026-11-12: Closed Q4 sprint cleanly with zero late nights.\n2026-11-18: [PRIVATE] Personal doctor visit [/PRIVATE]`}
          className="w-full rounded-2xl bg-ink-2 border border-line-2 p-3 font-mono text-[12.5px] text-foreground focus:border-gold focus:outline-none"
          required
        />
      </div>

      <label className="flex items-center gap-3 rounded-xl bg-gold/10 border border-gold/30 px-3.5 py-3 cursor-pointer">
        <input
          type="checkbox"
          checked={isPrivate}
          onChange={(e) => setIsPrivate(e.target.checked)}
          className="h-4 w-4 accent-[#FFB020]"
        />
        <span className="text-[12.5px] text-foreground font-semibold">
          Lock entire file Private (excluded from shareable Story)
        </span>
      </label>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-panel-2 border border-line text-muted text-[13px] font-semibold"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="min-h-[44px] px-5 py-2 rounded-xl bg-gold hover:bg-gold-2 text-[#0B070D] text-[13px] font-extrabold transition-colors"
        >
          Add to Vault
        </button>
      </div>
    </form>
  );
};

/* ---------- 4. Source Line Inspector ---------- */
export const SourceDrawerBody: React.FC<{ source: SourceDocument }> = ({ source }) => {
  const lines = source.content.split('\n');
  let inPriv = source.isPrivate;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 text-[11px] font-mono">
        <span className="px-2.5 py-1 rounded-full bg-panel-2 border border-line text-muted">{source.kind}</span>
        <span className="px-2.5 py-1 rounded-full bg-panel-2 border border-line text-muted">{source.lineCount} lines</span>
        <span className="px-2.5 py-1 rounded-full bg-panel-2 border border-line text-muted">{source.dateRange}</span>
        {source.isPrivate && (
          <span className="px-2.5 py-1 rounded-full bg-gold/20 border border-gold/40 text-gold font-bold inline-flex items-center gap-1">
            <Lock className="h-3 w-3" /> Private Locked
          </span>
        )}
      </div>

      <div className="rounded-2xl bg-[#0B070D] border border-line-2 text-stone-200 p-3 font-mono text-[11.5px] overflow-x-auto space-y-0.5 max-h-[54dvh] overflow-y-auto">
        {lines.map((line, idx) => {
          if (!source.isPrivate && /\[PRIVATE\]/i.test(line)) inPriv = true;
          const marked = source.isPrivate || inPriv || /#private/i.test(line);
          if (!source.isPrivate && /\[\/PRIVATE\]/i.test(line)) inPriv = false;
          return (
            <div
              key={idx}
              className={`flex gap-3 px-2 py-0.5 rounded ${
                marked ? 'bg-amber-500/20 text-amber-200' : 'text-stone-300'
              }`}
            >
              <span className="w-6 text-right opacity-50 select-none shrink-0">{idx + 1}</span>
              <span className="whitespace-pre-wrap break-words flex-1">{line || ' '}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- 5. Privacy Audit Drawer ---------- */
export const PrivacyAuditDrawerBody: React.FC<{ snapshot: RedactedStorySnapshot }> = ({ snapshot }) => (
  <div className="space-y-4">
    <div className="rounded-2xl bg-good/15 border border-good/35 p-4 flex items-start gap-3">
      <ShieldCheck className="h-5 w-5 text-good shrink-0 mt-0.5" />
      <div className="text-[13px] text-foreground">
        <strong>{snapshot.strippedCount} sensitive items</strong> across{' '}
        <strong>{snapshot.stats.sourcesExcluded} locked files</strong> and tagged lines are physically omitted from the published Story JSON.
      </div>
    </div>

    {snapshot.strippedItems.length === 0 ? (
      <p className="text-[13px] text-muted text-center py-6">No private items matched your active rules.</p>
    ) : (
      <div className="space-y-2.5">
        {snapshot.strippedItems.map((item) => (
          <div key={item.id} className="rounded-2xl border border-gold/30 bg-panel-2 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono mb-1.5">
              <span className="text-foreground font-semibold">
                {item.sourceName}:{item.lineStart}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-gold/20 text-gold font-bold">{item.reason}</span>
            </div>
            <div className="text-[12px] font-mono text-muted break-words bg-ink-2 rounded-lg px-2.5 py-2 border border-line">
              {item.previewMasked}
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

/* ---------- 6. Plan Item Builder Drawer ---------- */
export const PlanItemDrawerBody: React.FC<{
  item?: PlanItem;
  defaultQuarter?: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  onSave: (item: PlanItem) => void;
  onClose: () => void;
}> = ({ item, defaultQuarter = 'Q1', onSave, onClose }) => {
  const [quarter, setQuarter] = useState<'Q1' | 'Q2' | 'Q3' | 'Q4'>(item?.quarter || defaultQuarter);
  const [type, setType] = useState<PlanItem['type']>(item?.type || 'guardrail');
  const [title, setTitle] = useState(item?.title || '');
  const [rationale, setRationale] = useState(item?.rationale || '');
  const [metric, setMetric] = useState(item?.metric || '');
  const [feasibility, setFeasibility] = useState(item?.feasibility ?? 82);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: item?.id || `plan-${Date.now()}`,
      quarter,
      type,
      title: title.trim(),
      rationale: rationale.trim() || 'Grounded in 2026 reflection findings.',
      metric: metric.trim() || 'Track monthly',
      feasibility,
      status: item?.status || 'planned',
      linkedInsightIds: item?.linkedInsightIds || [],
      citationIds: item?.citationIds || [],
    });
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label-caps block mb-1.5">Quarter</label>
          <select
            value={quarter}
            onChange={(e) => setQuarter(e.target.value as any)}
            className="w-full min-h-[44px] rounded-xl bg-ink-2 border border-line-2 px-3 py-2 text-[13px] text-foreground"
          >
            {(['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label-caps block mb-1.5">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as any)}
            className="w-full min-h-[44px] rounded-xl bg-ink-2 border border-line-2 px-3 py-2 text-[13px] text-foreground"
          >
            <option value="keep">Keep doing</option>
            <option value="stop">Stop doing</option>
            <option value="guardrail">Guardrail</option>
            <option value="experiment">Experiment</option>
          </select>
        </div>
      </div>

      <div>
        <label className="label-caps block mb-1.5">Commitment Title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="No meetings before 11:00 AM on Tue/Thu"
          className="w-full min-h-[44px] rounded-xl bg-ink-2 border border-line-2 px-3 py-2 text-[13.5px] text-foreground focus:border-gold focus:outline-none"
          required
        />
      </div>

      <div>
        <label className="label-caps block mb-1.5">Evidence Rationale</label>
        <textarea
          value={rationale}
          onChange={(e) => setRationale(e.target.value)}
          rows={2}
          placeholder="Why this matters based on your 2026 logs..."
          className="w-full rounded-xl bg-ink-2 border border-line-2 p-3 text-[13px] text-foreground focus:border-gold focus:outline-none"
        />
      </div>

      <div>
        <label className="label-caps block mb-1.5">Measurable Target</label>
        <input
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
          placeholder="≥ 80% of weeks honored"
          className="w-full min-h-[44px] rounded-xl bg-ink-2 border border-line-2 px-3 py-2 text-[13px] text-foreground focus:border-gold focus:outline-none"
        />
      </div>

      <div>
        <div className="flex justify-between mb-1.5">
          <span className="label-caps">Realistic Feasibility</span>
          <span className="font-mono text-[12px] font-bold text-good">{feasibility}%</span>
        </div>
        <input
          type="range"
          min={20}
          max={100}
          value={feasibility}
          onChange={(e) => setFeasibility(Number(e.target.value))}
          className="w-full accent-[#10B981]"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-panel-2 border border-line text-[13px] font-semibold text-muted"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="min-h-[44px] px-5 py-2 rounded-xl bg-gold hover:bg-gold-2 text-[#0B070D] text-[13px] font-extrabold"
        >
          {item ? 'Update Goal' : 'Add Goal'}
        </button>
      </div>
    </form>
  );
};

/* ---------- 7. Quick Actions Command Drawer ---------- */
export const QuickActionsDrawerBody: React.FC<{
  onUpload: () => void;
  onAnalyze: () => void;
  onJump: (tab: TabKey) => void;
  onAskPreset: (q: string) => void;
  onAddGoal: () => void;
  onClose: () => void;
}> = ({ onUpload, onAnalyze, onJump, onAskPreset, onAddGoal, onClose }) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 gap-2.5">
      <QuickCard
        icon={FolderPlus}
        title="Upload File"
        desc="CSV, ICS, MD, TXT"
        accent="bg-gold/15 text-gold border-gold/30"
        onClick={onUpload}
      />
      <QuickCard
        icon={RefreshCw}
        title="Re-Analyze"
        desc="Run GenAI engine"
        accent="bg-good/15 text-good border-good/30"
        onClick={() => {
          onAnalyze();
          onClose();
        }}
      />
      <QuickCard
        icon={CalendarCheck2}
        title="Add 2027 Goal"
        desc="Evidence-linked"
        accent="bg-info/15 text-info border-info/30"
        onClick={onAddGoal}
      />
      <QuickCard
        icon={BookOpenCheck}
        title="Safe Story"
        desc="Private stripped"
        accent="bg-berry/15 text-rose border-berry/30"
        onClick={() => {
          onJump('story');
          onClose();
        }}
      />
    </div>

    <div>
      <div className="label-caps mb-2 flex items-center gap-1.5">
        <MessageSquareQuote className="h-3.5 w-3.5 text-gold" /> Quick Honest Questions
      </div>
      <div className="space-y-1.5">
        {[
          'Which months drained me most, and why?',
          'Where is your evidence weakest right now?',
          'What should I stop doing in 2027?',
        ].map((q) => (
          <button
            key={q}
            onClick={() => {
              onAskPreset(q);
              onClose();
            }}
            className="w-full min-h-[46px] text-left px-3.5 py-2.5 rounded-xl bg-panel-2 hover:bg-gold/15 border border-line hover:border-gold/40 text-[13px] font-semibold text-foreground transition-colors flex items-center justify-between gap-2"
          >
            <span>{q}</span>
            <Sparkles className="h-4 w-4 text-gold shrink-0" />
          </button>
        ))}
      </div>
    </div>
  </div>
);

const QuickCard: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  accent: string;
  onClick: () => void;
}> = ({ icon: Icon, title, desc, accent, onClick }) => (
  <button
    onClick={onClick}
    className="min-h-[96px] rounded-2xl bg-panel-2 border border-line hover:border-gold/50 p-3.5 text-left transition-all"
  >
    <div className={`h-9 w-9 rounded-xl border flex items-center justify-center mb-2 ${accent}`}>
      <Icon className="h-4.5 w-4.5" />
    </div>
    <div className="font-bold text-[13.5px] text-foreground">{title}</div>
    <div className="text-[11.5px] text-muted">{desc}</div>
  </button>
);

/* ---------- 8. Language / Realtime Translation Drawer ---------- */
export const LanguageDrawerBody: React.FC<{
  lang: LangCode;
  onSelect: (lang: LangCode) => void;
  onClose: () => void;
}> = ({ lang, onSelect, onClose }) => {
  const options: Array<{ code: LangCode; title: string; subtitle: string; sample: string }> = [
    {
      code: 'en',
      title: 'English (EN)',
      subtitle: 'Speech locale en-IN · Clear concise reflections',
      sample: '"Which months drained me most, and why?"',
    },
    {
      code: 'hinglish',
      title: 'Hinglish (Hi-En)',
      subtitle: 'Natural Hindi in English script · Voice & chat',
      sample: '"Is mahine kya hua? Expenses file kholo"',
    },
    {
      code: 'hi',
      title: 'हिन्दी (Hindi)',
      subtitle: 'Speech locale hi-IN · सरल देवनागरी हिन्दी',
      sample: '"इस महीने क्या हुआ? खर्च फ़ाइल खोलो"',
    },
  ];

  return (
    <div className="space-y-3">
      {options.map((o) => {
        const active = lang === o.code;
        return (
          <button
            key={o.code}
            type="button"
            onClick={() => {
              onSelect(o.code);
              onClose();
            }}
            className={`w-full rounded-2xl border p-4 text-left transition-all flex items-start justify-between gap-3 ${
              active
                ? 'bg-leaf/25 border-emerald-500 shadow-sm'
                : 'bg-panel-2 border-line hover:border-gold/50'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Languages className={`h-4 w-4 shrink-0 ${active ? 'text-good' : 'text-gold'}`} />
                <span className="font-display text-[15px] text-foreground">{o.title}</span>
              </div>
              <div className="text-[12px] text-muted mt-1">{o.subtitle}</div>
              <div className="text-[11.5px] font-mono text-gold mt-2">{o.sample}</div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                active ? 'bg-good text-[#0B070D]' : 'bg-ink-2 text-dim border border-line'
              }`}
            >
              {active ? 'Active' : 'Use'}
            </span>
          </button>
        );
      })}
      <p className="text-[11.5px] text-dim text-center pt-1">
        Current mic locale: <span className="font-mono text-muted">{LANG_META[lang].speechCode}</span>
      </p>
    </div>
  );
};

/* ---------- 9. More Drawer (Everything not on main bottom bar) ---------- */
export const MoreDrawerBody: React.FC<{
  lang: LangCode;
  theme: ThemeMode;
  thinCount: number;
  sourceCount: number;
  canInstall: boolean;
  onJump: (tab: TabKey) => void;
  onOpenVaultAll: () => void;
  onOpenVoice: () => void;
  onOpenLanguage: () => void;
  onToggleTheme: () => void;
  onOpenAdmin: () => void;
  onOpenDemo: () => void;
  onInstall: () => void;
  onLogout: () => void;
  onClose: () => void;
}> = ({
  lang,
  theme,
  thinCount,
  sourceCount,
  canInstall,
  onJump,
  onOpenVaultAll,
  onOpenVoice,
  onOpenLanguage,
  onToggleTheme,
  onOpenAdmin,
  onOpenDemo,
  onInstall,
  onLogout,
  onClose,
}) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 gap-2.5">
      <QuickCard
        icon={Sparkles}
        title="Reflect"
        desc={thinCount > 0 ? `${thinCount} thin-data flags` : 'Patterns & charts'}
        accent="bg-gold/15 text-gold border-gold/30"
        onClick={() => {
          onJump('reflect');
          onClose();
        }}
      />
      <QuickCard
        icon={FolderArchive}
        title="All Files (Vault)"
        desc={`${sourceCount} indexed sources`}
        accent="bg-info/15 text-info border-info/30"
        onClick={() => {
          onOpenVaultAll();
          onClose();
        }}
      />
      <QuickCard
        icon={CalendarCheck2}
        title="2027 Plan"
        desc="Q1–Q4 roadmap"
        accent="bg-good/15 text-good border-good/30"
        onClick={() => {
          onJump('plan');
          onClose();
        }}
      />
      <QuickCard
        icon={Mic}
        title="Ask by Voice"
        desc="Open Voice Studio"
        accent="bg-berry/15 text-rose border-berry/30"
        onClick={onOpenVoice}
      />
    </div>

    <div className="rounded-2xl bg-panel-2 border border-line divide-y divide-line overflow-hidden">
      <MoreRow
        icon={Languages}
        label="Language / Realtime Translation"
        right={LANG_META[lang].native}
        onClick={onOpenLanguage}
      />
      <MoreRow
        icon={theme === 'night' ? Sun : Moon}
        label={theme === 'night' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
        right={theme === 'night' ? 'Night' : 'Day'}
        onClick={() => {
          onToggleTheme();
          onClose();
        }}
      />
      <MoreRow
        icon={Sparkles}
        label="Watch 2-Min Hinglish Demo"
        right="/demo"
        onClick={() => {
          onOpenDemo();
          onClose();
        }}
      />
      <MoreRow
        icon={Shield}
        label="Admin Portal (/admin)"
        right="Manage"
        onClick={() => {
          onOpenAdmin();
          onClose();
        }}
      />
      {canInstall && (
        <MoreRow
          icon={Download}
          label="Download & Install App"
          right="PWA"
          onClick={() => {
            onClose();
            onInstall();
          }}
        />
      )}
      <MoreRow
        icon={LogOut}
        label="Sign Out"
        danger
        onClick={() => {
          onClose();
          onLogout();
        }}
      />
    </div>
  </div>
);

const MoreRow: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  right?: string;
  danger?: boolean;
  onClick: () => void;
}> = ({ icon: Icon, label, right, danger, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors hover:bg-line/50 ${
      danger ? 'text-bad' : 'text-foreground'
    }`}
  >
    <span className="inline-flex items-center gap-3 text-[13.5px] font-semibold">
      <Icon className={`h-4 w-4 shrink-0 ${danger ? 'text-bad' : 'text-gold'}`} />
      {label}
    </span>
    {right && (
      <span className="px-2 py-0.5 rounded-full bg-ink-2 border border-line text-[10.5px] font-mono text-muted">
        {right}
      </span>
    )}
  </button>
);
