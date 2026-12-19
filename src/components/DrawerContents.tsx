import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  FileUp,
  Lock,
  MessageSquareQuote,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Undo2,
  XCircle,
  BookOpenCheck,
  CalendarCheck2,
  FolderPlus,
} from 'lucide-react';
import {
  Citation,
  Insight,
  PlanItem,
  PushbackStatus,
  RedactedStorySnapshot,
  SourceDocument,
  TabKey,
} from '../types';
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
      <div className="rounded-2xl bg-terra-soft/70 border border-terra/25 p-4">
        <div className="text-[11px] font-mono font-semibold text-terra-deep uppercase tracking-wider mb-1">
          Cited Excerpt · {citation.date || 'Undated'}
        </div>
        <blockquote className="text-[14px] text-ink font-medium leading-relaxed">
          “{citation.quote}”
        </blockquote>
      </div>

      {source ? (
        <div>
          <div className="flex items-center justify-between text-[12px] text-ink-muted mb-2">
            <span className="font-mono">{source.name}</span>
            <span>
              Lines {citation.lineStart}–{citation.lineEnd} of {source.lineCount}
            </span>
          </div>
          <div className="rounded-2xl bg-ink text-stone-100 p-3 font-mono text-[12px] overflow-x-auto space-y-1">
            {lines.slice(startIdx, endIdx).map((line, i) => {
              const ln = startIdx + i + 1;
              const active = ln >= citation.lineStart && ln <= citation.lineEnd;
              const isPriv = /\[PRIVATE\]|#private/i.test(line);
              return (
                <div
                  key={ln}
                  className={`flex gap-3 px-2 py-1 rounded-lg ${
                    active ? 'bg-terra/30 text-white font-semibold' : 'text-stone-400'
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
        <p className="text-[13px] text-ink-muted">Original file is not currently in the vault.</p>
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
      <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5 text-[13px] text-ink-soft">
        <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-1">
          Original Finding
        </div>
        {insight.originalClaim || insight.claim}
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { key: 'reshaped' as const, label: 'Reshape', icon: Undo2, desc: 'Add nuance' },
          { key: 'disputed' as const, label: 'Dispute', icon: XCircle, desc: 'Remove from Story' },
          { key: 'confirmed' as const, label: 'Confirm', icon: CheckCircle2, desc: 'Keep as true' },
        ].map((opt) => {
          const Icon = opt.icon;
          const active = mode === opt.key;
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => setMode(opt.key)}
              className={`rounded-2xl border p-3 text-left transition-all ${
                active
                  ? 'bg-ink text-paper border-ink'
                  : 'bg-white text-ink-soft border-stone-200 hover:border-ink/40'
              }`}
            >
              <Icon className="h-4 w-4 mb-1.5" />
              <div className="font-semibold text-[13px]">{opt.label}</div>
              <div className={`text-[11px] ${active ? 'text-stone-300' : 'text-ink-muted'}`}>{opt.desc}</div>
            </button>
          );
        })}
      </div>

      <div>
        <label className="block text-[12px] font-semibold text-ink mb-1">
          Push back / give Tracy context it missed
        </label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          placeholder='e.g. "That August dip was a planned family trip — not client burnout."'
          className="w-full rounded-2xl bg-white border border-stone-300 focus:border-terra focus:outline-none focus:ring-2 focus:ring-terra/20 p-3 text-[13.5px]"
        />
      </div>

      {mode === 'reshaped' && (
        <div>
          <label className="block text-[12px] font-semibold text-ink mb-1">
            Reframed conclusion (updates Reflect, Ask & Story)
          </label>
          <textarea
            value={claim}
            onChange={(e) => setClaim(e.target.value)}
            rows={3}
            className="w-full rounded-2xl bg-white border border-stone-300 focus:border-terra focus:outline-none focus:ring-2 focus:ring-terra/20 p-3 text-[13.5px]"
          />
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-stone-100 text-ink-soft text-[13px] font-semibold"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onSave(insight.id, mode, note.trim(), claim.trim());
            onClose();
          }}
          className="px-5 py-2 rounded-xl bg-terra hover:bg-terra-deep text-white text-[13px] font-semibold shadow-sm"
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
        className="rounded-2xl border-2 border-dashed border-stone-300 hover:border-terra bg-stone-50 hover:bg-terra-soft/40 p-5 text-center cursor-pointer transition-all"
      >
        <input
          ref={fileRef}
          type="file"
          accept=".txt,.md,.csv,.ics,.json,.tsv"
          className="hidden"
          onChange={handleFile}
        />
        <FileUp className="h-6 w-6 mx-auto text-terra mb-1.5" />
        <div className="font-semibold text-[14px] text-ink">
          Tap to pick a file (.csv, .ics, .md, .txt, .json)
        </div>
        <div className="text-[12px] text-ink-muted mt-0.5">Or paste journal / retro / CSV lines below</div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[12px] font-semibold mb-1">File label</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="november-journal.md"
            className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-[13px] focus:border-terra focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold mb-1">Date range</label>
          <input
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            placeholder="Nov 2026"
            className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-[13px] focus:border-terra focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-[12px] font-semibold mb-1">
          Raw text / CSV / ICS content{' '}
          <span className="font-normal text-ink-muted">(wrap secrets in [PRIVATE]…[/PRIVATE])</span>
        </label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={6}
          placeholder={`2026-11-12: Closed Q4 sprint cleanly with zero late nights.\n2026-11-18: [PRIVATE] Personal doctor visit [/PRIVATE]`}
          className="w-full rounded-2xl bg-white border border-stone-300 p-3 font-mono text-[12.5px] focus:border-terra focus:outline-none"
          required
        />
      </div>

      <label className="flex items-center gap-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={isPrivate}
          onChange={(e) => setIsPrivate(e.target.checked)}
          className="rounded border-amber-400 text-amber-700 focus:ring-amber-500"
        />
        <span className="text-[12.5px] text-amber-950 font-medium">
          Mark entire file Private (excluded from shareable Year-in-Review Story)
        </span>
      </label>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-stone-100 text-ink-soft text-[13px] font-semibold"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-5 py-2 rounded-xl bg-ink hover:bg-terra text-paper text-[13px] font-semibold transition-colors"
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
      <div className="flex flex-wrap gap-2 text-[11.5px] font-mono">
        <span className="px-2.5 py-1 rounded-full bg-stone-100 text-ink-soft">{source.kind}</span>
        <span className="px-2.5 py-1 rounded-full bg-stone-100 text-ink-soft">{source.lineCount} lines</span>
        <span className="px-2.5 py-1 rounded-full bg-stone-100 text-ink-soft">{source.dateRange}</span>
        {source.isPrivate && (
          <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-bold inline-flex items-center gap-1">
            <Lock className="h-3 w-3" /> Entirely Private
          </span>
        )}
      </div>

      <div className="rounded-2xl bg-ink text-stone-100 p-3 font-mono text-[11.5px] overflow-x-auto space-y-0.5 max-h-[54dvh] overflow-y-auto">
        {lines.map((line, idx) => {
          if (!source.isPrivate && /\[PRIVATE\]/i.test(line)) inPriv = true;
          const marked = source.isPrivate || inPriv || /#private/i.test(line);
          if (!source.isPrivate && /\[\/PRIVATE\]/i.test(line)) inPriv = false;
          return (
            <div
              key={idx}
              className={`flex gap-3 px-2 py-0.5 rounded ${
                marked ? 'bg-amber-500/20 text-amber-100' : 'text-stone-300'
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
    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
      <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
      <div className="text-[13px] text-emerald-950">
        <strong>{snapshot.strippedCount} sensitive items</strong> across{' '}
        <strong>{snapshot.stats.sourcesExcluded} locked files</strong> and tagged lines are physically omitted from the published Story JSON.
      </div>
    </div>

    {snapshot.strippedItems.length === 0 ? (
      <p className="text-[13px] text-ink-muted text-center py-6">
        No private items matched your active rules.
      </p>
    ) : (
      <div className="space-y-2.5">
        {snapshot.strippedItems.map((item) => (
          <div key={item.id} className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono mb-1.5">
              <span className="text-amber-950 font-semibold">
                {item.sourceName}:{item.lineStart}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-950 font-bold">
                {item.reason}
              </span>
            </div>
            <div className="text-[12px] font-mono text-ink-soft break-words bg-white/80 rounded-lg px-2.5 py-2 border border-amber-200/70">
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
          <label className="block text-[12px] font-semibold mb-1">Quarter</label>
          <select
            value={quarter}
            onChange={(e) => setQuarter(e.target.value as any)}
            className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-[13px]"
          >
            {(['Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => (
              <option key={q} value={q}>
                {q}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[12px] font-semibold mb-1">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as any)}
            className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-[13px]"
          >
            <option value="keep">Keep doing</option>
            <option value="stop">Stop doing</option>
            <option value="guardrail">Guardrail</option>
            <option value="experiment">Experiment</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-[12px] font-semibold mb-1">Commitment title</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="No meetings before 11:00 AM on Tue/Thu"
          className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-[13.5px] focus:border-terra focus:outline-none"
          required
        />
      </div>

      <div>
        <label className="block text-[12px] font-semibold mb-1">Evidence rationale</label>
        <textarea
          value={rationale}
          onChange={(e) => setRationale(e.target.value)}
          rows={2}
          placeholder="Why this matters based on your 2026 logs..."
          className="w-full rounded-xl bg-white border border-stone-300 p-3 text-[13px] focus:border-terra focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-[12px] font-semibold mb-1">Measurable target</label>
        <input
          value={metric}
          onChange={(e) => setMetric(e.target.value)}
          placeholder="≥ 80% of weeks honored"
          className="w-full rounded-xl bg-white border border-stone-300 px-3 py-2 text-[13px] focus:border-terra focus:outline-none"
        />
      </div>

      <div>
        <div className="flex justify-between text-[12px] font-semibold mb-1">
          <span>Realistic feasibility</span>
          <span className="font-mono text-pattern">{feasibility}%</span>
        </div>
        <input
          type="range"
          min={20}
          max={100}
          value={feasibility}
          onChange={(e) => setFeasibility(Number(e.target.value))}
          className="w-full accent-[#0F766E]"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-stone-100 text-[13px] font-semibold">
          Cancel
        </button>
        <button type="submit" className="px-5 py-2 rounded-xl bg-ink hover:bg-terra text-paper text-[13px] font-semibold">
          {item ? 'Update Commitment' : 'Add Commitment'}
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
  <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2.5">
      <QuickCard
        icon={FolderPlus}
        title="Upload / Paste File"
        desc="CSV, ICS, MD, TXT"
        accent="bg-terra-soft text-terra-deep"
        onClick={onUpload}
      />
      <QuickCard
        icon={RefreshCw}
        title="Re-Run Analysis"
        desc="Refresh citations"
        accent="bg-pattern-soft text-pattern"
        onClick={() => {
          onAnalyze();
          onClose();
        }}
      />
      <QuickCard
        icon={CalendarCheck2}
        title="Add 2027 Goal"
        desc="Link to evidence"
        accent="bg-turn-soft text-turn"
        onClick={onAddGoal}
      />
      <QuickCard
        icon={BookOpenCheck}
        title="Open Safe Story"
        desc="Private stripped"
        accent="bg-emerald-50 text-emerald-700"
        onClick={() => {
          onJump('story');
          onClose();
        }}
      />
    </div>

    <div className="pt-2">
      <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mb-2 flex items-center gap-1.5">
        <MessageSquareQuote className="h-3.5 w-3.5 text-terra" /> Quick Honest Questions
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
            className="w-full text-left px-3.5 py-2.5 rounded-xl bg-stone-50 hover:bg-terra-soft border border-stone-200 hover:border-terra/30 text-[13px] font-medium text-ink transition-colors flex items-center justify-between"
          >
            <span>{q}</span>
            <Sparkles className="h-3.5 w-3.5 text-terra shrink-0" />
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
    className="rounded-2xl bg-white border border-stone-200 hover:border-terra/50 p-3.5 text-left transition-all shadow-sm hover:-translate-y-0.5"
  >
    <div className={`h-9 w-9 rounded-xl flex items-center justify-center mb-2 ${accent}`}>
      <Icon className="h-4.5 w-4.5" />
    </div>
    <div className="font-semibold text-[13.5px] text-ink">{title}</div>
    <div className="text-[11.5px] text-ink-muted">{desc}</div>
  </button>
);
