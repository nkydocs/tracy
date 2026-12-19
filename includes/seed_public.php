<?php
/**
 * Tracy — One-Time Public Showcase Seeder.
 *
 * Ensures a brand-new `https://tracy.hickter.com/` installation is never empty
 * for first-time judges or visitors. Seeds:
 *   - 1 redacted public Year-in-Review Announcement / Story (`/share/tracy-sample-2026`)
 *   - 2 public-safe sample files (`/file/file-calendar-2026`, `/file/file-journal-2026`)
 *   - Public dated events extracted directly from the sample calendar & journal
 *
 * Runs strictly ONCE per database, guarded by `config.publicShowcaseSeeded`.
 * If the owner later disables any seeded file, it stays disabled permanently.
 */
declare(strict_types=1);

/**
 * Seed initial public-safe showcase content when both `shares` and `fileShares`
 * are empty and the one-time guard flag has not been written yet.
 */
function seed_public_showcase_once(?PDO $pdo): void
{
    if (doc_get($pdo, 'config', 'publicShowcaseSeeded')) {
        return;
    }

    // Never overwrite existing user-published content
    if (doc_count($pdo, 'shares') > 0 || doc_count($pdo, 'fileShares') > 0) {
        doc_set($pdo, 'config', 'publicShowcaseSeeded', ['seededAt' => gmdate('c'), 'reason' => 'existing-content'], 'system');
        return;
    }

    $now = gmdate('c');

    // 1. Sample Public Calendar (.ics) — produces clean Events on `/`
    $calContent = implode("\n", [
        'BEGIN:VCALENDAR',
        'PRODID:-//Tracy Sample//Calendar 2026//EN',
        'VERSION:2.0',
        'BEGIN:VEVENT',
        'DTSTART:20260114T093000',
        'SUMMARY:Deep Work — Design System Kit (3h blocked)',
        'END:VEVENT',
        'BEGIN:VEVENT',
        'DTSTART:20260309T220000',
        'SUMMARY:Client Revision Marathon — Scope Creep Spike',
        'END:VEVENT',
        'BEGIN:VEVENT',
        'DTSTART:20260512T103000',
        'SUMMARY:Kickoff — Part-Time Contractor Handoff',
        'END:VEVENT',
        'BEGIN:VEVENT',
        'DTSTART:20260618T170000',
        'SUMMARY:Chitrak Closed Beta Launch (42 users)',
        'END:VEVENT',
        'BEGIN:VEVENT',
        'DTSTART:20260908T210000',
        'SUMMARY:Double Launch War Room (Peak Load Month)',
        'END:VEVENT',
        'BEGIN:VEVENT',
        'DTSTART:20261015T183000',
        'SUMMARY:Hard 6:30 PM Calendar Curtain Activated',
        'END:VEVENT',
        'BEGIN:VEVENT',
        'DTSTART:20261204T100000',
        'SUMMARY:2027 Annual Pricing & Capacity Audit',
        'END:VEVENT',
        'END:VCALENDAR',
    ]);

    doc_set($pdo, 'fileShares', 'file-calendar-2026', [
        'enabled' => true,
        'slug' => 'file-calendar-2026',
        'updatedAt' => $now,
        'file' => [
            'name' => 'calendar-export-2026.ics',
            'kind' => 'calendar',
            'dateRange' => 'Jan–Dec 2026',
            'lineCount' => substr_count($calContent, "\n") + 1,
            'strippedCount' => 0,
            'content' => $calContent,
        ],
    ], 'user');

    // 2. Sample Public Journal (redacted preview proving Privacy Shield works!)
    $jrnContent = implode("\n", [
        '# Journal Notes — 2026 (Public Redacted Excerpt)',
        '2026-01-08: Blocked Tue/Thu mornings for deep design work and shipped the design-system kit.',
        '2026-03-04: Three late nights rewriting scope docs — energy dipped noticeably.',
        '2026-03-19: [private passage removed]',
        '2026-05-12: Turning point — delegated build execution and reclaimed first full weekend offline.',
        '2026-06-18: Launched Chitrak closed beta to 42 designers with 18 upgrade requests.',
        '2026-07-22: [private passage removed]',
        '2026-09-10: Peak burnout spike from double-booking client launch and product migration.',
        '2026-10-15: Hard 6:30 PM calendar curtain lifted focus and cut meeting load.',
        '2026-10-28: [private passage removed]',
        '2026-12-14: Entering 2027 calmer, narrower, and evidence-backed.',
    ]);

    doc_set($pdo, 'fileShares', 'file-journal-2026', [
        'enabled' => true,
        'slug' => 'file-journal-2026',
        'updatedAt' => $now,
        'file' => [
            'name' => 'journal-notes-2026.md',
            'kind' => 'journal',
            'dateRange' => 'Jan–Dec 2026',
            'lineCount' => substr_count($jrnContent, "\n") + 1,
            'strippedCount' => 3,
            'content' => $jrnContent,
        ],
    ], 'user');

    // 3. Sample Public Announcement / Story (`/share/tracy-sample-2026`)
    $slides = [
        [
            'id' => 'seed-s1',
            'kicker' => '2026 Public Year in Review',
            'headline' => 'Built Better After Saying No',
            'body' => 'Delegating execution in May and setting a 6:30 PM calendar curtain turned late-night burnout into calm momentum.',
            'stat' => '42',
            'statLabel' => 'Beta users',
            'accent' => 'terra',
            'citations' => [],
        ],
        [
            'id' => 'seed-s2',
            'kicker' => 'Pattern Discovered',
            'headline' => 'Late Syncs Tracked Stress Spikes',
            'body' => 'Every month with late-night client calls overlapped with scope rework and lower energy.',
            'stat' => 'Sep',
            'statLabel' => 'Drain peak',
            'accent' => 'blind',
            'citations' => [],
        ],
        [
            'id' => 'seed-s3',
            'kicker' => 'Turning Point',
            'headline' => 'Delegation Unlocked Shipping',
            'body' => 'Handing off implementation in May unlocked the closed beta launch with 18 inbound paid requests.',
            'stat' => 'May',
            'statLabel' => 'Pivot month',
            'accent' => 'turn',
            'citations' => [],
        ],
        [
            'id' => 'seed-s4',
            'kicker' => 'Honest Privacy Shield',
            'headline' => 'Private Stayed 100% Hidden',
            'body' => '3 sensitive journal lines and 1 locked private health document were stripped before publishing this public story.',
            'stat' => '3',
            'statLabel' => 'Lines stripped',
            'accent' => 'pattern',
            'citations' => [],
            'honestCaveat' => 'November 2026 has sparse logs and is flagged as thin evidence.',
        ],
    ];

    doc_set($pdo, 'shares', 'tracy-sample-2026', [
        'publishedAt' => $now,
        'snapshot' => [
            'slug' => 'tracy-sample-2026',
            'title' => '2026 Honest Year-in-Review (Sample)',
            'subtitle' => 'Public-safe reflection with 3 private lines and 1 locked document stripped automatically.',
            'year' => '2026',
            'personaName' => 'Tracy Demo Showcase',
            'currency' => '₹',
            'generatedAt' => $now,
            'engine' => 'Tracy Privacy Shield',
            'slides' => $slides,
            'strippedCount' => 3,
            'strippedItems' => [],
            'stats' => [
                'sourcesUsed' => 5,
                'sourcesExcluded' => 1,
                'citationsCount' => 7,
                'thinAreasCount' => 1,
                'pushbacksCount' => 0,
            ],
        ],
    ], 'user');

    doc_set($pdo, 'config', 'publicShowcaseSeeded', ['seededAt' => $now], 'system');
}
