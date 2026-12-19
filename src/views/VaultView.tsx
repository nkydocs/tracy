import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Calendar,
  BookOpen,
  Globe,
  Lock,
  Unlock,
  Plus,
  RefreshCw,
  Share2,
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
  defaultFilter?: 'all' | 'public' | 'private';
  onOpenUpload: () => void;
  onOpenSource: (source: SourceDocument) => void;
  onTogglePrivate: (sourceId: string) => void;
  onToggleFileShare: (source: SourceDocument) => void;
  onDeleteSource: (sourceId: string) => void;
  onAnalyze: () => void;
  onSwitchPack: (packId: 'solo_maya' | 'team_raipur') => void;
}

const KIND_META: Record<
  SourceDocument['kind'],
  { label: string; icon: React.ComponentType<{ className?: string }>; tone: string }
> = {
  journal: { label: 'Journal', icon: BookOpen, tone: 'bg-gold/15 text-gold border-gold/30' },
  calendar: { label: 'Calendar (.ics)', icon: Calendar, tone: 'bg-good/15 text-good border-good/30' },
  csv: { label: 'CSV Data', icon: FileSpreadsheet, tone: 'bg-info/15 text-info border-info/30' },
  project_log: { label: 'Project Log', icon: FileSpreadsheet, tone: 'bg-berry/15 text-rose border-berry/30' },
  retro: { label: 'Retrospective', icon: FileText, tone: 'bg-bad/15 text-bad border-bad/30' },
  note: { label: 'Notes', icon: FileText, tone: 'bg-panel-2 text-muted border-line-2' },
};

export const VaultView: React.FC<VaultViewProps> = ({
  workspace,
  analyzing,
  defaultFilter = 'all',
  onOpenUpload,
  onOpenSource,
  onTogglePrivate,
  onToggleFileShare,
  onDeleteSource,
  onAnalyze,
  onSwitchPack,
}) => {
  const [filter, setFilter] = useState<'all' | 'public' | 'private'>(defaultFilter);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  React.useEffect(() => {
    setFilter(defaultFilter);
  }, [defaultFilter]);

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
      <div className="hero-surface rounded-[26px] border border-line-2 shadow-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-gold mb-2">
              <Sparkles className="h-3.5 w-3.5" /> Evidence Vault · {workspace.year}
            </span>
            <h2 className="font-display text-[22px] sm:text-[28px] leading-[1.12] uppercase text-foreground">
              Every Claim Tied To Real Files
            </h2>
            <p className="text-[13.5px] text-muted mt-2 max-w-xl">
              Upload journals, <code className="px-1.5 py-0.5 rounded bg-panel-2 border border-line font-mono text-[12px] text-gold">.ics</code> calendars, expense CSVs, project logs, or retros. Wrap sensitive text in{' '}
              <code className="px-1.5 py-0.5 rounded bg-panel-2 border border-line font-mono text-[12px] text-gold">
                [PRIVATE]
              </code>{' '}
              or lock a whole file.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={onOpenUpload}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-panel-2 hover:bg-line border border-line-2 text-foreground font-bold text-[13px] inline-flex items-center gap-2 transition-colors"
            >
              <Plus className="h-4 w-4 text-gold" /> Add File
            </button>
            <button
              onClick={onAnalyze}
              disabled={analyzing || workspace.sources.length === 0}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-gold hover:bg-gold-2 text-[#0B070D] disabled:opacity-50 font-extrabold text-[13px] inline-flex items-center gap-2 transition-colors shadow-sm"
            >
              <RefreshCw className={`h-4 w-4 ${analyzing ? 'animate-spin' : ''}`} />
              {analyzing ? 'Analyzing…' : 'Run Analysis'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5 pt-4 border-t border-line">
          <StatPill label="Files loaded" value={`${workspace.sources.length}`} />
          <StatPill label="Indexed lines" value={`${totalLines}`} />
          <StatPill label="Private guarded" value={`${totalPrivateLines}`} tone="gold" />
          <StatPill label="Locked files" value={`${lockedDocs}`} tone={lockedDocs > 0 ? 'gold' : 'ink'} />
        </div>
      </div>

      {/* Collecto one-tap pill bar for Demo Pack & filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="label-caps mr-1">Pack:</span>
          <button
            onClick={() => onSwitchPack('solo_maya')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 border transition-all ${
              workspace.packId === 'solo_maya'
                ? 'bg-leaf text-snow border-emerald-500'
                : 'bg-panel text-muted border-line hover:border-line-2'
            }`}
          >
            <User className="h-3.5 w-3.5" /> Solo (Maya)
          </button>
          <button
            onClick={() => onSwitchPack('team_raipur')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 border transition-all ${
              workspace.packId === 'team_raipur'
                ? 'bg-leaf text-snow border-emerald-500'
                : 'bg-panel text-muted border-line hover:border-line-2'
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Team (Kaveri)
          </button>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-full bg-panel border border-line self-start sm:self-auto">
          {(['all', 'public', 'private'] as const).map((key) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`min-h-[34px] px-3 py-1 rounded-full text-[12px] font-bold capitalize transition-colors ${
                filter === key ? 'bg-gold text-[#0B070D]' : 'text-muted hover:text-foreground'
              }`}
            >
              {key === 'private' ? 'Private' : key}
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
              className={`group rounded-[22px] border p-4 sm:p-5 transition-all shadow-card bg-panel ${
                doc.isPrivate
                  ? 'border-gold/50 redacted-stripe'
                  : 'border-line hover:border-gold/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`h-11 w-11 rounded-2xl border flex items-center justify-center shrink-0 ${meta.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-[15px] text-foreground truncate max-w-[200px] sm:max-w-none">
                        {doc.name}
                      </h3>
                      {doc.isPrivate && (
                        <span className="px-2 py-0.5 rounded-full bg-gold/20 text-gold border border-gold/40 text-[10px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1">
                          <Lock className="h-2.5 w-2.5" /> Private
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] text-muted font-mono mt-0.5">
                      {meta.label} · {doc.lineCount} lines · {doc.dateRange}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onDeleteSource(doc.id)}
                  title="Remove source"
                  className="h-9 w-9 rounded-xl text-dim hover:text-bad hover:bg-bad/15 flex items-center justify-center transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <p className="text-[13px] text-muted mt-3 leading-relaxed">
                {doc.summary || doc.content.split('\n')[0]?.slice(0, 110)}
              </p>

              {doc.privateLineCount > 0 && !doc.isPrivate && (
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gold/10 border border-gold/30 text-[11px] font-semibold text-gold">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {doc.privateLineCount} private line{doc.privateLineCount === 1 ? '' : 's'} auto-stripped in Story
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-line flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => onOpenSource(doc)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-panel-2 hover:bg-line border border-line text-foreground text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5 text-gold" /> Inspect
                  </button>
                  <button
                    onClick={() => onToggleFileShare(doc)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors border ${
                      doc.publicShare?.enabled
                        ? 'bg-leaf text-snow border-emerald-500'
                        : 'bg-panel-2 border-line text-muted hover:text-gold hover:border-gold/50'
                    }`}
                  >
                    {doc.publicShare?.enabled ? <Globe className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                    {doc.publicShare?.enabled ? 'Public ON' : 'Share'}
                  </button>
                </div>
                <button
                  onClick={() => onTogglePrivate(doc.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 transition-colors border ${
                    doc.isPrivate
                      ? 'bg-gold/20 border-gold/50 text-gold hover:bg-gold/30'
                      : 'bg-panel-2 border-line text-muted hover:text-foreground'
                  }`}
                >
                  {doc.isPrivate ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  {doc.isPrivate ? 'Make Public' : 'Lock Private'}
                </button>
              </div>

              {doc.publicShare?.enabled && doc.publicShare.url && (
                <div className="mt-2.5 rounded-xl bg-ink-2 border border-good/35 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-good truncate">
                    {doc.publicShare.url}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(doc.publicShare!.url);
                        setCopiedId(doc.id);
                        setTimeout(() => setCopiedId((x) => (x === doc.id ? null : x)), 1500);
                      }}
                      className="px-2 py-1 rounded-lg bg-panel-2 border border-line text-[10.5px] font-bold text-foreground inline-flex items-center gap-1"
                    >
                      {copiedId === doc.id ? <Check className="h-3 w-3 text-good" /> : <Copy className="h-3 w-3" />}
                      {copiedId === doc.id ? 'Copied' : 'Copy'}
                    </button>
                    <a
                      href={doc.publicShare.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2 py-1 rounded-lg bg-gold text-[#0B070D] text-[10.5px] font-extrabold inline-flex items-center gap-1"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}
            </article>
          );
        })}

        <button
          onClick={onOpenUpload}
          className="min-h-[176px] rounded-[22px] border-2 border-dashed border-line-2 hover:border-gold bg-panel/60 hover:bg-gold/10 p-6 flex flex-col items-center justify-center text-center transition-all group"
        >
          <div className="h-12 w-12 rounded-2xl bg-panel-2 border border-line-2 group-hover:border-gold/50 flex items-center justify-center mb-2.5">
            <Plus className="h-5 w-5 text-gold" />
          </div>
          <span className="font-bold text-[14px] text-foreground">Drop or paste another source</span>
          <span className="text-[12px] text-muted mt-1">.csv · .ics · .md · .txt · .json</span>
        </button>
      </div>
    </div>
  );
};

const StatPill: React.FC<{ label: string; value: string; tone?: 'ink' | 'gold' }> = ({
  label,
  value,
  tone = 'ink',
}) => (
  <div
    className={`rounded-2xl px-3.5 py-3 border ${
      tone === 'gold' ? 'bg-gold/10 border-gold/35' : 'bg-ink-2/70 border-line'
    }`}
  >
    <div className={`font-display text-[20px] leading-tight ${tone === 'gold' ? 'text-gold' : 'text-foreground'}`}>
      {value}
    </div>
    <div className="label-caps mt-1 !text-[9.5px]">{label}</div>
  </div>
);
