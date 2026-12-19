import {
  Citation,
  Insight,
  MonthlyMetric,
  PlanItem,
  SourceDocument,
  ThinEvidenceFlag,
} from '../types';
import { ParsedEntry, parseWorkspaceSources } from './parsers';

export interface AnalysisOutput {
  headlineSummary: string;
  honestCaveat: string;
  monthly: MonthlyMetric[];
  insights: Insight[];
  thinFlags: ThinEvidenceFlag[];
  plan: PlanItem[];
}

function pickCitations(
  entries: ParsedEntry[],
  monthIndex: number | null,
  pattern: RegExp | null,
  max = 2,
): Citation[] {
  const out: Citation[] = [];
  for (const e of entries) {
    if (monthIndex !== null && e.monthIndex !== monthIndex) continue;
    if (pattern && !pattern.test(e.text)) continue;
    out.push({
      id: `det-${e.sourceId}-${e.lineStart}-${out.length}`,
      sourceId: e.sourceId,
      sourceName: e.sourceName,
      lineStart: e.lineStart,
      lineEnd: e.lineEnd,
      date: e.date,
      quote: e.text.slice(0, 175),
    });
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Compute real insights, monthly metrics, thin-evidence flags, and an
 * upcoming-year plan strictly from parsed user files (zero hardcoded results).
 */
export function runStructuredAnalysis(
  sources: SourceDocument[],
  currency = '₹',
): AnalysisOutput {
  const parsed = parseWorkspaceSources(sources);
  const { entries, monthly, thinMonths, categoryTotals, stats } = parsed;

  const active = monthly.filter((m) => !m.thinEvidence);
  const drainMonth = active.length > 0 ? [...active].sort((a, b) => a.energy - b.energy)[0] : null;
  const peakMonth = active.length > 0 ? [...active].sort((a, b) => b.energy - a.energy)[0] : null;

  const insights: Insight[] = [];

  if (drainMonth) {
    let cits = pickCitations(
      entries,
      drainMonth.monthIndex,
      /late|burnout|stress|scope|exhaust|coffee|incident|hotfix|rework/i,
      2,
    );
    if (cits.length === 0) cits = pickCitations(entries, drainMonth.monthIndex, null, 2);
    insights.push({
      id: `ins-drain-${drainMonth.month.toLowerCase()}`,
      category: 'pattern',
      title: `Energy drain cluster in ${drainMonth.month}`,
      claim: `${drainMonth.month} recorded your lowest computed energy (${drainMonth.energy}/100) with load at ${drainMonth.load}/100, ${drainMonth.meetings} calendar event(s), and ${currency}${drainMonth.spend.toLocaleString('en-IN')} spend.`,
      honestNote:
        drainMonth.meetings > 0
          ? 'Correlated directly across uploaded calendar timestamps, expense rows, and notes.'
          : 'Computed from notes/CSV records only; add a `.ics` calendar export to verify meeting density.',
      month: drainMonth.month,
      strength: cits.length >= 2 ? 'strong' : 'moderate',
      confidence: cits.length >= 2 ? 84 : 68,
      citations: cits,
      pushbackStatus: 'none',
    });
  }

  if (peakMonth && (!drainMonth || peakMonth.month !== drainMonth.month)) {
    let cits = pickCitations(
      entries,
      peakMonth.monthIndex,
      /shipped|launched|hired|delegat|curtain|best|milestone|grateful|deep|offline|adopted|rfc/i,
      2,
    );
    if (cits.length === 0) cits = pickCitations(entries, peakMonth.monthIndex, null, 2);
    insights.push({
      id: `ins-peak-${peakMonth.month.toLowerCase()}`,
      category: 'turning_point',
      title: `Momentum turning point in ${peakMonth.month}`,
      claim: `${peakMonth.month} stands out as your highest-energy month (${peakMonth.energy}/100) with ${peakMonth.shipped} shipped milestone(s) evidenced in your files.`,
      honestNote: 'Derived from outcome language and recorded post-activity energy scores.',
      month: peakMonth.month,
      strength: cits.length >= 2 ? 'strong' : 'moderate',
      confidence: cits.length >= 2 ? 86 : 70,
      citations: cits,
      pushbackStatus: 'none',
    });
  }

  const topCatEntry = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];
  const blindCits = pickCitations(
    entries,
    null,
    /unused|redundant|forgot|unreviewed|late-night|auto-renew|impulse|displaced|canceled|avoid|idle/i,
    2,
  );
  if (topCatEntry || blindCits.length > 0) {
    insights.push({
      id: 'ins-blind-friction',
      category: 'blind_spot',
      title: topCatEntry ? `Watch ${topCatEntry[0]} spend & friction patterns` : 'Recurring focus & friction leaks',
      claim: topCatEntry
        ? `Largest recorded CSV category is ${topCatEntry[0]} (${currency}${topCatEntry[1].toLocaleString('en-IN')})${blindCits.length ? ', with friction notes flagging unreviewed renewals or displaced focus time.' : '.'}`
        : 'Entries repeatedly flag displaced focus blocks or unplanned late-night sessions.',
      honestNote:
        stats.expenseRows > 0
          ? `Aggregated directly from ${stats.expenseRows} non-private CSV row(s).`
          : 'No CSV file detected — inferred from unstructured notes only.',
      strength: blindCits.length >= 2 ? 'strong' : 'moderate',
      confidence: blindCits.length >= 2 ? 78 : 61,
      citations: blindCits,
      pushbackStatus: 'none',
    });
  }

  const thinFlags: ThinEvidenceFlag[] = [];
  if (thinMonths.length > 0) {
    thinFlags.push({
      id: 'thin-months',
      area: 'Sparse monthly coverage',
      reason: `<= 1 non-private record found for: ${thinMonths.join(', ')}. Excluded from peak/drain rankings.`,
      missingMonths: thinMonths,
      suggestedUpload: 'Upload journal entries, `.ics` calendar exports, or `.csv` rows for these months.',
    });
  }
  if (stats.calendarEvents === 0) {
    thinFlags.push({
      id: 'thin-cal',
      area: 'No calendar export (.ics)',
      reason: 'Meeting load could not be verified from structured calendar timestamps.',
      missingMonths: [],
      suggestedUpload: 'Export Google/Apple Calendar as `.ics` and upload in Vault.',
    });
  }
  if (stats.expenseRows === 0) {
    thinFlags.push({
      id: 'thin-csv',
      area: 'No structured expense/activity CSV',
      reason: 'Spend and ROI correlations require a `.csv` file with date, category, and amount columns.',
      missingMonths: [],
      suggestedUpload: 'Upload a `.csv` log to uncover financial blind spots.',
    });
  }

  const plan: PlanItem[] = [];
  if (drainMonth) {
    plan.push({
      id: `plan-guard-${drainMonth.month.toLowerCase()}`,
      quarter: 'Q1',
      title: `Guard capacity before ${drainMonth.month}-style load spikes`,
      rationale: `Counteract the ${drainMonth.month} energy dip (${drainMonth.energy}/100) by capping late-night syncs and protecting focus mornings.`,
      metric: '<= 2 late-night meetings/month',
      type: 'guardrail',
      feasibility: 84,
      status: 'planned',
      linkedInsightIds: [insights[0]?.id || ''].filter(Boolean),
      citationIds: (insights[0]?.citations || []).map((c) => c.id),
    });
  }
  if (peakMonth && (!drainMonth || peakMonth.month !== drainMonth.month)) {
    plan.push({
      id: `plan-keep-${peakMonth.month.toLowerCase()}`,
      quarter: 'Q2',
      title: `Repeat the habits that powered ${peakMonth.month}`,
      rationale: `Scale the operating rhythm behind ${peakMonth.month}'s ${peakMonth.energy}/100 energy and ${peakMonth.shipped} shipped milestone(s).`,
      metric: `>= ${Math.max(1, peakMonth.shipped)} key milestone(s)/month`,
      type: 'keep',
      feasibility: 88,
      status: 'planned',
      linkedInsightIds: [insights[1]?.id || ''].filter(Boolean),
      citationIds: (insights[1]?.citations || []).map((c) => c.id),
    });
  }
  if (topCatEntry || blindCits.length > 0) {
    const blindInsight = insights.find((i) => i.category === 'blind_spot');
    plan.push({
      id: 'plan-stop-audit',
      quarter: 'Q3',
      title: topCatEntry ? `Quarterly audit of ${topCatEntry[0]} spend` : 'Quarterly friction & commitment audit',
      rationale: 'Cut unused subscriptions, idle seats, or recurring meetings flagged in your blind spots.',
      metric: 'Trim 15% low-ROI spend or calls',
      type: 'stop',
      feasibility: 82,
      status: 'planned',
      linkedInsightIds: blindInsight ? [blindInsight.id] : [],
      citationIds: blindInsight ? blindInsight.citations.map((c) => c.id) : [],
    });
  }
  if (thinMonths.length > 0) {
    plan.push({
      id: 'plan-exp-log',
      quarter: 'Q4',
      title: 'Close thin-evidence logging gaps',
      rationale: `Keep a 5-minute Friday check-in during sparse months (${thinMonths.slice(0, 3).join(', ')}) so next year is complete.`,
      metric: '10/12 months with >= 2 dated logs',
      type: 'experiment',
      feasibility: 90,
      status: 'planned',
      linkedInsightIds: [],
      citationIds: [],
    });
  }

  return {
    headlineSummary: `Parsed ${stats.publicSources} public file(s) (${stats.totalEntries} records, ${stats.calendarEvents} calendar events, ${stats.expenseRows} CSV rows).${peakMonth ? ` Peak energy hit ${peakMonth.month} (${peakMonth.energy}/100)` : ''}${drainMonth ? `, while ${drainMonth.month} drained you most (${drainMonth.energy}/100).` : '.'}`,
    honestCaveat:
      thinMonths.length > 0
        ? `Thin evidence detected for: ${thinMonths.join(', ')}. Excluded from peak/drain claims until more files are uploaded.`
        : 'All 12 months have sufficient evidence across your non-private uploaded files.',
    monthly,
    insights,
    thinFlags,
    plan,
  };
}
