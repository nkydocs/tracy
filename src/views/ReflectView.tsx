import React, { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  MessageSquarePlus,
  Repeat,
  ShieldQuestion,
  Sparkles,
  TrendingUp,
  Undo2,
  EyeOff,
} from 'lucide-react';
import { Citation, Insight, InsightCategory, WorkspaceState } from '../types';
import { CitationChip } from '../components/CitationChip';

interface ReflectViewProps {
  workspace: WorkspaceState;
  onCitationClick: (citation: Citation) => void;
  onPushbackClick: (insight: Insight) => void;
  onQuickConfirm: (insightId: string) => void;
  onAskAbout: (prompt: string) => void;
  onGoVault: () => void;
}

const CAT_META: Record<
  InsightCategory,
  {
    label: string;
    pill: string;
    border: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  pattern: {
    label: 'Pattern',
    pill: 'bg-good/15 text-good border border-good/30',
    border: 'border-l-[#10B981]',
    icon: Repeat,
  },
  turning_point: {
    label: 'Turning Point',
    pill: 'bg-info/15 text-info border border-info/30',
    border: 'border-l-[#3B82F6]',
    icon: GitBranch,
  },
  blind_spot: {
    label: 'Blind Spot',
    pill: 'bg-bad/15 text-bad border border-bad/30',
    border: 'border-l-[#EF4444]',
    icon: EyeOff,
  },
};

export const ReflectView: React.FC<ReflectViewProps> = ({
  workspace,
  onCitationClick,
  onPushbackClick,
  onQuickConfirm,
  onAskAbout,
  onGoVault,
}) => {
  const [catFilter, setCatFilter] = useState<'all' | InsightCategory>('all');
  const [chartMode, setChartMode] = useState<'energy' | 'spend'>('energy');

  const insights = workspace.insights.filter((i) =>
    catFilter === 'all' ? true : i.category === catFilter
  );

  const countBy = (c: InsightCategory) =>
    workspace.insights.filter((i) => i.category === c).length;

  const thinCount = workspace.thinFlags.length;
  const pushbackCount = workspace.insights.filter((i) => i.pushbackStatus !== 'none').length;

  return (
    <div className="space-y-5">
      {/* Collecto Hero Card */}
      <section className="hero-surface rounded-[28px] border border-gold/30 p-6 sm:p-7 shadow-card relative overflow-hidden">
        <div
          className="absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-25 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #FFB020 0%, transparent 65%)' }}
        />
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full bg-gold/15 border border-gold/35 text-[10.5px] font-bold uppercase tracking-[0.12em] text-gold inline-flex items-center gap-1.5">
              <Sparkles className="h-3 w-3" /> {workspace.year} Reflection · {workspace.personaName}
            </span>
            {pushbackCount > 0 && (
              <span className="px-3 py-1 rounded-full bg-leaf/80 border border-emerald-400/40 text-[10.5px] font-bold uppercase tracking-wider text-snow">
                {pushbackCount} user-reshaped
              </span>
            )}
          </div>
          <h2 className="font-display text-[22px] sm:text-[30px] leading-[1.12] uppercase tracking-tight text-foreground max-w-3xl">
            {workspace.headlineSummary}
          </h2>
          <p className="mt-3 text-[13.5px] text-muted max-w-2xl leading-relaxed flex items-start gap-2">
            <ShieldQuestion className="h-4 w-4 text-gold shrink-0 mt-0.5" />
            <span>{workspace.honestCaveat}</span>
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              onClick={() => onAskAbout('Which months drained me most, and why?')}
              className="min-h-[46px] px-5 py-2 rounded-full bg-gold hover:bg-gold-2 text-[#0B070D] text-[13px] font-extrabold inline-flex items-center gap-2 transition-colors shadow-sm"
            >
              <MessageSquarePlus className="h-4 w-4" /> Ask "Which months drained me?"
            </button>
            <button
              onClick={onGoVault}
              className="min-h-[46px] px-4 py-2 rounded-full bg-panel-2 hover:bg-line border border-line-2 text-foreground text-[13px] font-bold transition-colors"
            >
              Inspect {workspace.sources.length} Sources
            </button>
          </div>
        </div>
      </section>

      {/* Monthly Signal Chart */}
      <section className="rounded-[26px] bg-panel border border-line shadow-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="label-caps flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-gold" /> Monthly Signal
            </div>
            <h3 className="font-display text-[17px] sm:text-[20px] uppercase leading-tight text-foreground mt-1">
              {chartMode === 'energy'
                ? 'Energy vs. Load / Drain'
                : `Spend (${workspace.currency}) & Thin Gaps`}
            </h3>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-full bg-ink-2 border border-line self-start sm:self-auto">
            <button
              onClick={() => setChartMode('energy')}
              className={`min-h-[34px] px-3.5 py-1 rounded-full text-[12px] font-bold transition-colors ${
                chartMode === 'energy' ? 'bg-gold text-[#0B070D]' : 'text-muted'
              }`}
            >
              Energy vs Load
            </button>
            <button
              onClick={() => setChartMode('spend')}
              className={`min-h-[34px] px-3.5 py-1 rounded-full text-[12px] font-bold transition-colors ${
                chartMode === 'spend' ? 'bg-gold text-[#0B070D]' : 'text-muted'
              }`}
            >
              Spend & Gaps
            </button>
          </div>
        </div>

        <div className="h-[245px] w-full">
          {chartMode === 'energy' ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={workspace.monthly} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="energyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(165,154,173,0.2)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#A59AAD' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#A59AAD' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid rgba(255,176,32,0.4)',
                    background: '#17101B',
                    color: '#fff',
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="energy" name="Energy" stroke="#10B981" strokeWidth={2.6} fill="url(#energyGrad)" />
                <Line
                  type="monotone"
                  dataKey="load"
                  name="Load / Drain"
                  stroke="#FFB020"
                  strokeWidth={2.4}
                  strokeDasharray="5 4"
                  dot={{ r: 3.5, fill: '#FFB020' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workspace.monthly} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(165,154,173,0.2)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#A59AAD' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#A59AAD' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: number) => `${workspace.currency}${v.toLocaleString('en-IN')}`}
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid rgba(255,176,32,0.4)',
                    background: '#17101B',
                    color: '#fff',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="spend" name="Spend" radius={[8, 8, 2, 2]}>
                  {workspace.monthly.map((entry) => (
                    <Cell
                      key={entry.month}
                      fill={entry.thinEvidence ? '#475569' : entry.load > 75 ? '#EF4444' : '#FFB020'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-line flex flex-wrap items-center gap-3 text-[12px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" /> Energy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#FFB020]" /> Load / Drain
          </span>
          {workspace.monthly.some((m) => m.thinEvidence) && (
            <span className="inline-flex items-center gap-1.5 text-gold bg-gold/15 border border-gold/35 px-2.5 py-0.5 rounded-full font-bold text-[11px]">
              <AlertTriangle className="h-3 w-3" /> Thin data:{' '}
              {workspace.monthly
                .filter((m) => m.thinEvidence)
                .map((m) => m.month)
                .join(', ')}
            </span>
          )}
        </div>
      </section>

      {/* Filter pills — Collecto Tags */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: `All (${workspace.insights.length})` },
            { key: 'pattern', label: `Patterns (${countBy('pattern')})` },
            { key: 'turning_point', label: `Turning Points (${countBy('turning_point')})` },
            { key: 'blind_spot', label: `Blind Spots (${countBy('blind_spot')})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setCatFilter(tab.key as any)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-[12px] font-bold transition-all border ${
                catFilter === tab.key
                  ? 'bg-leaf text-snow border-emerald-500'
                  : 'bg-panel text-muted border-line hover:border-line-2'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-[12px] text-muted">Tap any citation chip to swing open raw evidence.</span>
      </div>

      {/* Insight cards */}
      <div className="grid grid-cols-1 gap-4">
        {insights.map((ins) => {
          const meta = CAT_META[ins.category];
          const Icon = meta.icon;
          const isThin = ins.strength === 'thin';
          return (
            <article
              key={ins.id}
              className={`rounded-[24px] bg-panel border border-l-[5px] ${meta.border} ${
                isThin ? 'thin-border' : 'border-line'
              } p-5 sm:p-6 shadow-card transition-all`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-[0.08em] inline-flex items-center gap-1 ${meta.pill}`}>
                    <Icon className="h-3 w-3" /> {meta.label}
                  </span>
                  {ins.month && (
                    <span className="px-2.5 py-0.5 rounded-full bg-panel-2 border border-line text-[11px] font-mono text-muted">
                      {ins.month}
                    </span>
                  )}
                  {isThin ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-gold/15 text-gold border border-gold/40 text-[11px] font-bold inline-flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> Thin Evidence ({ins.confidence}%)
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono text-muted">
                      {ins.strength} · {ins.confidence}%
                    </span>
                  )}
                </div>

                {ins.pushbackStatus !== 'none' && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-wider ${
                      ins.pushbackStatus === 'confirmed'
                        ? 'bg-good/15 text-good border border-good/35'
                        : ins.pushbackStatus === 'disputed'
                        ? 'bg-bad/15 text-bad border border-bad/35'
                        : 'bg-info/15 text-info border border-info/35'
                    }`}
                  >
                    {ins.pushbackStatus === 'reshaped' ? 'Reshaped by you' : ins.pushbackStatus}
                  </span>
                )}
              </div>

              <h3 className="font-display text-[17px] sm:text-[19px] leading-snug text-foreground">
                {ins.title}
              </h3>
              <p className="mt-2 text-[14px] text-muted leading-relaxed">{ins.claim}</p>

              {ins.userNote && (
                <div className="mt-3 rounded-xl bg-info/15 border border-info/35 px-3.5 py-2.5 text-[12.5px] text-foreground">
                  <strong className="text-info">Your pushback:</strong> {ins.userNote}
                </div>
              )}

              <p className="mt-2 text-[12px] text-dim italic">{ins.honestNote}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {ins.citations.map((c) => (
                  <CitationChip key={c.id} citation={c} onClick={onCitationClick} />
                ))}
              </div>

              <div className="mt-4 pt-3.5 border-t border-line flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => onQuickConfirm(ins.id)}
                    className={`min-h-[42px] px-3.5 py-1.5 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 border transition-colors ${
                      ins.pushbackStatus === 'confirmed'
                        ? 'bg-leaf text-snow border-emerald-500'
                        : 'bg-panel-2 border-line text-muted hover:text-good hover:border-good/50'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Accurate
                  </button>
                  <button
                    onClick={() => onPushbackClick(ins)}
                    className="min-h-[42px] px-3.5 py-1.5 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 border bg-gold/15 border-gold/40 text-gold hover:bg-gold hover:text-[#0B070D] transition-colors"
                  >
                    <Undo2 className="h-3.5 w-3.5" /> Push Back / Reshape
                  </button>
                </div>
                <button
                  onClick={() => onAskAbout(`Dig deeper into: "${ins.title}". What nuance might I be missing?`)}
                  className="text-[12px] font-bold text-muted hover:text-gold underline decoration-dotted underline-offset-4"
                >
                  Ask follow-up →
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Explicit Thin-Evidence Audit */}
      {thinCount > 0 && (
        <section className="rounded-[24px] bg-panel border-2 border-dashed border-gold/55 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-gold font-extrabold text-[11px] uppercase tracking-[0.12em] mb-1">
            <AlertTriangle className="h-4 w-4" /> Explicit Thin-Evidence Audit ({thinCount})
          </div>
          <h3 className="font-display text-[19px] uppercase text-foreground leading-tight mb-3">
            Where Tracy Refuses To Guess
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {workspace.thinFlags.map((flag) => (
              <div key={flag.id} className="rounded-2xl bg-panel-2 border border-line p-4">
                <div className="font-bold text-[13.5px] text-foreground">{flag.area}</div>
                <p className="text-[12px] text-muted mt-1 leading-relaxed">{flag.reason}</p>
                <div className="mt-2.5 text-[11px] font-mono text-gold bg-gold/10 border border-gold/25 px-2.5 py-1.5 rounded-lg">
                  Fix: {flag.suggestedUpload}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
