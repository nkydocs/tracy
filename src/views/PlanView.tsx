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
  keep: { label: 'Keep', cls: 'bg-good/15 text-good border border-good/30' },
  stop: { label: 'Stop', cls: 'bg-bad/15 text-bad border border-bad/30' },
  guardrail: { label: 'Guardrail', cls: 'bg-gold/15 text-gold border border-gold/30' },
  experiment: { label: 'Experiment', cls: 'bg-berry/15 text-rose border border-berry/30' },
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
      <section className="hero-surface rounded-[26px] border border-line-2 shadow-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-good mb-1.5">
              <CalendarCheck2 className="h-3.5 w-3.5" /> Realistic Plan · {nextYear}
            </span>
            <h2 className="font-display text-[22px] sm:text-[28px] uppercase leading-[1.1] text-foreground">
              Less Noise. Backed By {workspace.year}.
            </h2>
            <p className="text-[13.5px] text-muted mt-1.5 max-w-xl">
              Every commitment traces straight back to what energized you, drained you, or hid in your logs.
            </p>
          </div>
          <button
            onClick={() => onAddGoal(quarterFilter === 'ALL' ? 'Q1' : quarterFilter)}
            className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-gold hover:bg-gold-2 text-[#0B070D] font-extrabold text-[13px] inline-flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-4 w-4" /> Add Goal
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-line">
          <div className="rounded-2xl bg-ink-2/70 border border-line px-3.5 py-2.5">
            <div className="font-display text-[20px] text-foreground">{workspace.plan.length}</div>
            <div className="label-caps !text-[9.5px] mt-0.5">Goals</div>
          </div>
          <div className="rounded-2xl bg-good/15 border border-good/30 px-3.5 py-2.5">
            <div className="font-display text-[20px] text-good">{avgFeasibility}%</div>
            <div className="label-caps !text-[9.5px] mt-0.5">Feasible</div>
          </div>
          <div className="rounded-2xl bg-ink-2/70 border border-line px-3.5 py-2.5">
            <div className="font-display text-[20px] text-foreground">
              {doneCount}/{workspace.plan.length}
            </div>
            <div className="label-caps !text-[9.5px] mt-0.5">Done</div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-1.5">
        {(['ALL', 'Q1', 'Q2', 'Q3', 'Q4'] as const).map((q) => (
          <button
            key={q}
            onClick={() => setQuarterFilter(q)}
            className={`min-h-[40px] px-4 py-1.5 rounded-full text-[12px] font-bold border transition-colors ${
              quarterFilter === q
                ? 'bg-leaf text-snow border-emerald-500'
                : 'bg-panel text-muted border-line hover:border-line-2'
            }`}
          >
            {q === 'ALL' ? `All ${nextYear}` : q}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {shownQuarters.map((q) => {
          const items = workspace.plan.filter((p) => p.quarter === q);
          return (
            <div key={q} className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="font-display text-[17px] uppercase text-foreground">
                  {q} {nextYear}{' '}
                  <span className="font-sans text-[12px] text-muted font-semibold normal-case ml-1">
                    {items.length} item{items.length === 1 ? '' : 's'}
                  </span>
                </h3>
                <button
                  onClick={() => onAddGoal(q)}
                  className="text-[12px] font-bold text-gold hover:text-gold-2"
                >
                  + Add to {q}
                </button>
              </div>
              {items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-line-2 bg-panel/60 px-4 py-5 text-center text-[13px] text-muted">
                  Nothing scheduled for {q} — open capacity is a feature, not a bug.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {items.map((item) => {
                    const st = TYPE_STYLE[item.type];
                    const isDone = item.status === 'done';
                    return (
                      <article
                        key={item.id}
                        className={`rounded-[22px] bg-panel border p-4 shadow-card transition-all ${
                          isDone ? 'border-good/50 opacity-80' : 'border-line'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            onClick={() => onToggleDone(item.id)}
                            aria-label="Toggle completed"
                            className={`mt-0.5 h-7 w-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                              isDone
                                ? 'bg-leaf border-emerald-500 text-snow'
                                : 'border-line-2 hover:border-gold bg-ink-2'
                            }`}
                          >
                            {isDone && <Check className="h-4 w-4" strokeWidth={3} />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${st.cls}`}>
                                {st.label}
                              </span>
                              <span className="text-[11px] font-mono text-muted">
                                Feasible {item.feasibility}%
                              </span>
                            </div>
                            <h4 className={`font-bold text-[15px] leading-snug ${isDone ? 'line-through text-dim' : 'text-foreground'}`}>
                              {item.title}
                            </h4>
                            <p className="text-[12.5px] text-muted mt-1.5 leading-relaxed">{item.rationale}</p>
                            <div className="mt-2.5 rounded-xl bg-panel-2 border border-line px-3 py-1.5 text-[11.5px] font-mono text-gold">
                              Target: {item.metric}
                            </div>
                            <div className="mt-3 flex items-center justify-between gap-2">
                              <div className="h-1.5 flex-1 max-w-[140px] rounded-full bg-ink-2 overflow-hidden border border-line">
                                <div className="h-full rounded-full bg-[#10B981]" style={{ width: `${item.feasibility}%` }} />
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => onEditGoal(item)}
                                  className="h-9 w-9 rounded-lg text-muted hover:text-gold hover:bg-panel-2 flex items-center justify-center"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => onDeleteGoal(item.id)}
                                  className="h-9 w-9 rounded-lg text-muted hover:text-bad hover:bg-bad/15 flex items-center justify-center"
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
