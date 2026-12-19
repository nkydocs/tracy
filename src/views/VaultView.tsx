import React, { useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Calendar,
  BookOpen,
  Lock,
  Unlock,
  Plus,
  RefreshCw,
  Trash2,
  Sparkles,
  Users,
  User,
  Eye,
  ShieldAlert,
} from 'lucide-react';
import { SourceDocument, WorkspaceState } from '../types';

interface VaultViewProps {
  workspace: WorkspaceState;
  analyzing: boolean;
  onOpenUpload: () => void;
  onOpenSource: (source: SourceDocument) => void;
  onTogglePrivate: (sourceId: string) => void;
  onDeleteSource: (sourceId: string) => void;
  onAnalyze: () => void;
  onSwitchPack: (packId: 'solo_maya' | 'team_raipur') => void;
}

const KIND_META: Record<
  SourceDocument['kind'],
  { label: string; icon: React.ComponentType<{ className?: string }>; tone: string }
> = {
  journal: { label: 'Journal', icon: BookOpen, tone: 'bg-terra-soft text-terra-deep' },
  calendar: { label: 'Calendar (.ics)', icon: Calendar, tone: 'bg-pattern-soft text-pattern' },
  csv: { label: 'CSV Data', icon: FileSpreadsheet, tone: 'bg-turn-soft text-turn' },
  project_log: { label: 'Project Log', icon: FileSpreadsheet, tone: 'bg-indigo-50 text-indigo-700' },
  retro: { label: 'Retrospective', icon: FileText, tone: 'bg-blind-soft text-blind' },
  note: { label: 'Notes', icon: FileText, tone: 'bg-stone-100 text-ink-soft' },
};

export const VaultView: React.FC<VaultViewProps> = ({
  workspace,
  analyzing,
  onOpenUpload,
  onOpenSource,
  onTogglePrivate,
  onDeleteSource,
  onAnalyze,
  onSwitchPack,
}) => {
  const [filter, setFilter] = useState<'all' | 'public' | 'private'>('all');

  const filtered = workspace.sources.filter((s) => {
    if (filter === 'private') return s.isPrivate || s.privateLineCount > 0;
    if (filter === 'public') return !s.isPrivate;
    return true;
  });

  const totalLines = workspace.sources.reduce((a, b) => a + b.lineCount, 0);
  const totalPrivateLines = workspace.sources.reduce((a, b) => a + b.privateLineCount, 0);
  const lockedDocs = workspace.sources.filter((s) => s.isPrivate).length;

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <div className="rounded-[26px] bg-[#FFFDF9] border border-stone-200/90 shadow-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.09em] text-terra mb-2">
              <Sparkles className="h-3.5 w-3.5" /> Evidence Vault · {workspace.year}
            </span>
            <h2 className="font-display text-[32px] sm:text-[40px] leading-[1.03] text-ink">
              Every honest claim starts with your raw files.
            </h2>
            <p className="text-[14px] text-ink-soft mt-2 max-w-xl">
              Upload journal notes, `.ics` calendars, expense/activity CSVs, project logs, or retros. Tag sensitive sections with{' '}
              <code className="px-1.5 py-0.5 rounded bg-stone-100 font-mono text-[12px]">[PRIVATE]</code> or lock an entire file.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={onOpenUpload}
              className="px-4 py-2.5 rounded-2xl bg-stone-100 hover:bg-stone-200/80 text-ink font-semibold text-[13px] inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="h-4 w-4" /> Add File
            </button>
            <button
              onClick={onAnalyze}
              disabled={analyzing || workspace.sources.length === 0}
              className="px-5 py-2.5 rounded-2xl bg-ink hover:bg-terra text-paper disabled:opacity-50 font-semibold text-[13px] inline-flex items-center gap-2 transition-colors shadow-sm"
            >
              <RefreshCw className={`h-4 w-4 ${analyzing ? 'animate-spin' : ''}`} />
              {analyzing ? 'Analyzing…' : 'Run Analysis'}
            </button>
          </div>
        </div>

        {/* Summary stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-stone-200/70">
          <StatPill label="Files loaded" value={`${workspace.sources.length}`} />
          <StatPill label="Indexed lines" value={`${totalLines}`} />
          <StatPill label="Private lines guarded" value={`${totalPrivateLines}`} tone="amber" />
          <StatPill label="Locked files" value={`${lockedDocs}`} tone={lockedDocs > 0 ? 'amber' : 'ink'} />
        </div>
      </div>

      {/* Demo pack switcher & filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted mr-1">Demo pack:</span>
          <button
            onClick={() => onSwitchPack('solo_maya')}
            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all border ${
              workspace.packId === 'solo_maya'
                ? 'bg-ink text-paper border-ink'
                : 'bg-[#FFFDF9] text-ink-soft border-stone-200 hover:border-stone-300'
            }`}
          >
            <User className="h-3.5 w-3.5" /> Solo Founder (Maya)
          </button>
          <button
            onClick={() => onSwitchPack('team_raipur')}
            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 transition-all border ${
              workspace.packId === 'team_raipur'
                ? 'bg-ink text-paper border-ink'
                : 'bg-[#FFFDF9] text-ink-soft border-stone-200 hover:border-stone-300'
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Product Team (Kaveri)
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full bg-stone-100 border border-stone-200/80 self-start sm:self-auto">
          {(['all', 'public', 'private'] as const).map((key) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-3 py-1 rounded-full text-[12px] font-semibold capitalize transition-colors ${
                filter === key ? 'bg-white text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {key === 'private' ? 'Has Private' : key}
            </button>
          ))}
        </div>
      </div>

      {/* Sources grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filtered.map((doc) => {
          const meta = KIND_META[doc.kind] || KIND_META.note;
          const Icon = meta.icon;
          return (
            <article
              key={doc.id}
              className={`group rounded-[22px] border p-4 sm:p-5 transition-all shadow-card ${
                doc.isPrivate
                  ? 'bg-[#FFFDF9] border-amber-300/80 redacted-stripe'
                  : 'bg-[#FFFDF9] border-stone-200/90 hover:border-terra/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 ${meta.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-[15px] text-ink truncate max-w-[210px] sm:max-w-none">
                        {doc.name}
                      </h3>
                      {doc.isPrivate && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300/70 text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                          <Lock className="h-2.5 w-2.5" /> Private
                        </span>
                      )}
                    </div>
                    <p className="text-[12px] text-ink-muted font-mono mt-0.5">
                      {meta.label} · {doc.lineCount} lines · {doc.dateRange}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteSource(doc.id)}
                  title="Remove source"
                  className="p-1.5 rounded-xl text-ink-muted hover:text-blind hover:bg-blind-soft transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <p className="text-[13px] text-ink-soft mt-3 leading-relaxed">
                {doc.summary || doc.content.split('\n')[0]?.slice(0, 110)}
              </p>

              {doc.privateLineCount > 0 && !doc.isPrivate && (
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-900">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-700" />
                  {doc.privateLineCount} private line{doc.privateLineCount === 1 ? '' : 's'} will be stripped from public Story
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-stone-200/70 flex items-center justify-between gap-2">
                <button
                  onClick={() => onOpenSource(doc)}
                  className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-terra-soft text-ink-soft hover:text-terra-deep text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Eye className="h-3.5 w-3.5" /> Inspect Lines
                </button>
                <button
                  onClick={() => onTogglePrivate(doc.id)}
                  className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors border ${
                    doc.isPrivate
                      ? 'bg-amber-100/90 border-amber-300 text-amber-900 hover:bg-amber-200/70'
                      : 'bg-white border-stone-200 text-ink-soft hover:border-ink'
                  }`}
                >
                  {doc.isPrivate ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  {doc.isPrivate ? 'Make Shareable' : 'Lock Private'}
                </button>
              </div>
            </article>
          );
        })}

        {/* Add source dropzone card */}
        <button
          onClick={onOpenUpload}
          className="min-h-[168px] rounded-[22px] border-2 border-dashed border-stone-300 hover:border-terra bg-stone-50/70 hover:bg-terra-soft/40 p-6 flex flex-col items-center justify-center text-center transition-all group"
        >
          <div className="h-11 w-11 rounded-2xl bg-white border border-stone-200 group-hover:border-terra/40 flex items-center justify-center mb-2.5 shadow-sm">
            <Plus className="h-5 w-5 text-ink-soft group-hover:text-terra" />
          </div>
          <span className="font-semibold text-[14px] text-ink">Drop or paste another source</span>
          <span className="text-[12px] text-ink-muted mt-1">.csv · .ics · .md · .txt · .json</span>
        </button>
      </div>
    </div>
  );
};

const StatPill: React.FC<{ label: string; value: string; tone?: 'ink' | 'amber' }> = ({
  label,
  value,
  tone = 'ink',
}) => (
  <div
    className={`rounded-2xl px-3.5 py-2.5 border ${
      tone === 'amber'
        ? 'bg-amber-50/80 border-amber-200/80'
        : 'bg-stone-50/90 border-stone-200/70'
    }`}
  >
    <div className={`text-[20px] font-bold leading-tight ${tone === 'amber' ? 'text-amber-900' : 'text-ink'}`}>
      {value}
    </div>
    <div className="text-[11px] font-medium text-ink-muted mt-0.5">{label}</div>
  </div>
);
