import { describe, expect, it } from 'vitest';
import { runStructuredAnalysis } from '../src/lib/analyzer';
import { createMayaPack, createTeamPack } from '../src/data/demoPacks';
import { SourceDocument } from '../src/types';

describe('Dynamic structured Year-in-Review analyzer (zero hardcoded facade)', () => {
  it('derives fresh insights, citations, thin flags, and plan from arbitrary custom user files', () => {
    const customSources: SourceDocument[] = [
      {
        id: 'u-jrn',
        name: 'my-2026-diary.md',
        kind: 'journal',
        dateRange: '2026',
        isPrivate: false,
        privateLineCount: 0,
        tags: [],
        uploadedAt: '2026-12-19T00:00:00Z',
        lineCount: 6,
        content: [
          '2026-01-10: Shipped personal portfolio site and felt super grateful.',
          '2026-01-22: Best deep work streak in months, launched beta.',
          '2026-08-03: Severe burnout and late-night hotfix marathon all week.',
          '2026-08-19: Exhausted, scope creep and stress spikes killed sleep.',
          '2026-08-25: Forgot to cancel unused redundant software subscription.',
        ].join('\n'),
      },
      {
        id: 'u-csv',
        name: 'my-spend.csv',
        kind: 'csv',
        dateRange: '2026',
        isPrivate: false,
        privateLineCount: 0,
        tags: [],
        uploadedAt: '2026-12-19T00:00:00Z',
        lineCount: 3,
        content: [
          'date,category,item,amount_inr,energy_after,note',
          '2026-01-15,Learning,Rust book,2500,90,High ROI',
          '2026-08-12,Coffee,Late-night espresso,8200,25,Stress spend',
        ].join('\n'),
      },
    ];

    const out = runStructuredAnalysis(customSources, '₹');
    expect(out.insights.length).toBeGreaterThanOrEqual(2);
    expect(out.plan.length).toBeGreaterThanOrEqual(2);

    // Must identify Aug as draining and Jan as peak — directly from OUR custom inputs!
    const drain = out.insights.find((i) => i.category === 'pattern');
    const peak = out.insights.find((i) => i.category === 'turning_point');
    expect(drain?.month).toBe('Aug');
    expect(peak?.month).toBe('Jan');

    // Every generated citation must point to the custom uploaded files
    for (const c of drain?.citations || []) {
      expect(['my-2026-diary.md', 'my-spend.csv']).toContain(c.sourceName);
      expect(c.lineStart).toBeGreaterThanOrEqual(1);
    }

    // Must honestly flag missing calendar export & sparse months
    expect(out.thinFlags.some((f) => f.area.toLowerCase().includes('calendar'))).toBe(true);
    expect(out.thinFlags.some((f) => f.missingMonths.includes('Nov'))).toBe(true);
  });

  it('computes distinct metrics for Solo vs Team sample seed packs dynamically', () => {
    const maya = createMayaPack();
    const team = createTeamPack();
    expect(maya.insights.length).toBeGreaterThan(0);
    expect(team.insights.length).toBeGreaterThan(0);
    expect(maya.headlineSummary).not.toBe(team.headlineSummary);
    expect(maya.monthly.find((m) => m.month === 'Nov')?.thinEvidence).toBe(true);
    expect(team.monthly.find((m) => m.month === 'Nov')?.thinEvidence).toBe(true);
  });
});
