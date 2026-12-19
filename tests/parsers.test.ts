import { describe, expect, it } from 'vitest';
import { parseMonthIndex, parseWorkspaceSources, splitCsvRow } from '../src/lib/parsers';
import { SourceDocument } from '../src/types';

const makeDoc = (id: string, name: string, kind: SourceDocument['kind'], content: string, isPrivate = false): SourceDocument => ({
  id,
  name,
  kind,
  content,
  lineCount: content.split('\n').length,
  dateRange: '2026',
  isPrivate,
  privateLineCount: 0,
  tags: [],
  uploadedAt: '2026-12-19T00:00:00Z',
});

describe('Structured source parsers (.csv, .ics, .md)', () => {
  it('extracts month indexes from ISO dates, ICS timestamps, and month names', () => {
    expect(parseMonthIndex('2026-09-14')).toBe(9);
    expect(parseMonthIndex('DTSTART:20260309T220000')).toBe(3);
    expect(parseMonthIndex('Summary for Nov sprint')).toBe(11);
    expect(parseMonthIndex('No date here')).toBeNull();
  });

  it('splits CSV rows safely with quoted commas', () => {
    expect(splitCsvRow('2026-05-01,Tools,"Figma, Linear bundle",4500,82')).toEqual([
      '2026-05-01',
      'Tools',
      'Figma, Linear bundle',
      '4500',
      '82',
    ]);
  });

  it('parses ICS VEVENT blocks and flags late-night meetings', () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'DTSTART:20260908T213000',
      'SUMMARY:Late Night War Room',
      'DESCRIPTION:Incident fix',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'DTSTART:20260612T100000',
      'SUMMARY:Morning Deep Work',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\n');

    const parsed = parseWorkspaceSources([makeDoc('c1', 'cal.ics', 'calendar', ics)]);
    expect(parsed.calendarEvents.length).toBe(2);
    expect(parsed.calendarEvents[0].lateNight).toBe(true);
    expect(parsed.calendarEvents[1].lateNight).toBe(false);
    expect(parsed.monthly[8].meetings).toBe(1); // Sep
    expect(parsed.monthly[5].meetings).toBe(1); // Jun
  });

  it('aggregates CSV spend totals and excludes [PRIVATE] rows & locked files', () => {
    const csv = [
      'date,category,item,amount_inr,energy_after,note',
      '2026-02-10,Tools,SaaS renewal,10000,50,Unreviewed',
      '2026-02-15,Tools,Analytics,5000,45,Redundant',
      '2026-03-01,Health,Private receipt,99999,20,[PRIVATE] medical',
    ].join('\n');
    const locked = makeDoc('p1', 'secret.md', 'note', '2026-04-01: hidden burnout note', true);

    const parsed = parseWorkspaceSources([makeDoc('e1', 'exp.csv', 'csv', csv), locked]);
    expect(parsed.stats.expenseRows).toBe(2);
    expect(parsed.stats.totalSpend).toBe(15000);
    expect(parsed.categoryTotals.Tools).toBe(15000);
    expect(parsed.stats.privateSources).toBe(1);
    expect(parsed.entries.some((e) => e.text.includes('hidden burnout'))).toBe(false);
  });
});
