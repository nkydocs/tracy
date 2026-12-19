import { describe, expect, it } from 'vitest';
import { buildRedactedStorySnapshot, sanitizeString } from '../src/lib/privacy';
import { createMayaPack, DEFAULT_PRIVACY_RULES } from '../src/data/demoPacks';
import { RedactedItem } from '../src/types';

describe('Privacy Shield redaction engine', () => {
  it('strips [PRIVATE] and #private tagged lines completely', () => {
    const collector: RedactedItem[] = [];
    const r1 = sanitizeString('[PRIVATE] secret note [/PRIVATE]', DEFAULT_PRIVACY_RULES, 'j.md', 's1', 1, collector);
    const r2 = sanitizeString('2026-10-28: #private personal reflection', DEFAULT_PRIVACY_RULES, 'j.md', 's1', 2, collector);
    expect(r1.stripped).toBe(true);
    expect(r1.text).toBe('');
    expect(r2.stripped).toBe(true);
    expect(collector.length).toBe(2);
  });

  it('masks emails and real phone numbers while keeping ISO dates intact', () => {
    const collector: RedactedItem[] = [];
    const line = '2026-01-12: Contact finance@acme.in or +91 98260 55112 for renewal';
    const res = sanitizeString(line, DEFAULT_PRIVACY_RULES, 'notes.md', 's2', 4, collector);
    expect(res.stripped).toBe(true);
    expect(res.text).toContain('2026-01-12');
    expect(res.text).not.toContain('finance@acme.in');
    expect(res.text).not.toContain('+91 98260 55112');
    expect(res.text).toContain('[redacted-email]');
    expect(res.text).toContain('[redacted-phone]');
  });

  it('masks currency amounts only when stripAmounts is enabled', () => {
    const collector: RedactedItem[] = [];
    const off = sanitizeString('Paid ₹18,500 for SaaS', { ...DEFAULT_PRIVACY_RULES, stripAmounts: false }, 'e.csv', 's3', 2, collector);
    const on = sanitizeString('Paid ₹18,500 for SaaS', { ...DEFAULT_PRIVACY_RULES, stripAmounts: true }, 'e.csv', 's3', 2, collector);
    expect(off.text).toContain('₹18,500');
    expect(on.text).toContain('[hidden-amount]');
    expect(on.stripped).toBe(true);
  });

  it('excludes whole private documents from shareable story snapshots', () => {
    const ws = createMayaPack();
    const snap = buildRedactedStorySnapshot(ws);
    expect(snap.stats.sourcesExcluded).toBeGreaterThanOrEqual(1);
    const joined = JSON.stringify(snap.slides);
    expect(joined).not.toContain('cholesterol');
    expect(joined).not.toContain('Dr. Kulkarni');
    expect(joined).not.toContain('finance@fintechx.in');
  });
});
