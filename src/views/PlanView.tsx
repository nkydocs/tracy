import React, { useState } from 'react';
import { Check, Plus, CalendarCheck2, Edit3, Trash2 } from 'lucide-react';
import { PlanItem, WorkspaceState } from '../types';

interface PlanViewProps {
  workspace: WorkspaceState;
  onAddGoal: (defaultQuarter: 'Q1' | 'Q2' | 'Q3' | 'Q4') => void;
  onEditGoal: (item: PlanItem) => void;
  onToggleDone: (id: string) => void;
  onDeleteGoal: (id: string) => void;
}

const TYPE_STYLE: Record<PlanItem['type'], { label: string; cls: string }> = {
  keep: { label: 'Keep', cls: 'bg-pattern-soft text-pattern' },
  stop: { label: 'Stop', cls: 'bg-blind-soft text-blind' },
  guardrail: { label: 'Guardrail', cls: 'bg-turn-soft text-turn' },
  experiment: { label: 'Experiment', cls: 'bg-terra-soft text-terra-deep' },
};

const QUARTERS: Array<'Q1' | 'Q2' | 'Q3' | 'Q4'> = ['Q1', 'Q2', 'Q3', 'Q4'];

export const PlanView: React.FC<PlanViewProps> = ({
  workspace,
  onAddGoal,
  onEditGoal,
  onToggleDone,
  onDeleteGoal,
}) => {
  const [quarterFilter, setQuarterFilter] = useState<'ALL' | 'Q1' | 'Q2' | 'Q3' | 'Q4'>('ALL');
  const nextYear = Number(workspace.year) + 1;

  const avgFeasibility = workspace.plan.length
    ? Math.round(workspace.plan.reduce((a, b) => a + b.feasibility, 0) / workspace.plan.length)
    : 0;
  const doneCount = workspace.plan.filter((p) => p.status === 'done').length;

  const shownQuarters = quarterFilter === 'ALL' ? QUARTERS : [quarterFilter];

  return (
    <div className="space-y-5">
      <section className="rounded-[26px] bg-[#FFFDF9] border border-stone-200/90 shadow-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-pattern mb-1.5">
              <CalendarCheck2 className="h-3.5 w-3.5" /> Realistic Roadmap · {nextYear}
            </span>
            <h2 className="font-display text-[32px] sm:text-[40px] leading-[1.04] text-ink">
              Less noise. Commitments backed by {workspace.year}.
            </h2>
            <p className="text-[13.5px] text-ink-soft mt-1.5 max-w-xl">
              Every goal traces straight back to what energized you, drained you, or stayed hidden in your logs.
            </p>
          </div>
          <button
            onClick={() => onAddGoal(quarterFilter === 'ALL' ? 'Q1' : quarterFilter)}
            className="px-4 py-2.5 rounded-2xl bg-ink hover:bg-terra text-paper font-semibold text-[13px] inline-flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" /> Add Commitment
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-stone-200/70">
          <div className="rounded-2xl bg-stone-50 border border-stone-200/70 px-3.5 py-2.5">
            <div className="text-[20px] font-bold text-ink">{workspace.plan.length}</div>
            <div className="text-[11px] text-ink-muted font-medium">Commitments</div>
          </div>
          <div className="rounded-2xl bg-pattern-soft/70 border border-pattern/20 px-3.5 py-2.5">
            <div className="text-[20px] font-bold text-pattern">{avgFeasibility}%</div>
            <div className="text-[11px] text-ink-muted font-medium">Avg feasibility</div>
          </div>
          <div className="rounded-2xl bg-stone-50 border border-stone-200/70 px-3.5 py-2.5">
            <div className="text-[20px] font-bold text-ink">
              {doneCount}/{workspace.plan.length}
            </div>
            <div className="text-[11px] text-ink-muted font-medium">Completed</div>
          </div>
        </div>
      </section>

      {/* Quarter filter */}
      <div className="flex flex-wrap gap-1.5">
        {(['ALL', 'Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => (
          <button
            key={q}
            onClick={() => setQuarterFilter(q)}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold border transition-colors ${
              quarterFilter === q
                ? 'bg-ink text-paper border-ink'
                : 'bg-[#FFFDF9] text-ink-soft border-stone-200 hover:border-ink/40'
            }`}
          >
            {q === 'ALL' ? `All ${nextYear}` : q}
          </button>
        ))}
      </div>

      {/* Quarterly lanes */}
      <div className="space-y-4">
        {shownQuarters.map((q) => {
          const items = workspace.plan.filter((p) => p.quarter === q);
          return (
            <div key={q} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="font-display text-[24px] text-ink">
                  {q} {nextYear}{' '}
                  <span className="font-sans text-[12px] text-ink-muted font-medium ml-1">
                    {items.length} item{items.length === 1 ? '' : 's'}
                  </span>
                </h3>
                <button
                  onClick={() => onAddGoal(q)}
                  className="text-[12px] font-semibold text-terra hover:text-terra-deep"
                >
                  + Add to {q}
                </button>
              </div>
              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50/70 px-4 py-5 text-center text-[13px] text-ink-muted">
                  Nothing planned for {q} yet — keeping capacity open is also a strategy.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {items.map((item) => {
                    const st = TYPE_STYLE[item.type];
                    const isDone = item.status === 'done';
                    return (
                      <article
                        key={item.id}
                        className={`rounded-[22px] bg-[#FFFDF9] border p-4 shadow-card transition-all ${
                          isDone ? 'border-emerald-300/80 opacity-85' : 'border-stone-200/90'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            onClick={() => onToggleDone(item.id)}
                            aria-label="Toggle completed"
                            className={`mt-0.5 h-6 w-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                              isDone
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-stone-300 hover:border-terra bg-white'
                            }`}
                          >
                            {isDone && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${st.cls}`}>
                                {st.label}
                              </span>
                              <span className="text-[11px] font-mono text-ink-muted">
                                Feasibility {item.feasibility}%
                              </span>
                            </div>
                            <h4 className={`font-semibold text-[15px] leading-snug ${isDone ? 'line-through text-ink-muted' : 'text-ink'}`}>
                              {item.title}
                            </h4>
                            <p className="text-[12.5px] text-ink-soft mt-1.5 leading-relaxed">{item.rationale}</p>
                            <div className="mt-2.5 rounded-xl bg-stone-50 border border-stone-200/70 px-3 py-1.5 text-[11.5px] font-mono text-ink-soft">
                              Target: {item.metric}
                            </div>
                            <div className="mt-3 flex items-center justify-between">
                              <div className="h-1.5 flex-1 max-w-[140px] rounded-full bg-stone-200 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-pattern"
                                  style={{ width: `${item.feasibility}%` }}
                                />
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => onEditGoal(item)}
                                  className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-stone-100"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => onDeleteGoal(item.id)}
                                  className="p-1.5 rounded-lg text-ink-muted hover:text-blind hover:bg-blind-soft"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
