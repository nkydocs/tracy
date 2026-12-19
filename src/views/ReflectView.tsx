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
    pill: 'bg-pattern-soft text-pattern',
    border: 'border-l-pattern',
    icon: Repeat,
  },
  turning_point: {
    label: 'Turning Point',
    pill: 'bg-turn-soft text-turn',
    border: 'border-l-turn',
    icon: GitBranch,
  },
  blind_spot: {
    label: 'Blind Spot',
    pill: 'bg-blind-soft text-blind',
    border: 'border-l-blind',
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
      {/* Editorial Hero Summary */}
      <section className="rounded-[28px] bg-ink text-paper p-6 sm:p-8 shadow-card relative overflow-hidden">
        <div
          className="absolute -right-20 -top-24 h-64 w-64 rounded-full opacity-25 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #D4573A 0%, transparent 70%)' }}
        />
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold uppercase tracking-[0.08em] text-terra-soft inline-flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-terra" /> {workspace.year} Reflection · {workspace.personaName}
            </span>
            {pushbackCount > 0 && (
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[11px] font-semibold text-emerald-200">
                {pushbackCount} user-reshaped
              </span>
            )}
          </div>
          <h2 className="font-display text-[34px] sm:text-[46px] leading-[1.03] tracking-tight max-w-2xl">
            {workspace.headlineSummary}
          </h2>
          <p className="mt-3 text-[13px] sm:text-[14px] text-stone-300 max-w-2xl leading-relaxed flex items-start gap-2">
            <ShieldQuestion className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
            <span>{workspace.honestCaveat}</span>
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={() => onAskAbout('Which months drained me most, and why?')}
              className="px-4 py-2 rounded-full bg-terra hover:bg-terra-deep text-white text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <MessageSquarePlus className="h-4 w-4" /> Ask "Which months drained me?"
            </button>
            <button
              onClick={onGoVault}
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-paper text-[13px] font-semibold transition-colors"
            >
              Inspect {workspace.sources.length} Sources
            </button>
          </div>
        </div>
      </section>

      {/* Monthly Timeline Chart */}
      <section className="rounded-[26px] bg-[#FFFDF9] border border-stone-200/90 shadow-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-muted">
              <TrendingUp className="h-3.5 w-3.5 text-terra" /> Monthly Signal
            </div>
            <h3 className="font-display text-[26px] leading-tight text-ink mt-0.5">
              {chartMode === 'energy'
                ? 'Energy vs. Meeting & Work Load'
                : `Monthly Spend (${workspace.currency}) & Thin-Evidence Gaps`}
            </h3>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-full bg-stone-100 border border-stone-200 self-start sm:self-auto">
            <button
              onClick={() => setChartMode('energy')}
              className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors ${
                chartMode === 'energy' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'
              }`}
            >
              Energy vs Load
            </button>
            <button
              onClick={() => setChartMode('spend')}
              className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors ${
                chartMode === 'spend' ? 'bg-white text-ink shadow-sm' : 'text-ink-muted'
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
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D5" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#73716B' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#73716B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid #E3DEC9',
                    background: '#FFFDF9',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="energy"
                  name="Energy"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                  fill="url(#energyGrad)"
                />
                <Line
                  type="monotone"
                  dataKey="load"
                  name="Load / Drain"
                  stroke="#D4573A"
                  strokeWidth={2.2}
                  strokeDasharray="5 4"
                  dot={{ r: 3, fill: '#D4573A' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workspace.monthly} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8E3D5" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#73716B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#73716B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: number) => `${workspace.currency}${v.toLocaleString()}`}
                  contentStyle={{
                    borderRadius: 16,
                    border: '1px solid #E3DEC9',
                    background: '#FFFDF9',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="spend" name="Spend" radius={[8, 8, 2, 2]}>
                  {workspace.monthly.map((entry) => (
                    <Cell
                      key={entry.month}
                      fill={entry.thinEvidence ? '#CBD5E1' : entry.load > 75 ? '#D4573A' : '#17171A'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Highlight tags including thin month warning */}
        <div className="mt-3 pt-3 border-t border-stone-200/70 flex flex-wrap items-center gap-3 text-[12px] text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-pattern" /> Energy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-terra" /> Load / High Drain
          </span>
          {workspace.monthly.some((m) => m.thinEvidence) && (
            <span className="inline-flex items-center gap-1.5 text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full font-medium">
              <AlertTriangle className="h-3 w-3" /> Thin data:{' '}
              {workspace.monthly
                .filter((m) => m.thinEvidence)
                .map((m) => m.month)
                .join(', ')}
            </span>
          )}
        </div>
      </section>

      {/* Filter pills for Insights */}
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
              className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all border ${
                catFilter === tab.key
                  ? 'bg-ink text-paper border-ink'
                  : 'bg-[#FFFDF9] text-ink-soft border-stone-200 hover:border-ink/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-[12px] text-ink-muted">Tap any citation chip to swing open raw evidence.</span>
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
              className={`rounded-[24px] bg-[#FFFDF9] border border-l-[5px] ${meta.border} ${
                isThin ? 'thin-border' : 'border-stone-200/90'
              } p-5 sm:p-6 shadow-card transition-all`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1 ${meta.pill}`}>
                    <Icon className="h-3 w-3" /> {meta.label}
                  </span>
                  {ins.month && (
                    <span className="px-2 py-0.5 rounded-full bg-stone-100 text-[11px] font-mono text-ink-soft">
                      {ins.month}
                    </span>
                  )}
                  {isThin ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-bold inline-flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> Thin Evidence ({ins.confidence}%)
                    </span>
                  ) : (
                    <span className="text-[11px] font-mono text-ink-muted">
                      {ins.strength} · {ins.confidence}%
                    </span>
                  )}
                </div>

                {ins.pushbackStatus !== 'none' && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                      ins.pushbackStatus === 'confirmed'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : ins.pushbackStatus === 'disputed'
                        ? 'bg-rose-50 text-rose-800 border border-rose-200'
                        : 'bg-sky-50 text-sky-800 border border-sky-200'
                    }`}
                  >
                    {ins.pushbackStatus === 'reshaped' ? 'Reshaped by you' : ins.pushbackStatus}
                  </span>
                )}
              </div>

              <h3 className="font-display text-[25px] sm:text-[28px] leading-[1.12] text-ink">
                {ins.title}
              </h3>
              <p className="mt-2 text-[14px] text-ink-soft leading-relaxed">{ins.claim}</p>

              {ins.userNote && (
                <div className="mt-3 rounded-xl bg-sky-50/90 border border-sky-200 px-3.5 py-2.5 text-[12.5px] text-sky-950">
                  <strong className="font-semibold">Your pushback:</strong> {ins.userNote}
                </div>
              )}

              <p className="mt-2 text-[12px] text-ink-muted italic">{ins.honestNote}</p>

              {/* Citations */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {ins.citations.map((c) => (
                  <CitationChip key={c.id} citation={c} onClick={onCitationClick} />
                ))}
              </div>

              {/* Actions */}
              <div className="mt-4 pt-3.5 border-t border-stone-200/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => onQuickConfirm(ins.id)}
                    className={`px-3 py-1.5 rounded-xl text-[12px] font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                      ins.pushbackStatus === 'confirmed'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white border-stone-200 text-ink-soft hover:border-emerald-400 hover:text-emerald-700'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Feels Accurate
                  </button>
                  <button
                    onClick={() => onPushbackClick(ins)}
                    className="px-3 py-1.5 rounded-xl text-[12px] font-semibold inline-flex items-center gap-1.5 border bg-terra-soft/70 border-terra/30 text-terra-deep hover:bg-terra-soft transition-colors"
                  >
                    <Undo2 className="h-3.5 w-3.5" /> Push Back / Reshape
                  </button>
                </div>
                <button
                  onClick={() => onAskAbout(`Dig deeper into: "${ins.title}". What nuance might I be missing?`)}
                  className="text-[12px] font-semibold text-ink-muted hover:text-ink underline decoration-dotted underline-offset-4"
                >
                  Ask follow-up →
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Thin Evidence Audit Section */}
      {thinCount > 0 && (
        <section className="rounded-[24px] bg-amber-50/75 border-2 border-dashed border-amber-300/90 p-5 sm:p-6">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-[12px] uppercase tracking-wider mb-1">
            <AlertTriangle className="h-4 w-4" /> Explicit Thin-Evidence Audit ({thinCount})
          </div>
          <h3 className="font-display text-[26px] text-amber-950 leading-tight mb-3">
            Where Tracy refuses to guess
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {workspace.thinFlags.map((flag) => (
              <div key={flag.id} className="rounded-2xl bg-white/85 border border-amber-200 p-4">
                <div className="font-semibold text-[13.5px] text-ink">{flag.area}</div>
                <p className="text-[12px] text-ink-soft mt-1 leading-relaxed">{flag.reason}</p>
                <div className="mt-2.5 text-[11px] font-mono text-amber-900 bg-amber-100/70 px-2.5 py-1.5 rounded-lg">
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
