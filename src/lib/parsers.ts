import { MonthlyMetric, SourceDocument } from '../types';

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export interface ParsedEntry {
  sourceId: string;
  sourceName: string;
  lineStart: number;
  lineEnd: number;
  date: string;
  monthIndex: number | null;
  kind: string;
  text: string;
}

export interface ParsedCalendarEvent {
  sourceId: string;
  sourceName: string;
  lineStart: number;
  lineEnd: number;
  date: string;
  monthIndex: number | null;
  hour: number;
  lateNight: boolean;
  summary: string;
  description: string;
}

export interface ParsedExpenseRow {
  sourceId: string;
  sourceName: string;
  lineStart: number;
  date: string;
  monthIndex: number | null;
  category: string;
  item: string;
  amount: number;
  energy: number | null;
  note: string;
}

export interface ParsedWorkspaceData {
  entries: ParsedEntry[];
  calendarEvents: ParsedCalendarEvent[];
  expenses: ParsedExpenseRow[];
  categoryTotals: Record<string, number>;
  monthly: MonthlyMetric[];
  thinMonths: string[];
  stats: {
    publicSources: number;
    privateSources: number;
    totalEntries: number;
    calendarEvents: number;
    expenseRows: number;
    totalSpend: number;
  };
}

const STRESS_RE = /late[- ]night|burnout|exhaust|slump|scope creep|chaos|emergency|brain fog|stress|guilty|overwhelmed|tired|coffee|hotfix|incident|missed|rework/i;
const POSITIVE_RE = /shipped|launched|turning point|hired|delegat|deep work|liberating|grateful|weekend offline|bounced back|paying|milestone|incident-free|faster|best|cut regression|curtain|adopted|rfc/i;
const SHIP_RE = /shipped|launched|completed|released|delivered|merged|beta|kit|spec|adopted/i;

/** Extract a 1-based month index (1..12) from ISO dates, ICS timestamps, or month names. */
export function parseMonthIndex(text: string): number | null {
  const iso = text.match(/20\d{2}-(\d{2})-\d{2}/);
  if (iso) {
    const n = Number(iso[1]);
    return n >= 1 && n <= 12 ? n : null;
  }
  const ics = text.match(/20\d{2}(\d{2})\d{2}T?\d{0,6}/);
  if (ics) {
    const n = Number(ics[1]);
    return n >= 1 && n <= 12 ? n : null;
  }
  const name = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\b/i);
  if (name) {
    const map: Record<string, number> = {
      jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
      jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
    };
    return map[name[1].toLowerCase()] ?? null;
  }
  return null;
}

/** Split a CSV line while honoring quoted values containing commas. */
export function splitCsvRow(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

/**
 * Parse uploaded files (`.csv`, `.ics`, `.md`, `.txt`) into structured records,
 * category totals, and normalized Jan..Dec monthly metrics. Strictly excludes
 * whole private docs, `[PRIVATE]...[/PRIVATE]` blocks, and `#private` lines.
 */
export function parseWorkspaceSources(sources: SourceDocument[]): ParsedWorkspaceData {
  const entries: ParsedEntry[] = [];
  const calendarEvents: ParsedCalendarEvent[] = [];
  const expenses: ParsedExpenseRow[] = [];
  const categoryTotals: Record<string, number> = {};

  const buckets = MONTHS.map((month, idx) => ({
    month,
    monthIndex: idx + 1,
    energySamples: [] as number[],
    stressHits: 0,
    positiveHits: 0,
    lateMeetings: 0,
    meetings: 0,
    shipped: 0,
    spend: 0,
    sourceIds: new Set<string>(),
    recordCount: 0,
    highlight: '',
  }));

  for (const src of sources) {
    if (src.isPrivate) continue;
    const lines = (src.content || '').split(/\r?\n/);
    const lowerName = src.name.toLowerCase();

    if (src.kind === 'calendar' || lowerName.endsWith('.ics')) {
      let inEvent = false;
      let ev: Partial<ParsedCalendarEvent> = {};
      for (let idx = 0; idx < lines.length; idx++) {
        const trim = lines[idx].trim();
        if (/^BEGIN:VEVENT$/i.test(trim)) {
          inEvent = true;
          ev = { sourceId: src.id, sourceName: src.name, lineStart: idx + 1, description: '', hour: 10, lateNight: false };
        } else if (inEvent && /^DTSTART[^:]*:(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/i.test(trim)) {
          const m = trim.match(/^DTSTART[^:]*:(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/i)!;
          ev.date = `${m[1]}-${m[2]}-${m[3]}`;
          ev.monthIndex = Number(m[2]);
          const hr = m[4] ? Number(m[4]) : 10;
          ev.hour = hr;
          ev.lateNight = hr >= 19 || hr < 6;
        } else if (inEvent && /^SUMMARY:/i.test(trim)) {
          ev.summary = trim.replace(/^SUMMARY:/i, '').trim();
          ev.lineEnd = idx + 1;
        } else if (inEvent && /^DESCRIPTION:/i.test(trim)) {
          ev.description = trim.replace(/^DESCRIPTION:/i, '').trim();
        } else if (inEvent && /^END:VEVENT$/i.test(trim)) {
          if (ev.summary) {
            const combined = `${ev.summary} ${ev.description || ''}`;
            if (!/\[PRIVATE\]|#private/i.test(combined)) {
              const fullEv: ParsedCalendarEvent = {
                sourceId: src.id,
                sourceName: src.name,
                lineStart: ev.lineStart || idx + 1,
                lineEnd: ev.lineEnd || ev.lineStart || idx + 1,
                date: ev.date || '',
                monthIndex: ev.monthIndex ?? parseMonthIndex(ev.date || ''),
                hour: ev.hour ?? 10,
                lateNight: Boolean(ev.lateNight),
                summary: ev.summary,
                description: ev.description || '',
              };
              calendarEvents.push(fullEv);
              if (fullEv.monthIndex && buckets[fullEv.monthIndex - 1]) {
                const b = buckets[fullEv.monthIndex - 1];
                b.meetings++;
                b.recordCount++;
                b.sourceIds.add(src.id);
                if (fullEv.lateNight || /late|night|war room|emergency/i.test(combined)) {
                  b.lateMeetings++;
                  b.stressHits++;
                }
                if (SHIP_RE.test(combined)) b.shipped++;
                if (!b.highlight) b.highlight = fullEv.summary.slice(0, 72);
              }
              entries.push({
                sourceId: src.id,
                sourceName: src.name,
                lineStart: fullEv.lineStart,
                lineEnd: fullEv.lineEnd,
                date: fullEv.date,
                monthIndex: fullEv.monthIndex,
                kind: 'calendar',
                text: fullEv.description ? `${fullEv.summary} — ${fullEv.description}` : fullEv.summary,
              });
            }
          }
          inEvent = false;
          ev = {};
        }
      }
      continue;
    }

    if (src.kind === 'csv' || lowerName.endsWith('.csv')) {
      let headers: string[] = [];
      let inPriv = false;
      for (let idx = 0; idx < lines.length; idx++) {
        const trim = lines[idx].trim();
        if (!trim) continue;
        if (/\[PRIVATE\]/i.test(trim)) inPriv = true;
        if (inPriv || /#private/i.test(trim)) {
          if (/\[\/PRIVATE\]/i.test(trim)) inPriv = false;
          continue;
        }
        if (headers.length === 0) {
          headers = splitCsvRow(trim).map((h) => h.toLowerCase());
          continue;
        }
        const cols = splitCsvRow(trim);
        const row: Record<string, string> = {};
        headers.forEach((h, i) => {
          row[h] = cols[i] || '';
        });
        const date = row.date || '';
        const monthIndex = parseMonthIndex(date || trim);
        const category = row.category || row.type || 'General';
        const item = row.item || row.title || row.description || cols.slice(0, 3).join(' · ');
        const amtRaw = row.amount_inr || row.amount || row.cost || row.spend || '0';
        const amount = Number(amtRaw.replace(/[^0-9.-]/g, '')) || 0;
        const eRaw = row.energy_after || row.energy || row.mood || '';
        const parsedEnergy = eRaw !== '' && !Number.isNaN(Number(eRaw)) ? Math.max(0, Math.min(100, Math.round(Number(eRaw)))) : null;
        const note = row.note || '';

        expenses.push({
          sourceId: src.id,
          sourceName: src.name,
          lineStart: idx + 1,
          date,
          monthIndex,
          category,
          item,
          amount,
          energy: parsedEnergy,
          note,
        });
        categoryTotals[category] = (categoryTotals[category] || 0) + amount;

        if (monthIndex && buckets[monthIndex - 1]) {
          const b = buckets[monthIndex - 1];
          b.spend += amount;
          b.recordCount++;
          b.sourceIds.add(src.id);
          if (parsedEnergy !== null) b.energySamples.push(parsedEnergy);
          if (/stress|late|unused|redundant|impulse|forgot/i.test(`${category} ${item} ${note}`)) b.stressHits++;
          if (/roi|best|delegat|enabled|learning|product/i.test(`${category} ${note}`)) b.positiveHits++;
        }
        entries.push({
          sourceId: src.id,
          sourceName: src.name,
          lineStart: idx + 1,
          lineEnd: idx + 1,
          date,
          monthIndex,
          kind: 'csv',
          text: trim.slice(0, 180),
        });
      }
      continue;
    }

    // Markdown / journal / project logs / retrospectives
    let inPriv = false;
    for (let idx = 0; idx < lines.length; idx++) {
      const trim = lines[idx].trim();
      if (!trim) continue;
      if (/\[PRIVATE\]/i.test(trim)) inPriv = true;
      if (inPriv || /#private/i.test(trim)) {
        if (/\[\/PRIVATE\]/i.test(trim)) inPriv = false;
        continue;
      }
      const dateMatch = trim.match(/(20\d{2}-\d{2}-\d{2})/);
      const date = dateMatch ? dateMatch[1] : '';
      const isGapWarning = /missing data|evidence for .+ is thin|incomplete|lost in slack/i.test(trim);
      const monthIndex = date
        ? parseMonthIndex(date)
        : isGapWarning
          ? null
          : parseMonthIndex(trim);
      if (monthIndex && buckets[monthIndex - 1]) {
        const b = buckets[monthIndex - 1];
        b.recordCount++;
        b.sourceIds.add(src.id);
        if (STRESS_RE.test(trim)) b.stressHits++;
        if (POSITIVE_RE.test(trim)) b.positiveHits++;
        if (SHIP_RE.test(trim)) b.shipped++;
        if (!b.highlight && !trim.startsWith('#')) b.highlight = trim.slice(0, 72);
      }
      if (!trim.startsWith('#') || trim.includes('2026')) {
        entries.push({
          sourceId: src.id,
          sourceName: src.name,
          lineStart: idx + 1,
          lineEnd: idx + 1,
          date,
          monthIndex,
          kind: src.kind,
          text: trim.slice(0, 180),
        });
      }
    }
  }

  const thinMonths: string[] = [];
  const monthly: MonthlyMetric[] = buckets.map((b) => {
    const thinEvidence = b.recordCount <= 1 && b.spend <= 0;
    if (thinEvidence) thinMonths.push(b.month);

    let energy: number;
    if (b.energySamples.length > 0) {
      const avg = b.energySamples.reduce((s, v) => s + v, 0) / b.energySamples.length;
      energy = Math.max(15, Math.min(98, Math.round(avg + b.positiveHits * 3 - b.stressHits * 5)));
    } else {
      energy = Math.max(20, Math.min(95, 62 + b.positiveHits * 8 - b.stressHits * 10));
    }
    const load = Math.max(15, Math.min(99, 32 + b.meetings * 12 + b.lateMeetings * 14 + b.stressHits * 9));

    return {
      month: b.month,
      monthIndex: b.monthIndex,
      energy: thinEvidence ? 50 : energy,
      load: thinEvidence ? 25 : load,
      spend: Math.round(b.spend * 100) / 100,
      meetings: b.meetings,
      shipped: b.shipped,
      sourceCount: b.sourceIds.size,
      thinEvidence,
      highlight: b.highlight || (thinEvidence ? 'Sparse logs — upload more files for this month' : undefined),
    };
  });

  const totalSpend = Math.round(Object.values(categoryTotals).reduce((a, b) => a + b, 0) * 100) / 100;

  return {
    entries,
    calendarEvents,
    expenses,
    categoryTotals,
    monthly,
    thinMonths,
    stats: {
      publicSources: sources.filter((s) => !s.isPrivate).length,
      privateSources: sources.filter((s) => s.isPrivate).length,
      totalEntries: entries.length,
      calendarEvents: calendarEvents.length,
      expenseRows: expenses.length,
      totalSpend,
    },
  };
}
