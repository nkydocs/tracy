import {
  Insight,
  MonthlyMetric,
  PlanItem,
  PrivacyRules,
  SourceDocument,
  ThinEvidenceFlag,
  WorkspaceState,
} from '../types';

export const DEFAULT_PRIVACY_RULES: PrivacyRules = {
  stripPrivateTags: true,
  stripWholePrivateDocs: true,
  stripEmails: true,
  stripPhones: true,
  stripAmounts: false,
  customTerms: ['therapy', 'salary', 'medical', 'password'],
};

const MAYA_JOURNAL = `# Journal Notes — 2026 (Maya Deshmukh)
2026-01-08: Started the year with quiet confidence. Blocked Tue/Thu mornings for deep design work and finally shipped the design-system kit.
2026-01-24: Turned down a rushed retainer pitch. Feels liberating to protect creative energy.
2026-02-11: Landed the FintechX redesign — huge milestone, though I quietly agreed to "just a few extra Slack check-ins" every night.
2026-03-04: Three late nights in a row rewriting scope docs. Energy dipping hard; coffee count is getting embarrassing.
2026-03-19: [PRIVATE] Medical follow-up with Dr. Kulkarni at +91 98260 55112 — blood pressure elevated from sleep debt, advised two screen-free evenings a week. [/PRIVATE]
2026-04-02: Spring slump hit right after Q1 invoices. I keep saying yes to urgent "quick calls" that eat my mornings.
2026-04-16: Realized I haven't touched my own indie product (Chitrak) in 5 weeks. Client revenue feels safe, building feels scary.
2026-05-12: Huge turning point: hired Ankit part-time for Webflow builds and dropped two low-fit maintenance clients. First full weekend offline since February!
2026-05-29: Energy bounced back sharply. Wrote the first Chitrak beta spec in a single Saturday morning cafe session in Raipur.
2026-06-18: Launched Chitrak closed beta to 42 designers. Zero paid ads, 18 replies asking to pay. Best creative week of the year.
2026-07-07: July started strong, then took on a chaotic enterprise workshop alongside Chitrak support. Context switching wiped out focus.
2026-07-22: [PRIVATE] Salary/retainer negotiation email with finance@fintechx.in — uncomfortable asking for 35% bump, settled at 18% instead. [/PRIVATE]
2026-08-14: Took 6 days off with family in Bastar — barely opened Notion. Felt guilty on day 1, deeply grateful by day 4.
2026-08-29: August looks calm on paper, yet I still logged 4 emergency laptop sessions during travel because I didn't set an auto-responder.
2026-09-10: September burnout spike. Double-booked client launch + Chitrak v1.2 migration. Two days of brain fog and zero exercise.
2026-09-24: Honestly wrote in my notebook: "Every time I rescue someone else's deadline, my own roadmap pays the interest."
2026-10-15: Put a hard 6:30 PM calendar curtain in place and hired a fractional QA tester. Shipped faster with 30% fewer meetings.
2026-10-28: #private Personal note: reconciled with Aarav after a tense month — realized work stress was spilling into dinner conversations.
2026-11-19: Busy sprint, too tired to write weekly notes. Just quick bullet: keep the Thursday no-meeting rule.
2026-12-06: Looking back, handing off implementation unlocked the best 3 months of output. Still avoid pricing conversations until the last second.
2026-12-14: Ready for 2027 to be smaller, sharper, and calmer — not just busier.`;

const MAYA_CALENDAR = `BEGIN:VCALENDAR
PRODID:-//Tracy Sample//Calendar 2026//EN
VERSION:2.0
BEGIN:VEVENT
DTSTART:20260114T093000
SUMMARY:Deep Work — Design System Kit (3h blocked)
DESCRIPTION:Protected morning focus block
END:VEVENT
BEGIN:VEVENT
DTSTART:20260218T213000
SUMMARY:FintechX Emergency Slack Sync (Late Night)
DESCRIPTION:Scope expanded to mobile onboarding
END:VEVENT
BEGIN:VEVENT
DTSTART:20260309T220000
SUMMARY:Client Revision Marathon — Deck v9
DESCRIPTION:Third late meeting this week
END:VEVENT
BEGIN:VEVENT
DTSTART:20260408T100000
SUMMARY:Quick Sync: Prospect Discovery (became 75m)
DESCRIPTION:Displaced Chitrak build block
END:VEVENT
BEGIN:VEVENT
DTSTART:20260422T110000
SUMMARY:CANCELED — Indie Product Build Block
DESCRIPTION:Replaced by client status call
END:VEVENT
BEGIN:VEVENT
DTSTART:20260512T103000
SUMMARY:Kickoff — Ankit Part-Time Webflow Contractor
DESCRIPTION:Delegated 12 hrs/week of build execution
END:VEVENT
BEGIN:VEVENT
DTSTART:20260618T170000
SUMMARY:Chitrak Closed Beta Launch Call (42 users)
DESCRIPTION:18 inbound upgrade requests
END:VEVENT
BEGIN:VEVENT
DTSTART:20260715T203000
SUMMARY:Enterprise Workshop Prep (Night Call)
DESCRIPTION:Overlap with Chitrak bug triage
END:VEVENT
BEGIN:VEVENT
DTSTART:20260814T080000
SUMMARY:Family Trip — Bastar (OOO)
DESCRIPTION:4 laptop check-ins logged during trip
END:VEVENT
BEGIN:VEVENT
DTSTART:20260908T210000
SUMMARY:Double Launch War Room (Client + v1.2)
DESCRIPTION:Peak meeting density: 27 meetings/month
END:VEVENT
BEGIN:VEVENT
DTSTART:20261015T183000
SUMMARY:RECURRING — Hard 6:30 PM Calendar Curtain
DESCRIPTION:Auto-declines meetings past 6:30 PM
END:VEVENT
BEGIN:VEVENT
DTSTART:20261204T100000
SUMMARY:2027 Annual Pricing & Capacity Audit
DESCRIPTION:Prep before Q1 renewals
END:VEVENT
END:VCALENDAR`;

const MAYA_EXPENSES = `date,category,item,amount_inr,energy_after,note
2026-01-12,Learning,Typography & Systems Course,6500,88,High ROI — reused templates all year
2026-02-20,Tools,SaaS Stack (unreviewed renewals),14800,52,3 overlapping prototyping tools left active
2026-03-07,Food/Stress,Late-night delivery & espresso,9400,34,Spike during March scope creep
2026-03-22,Health,Physiotherapy & blood work,4200,45,[PRIVATE] medical receipt
2026-04-11,Tools,Unused webinar/plugin bundle,7900,38,Impulse buy during slump
2026-05-14,Delegation,Ankit Webflow Sprint #1,28000,91,Best rupee spent in Q2 — freed 22 hrs
2026-06-19,Product,Chitrak beta hosting & domain,5200,94,Directly enabled 18 paying leads
2026-07-18,Food/Stress,Takeout during workshop week,11200,39,No home-cooked meals Mon-Thu
2026-08-15,Family,Bastar trip lodging & fuel,24500,86,Planned family break
2026-09-11,Food/Stress,Late-night coffee & cab surge,12900,26,Worst energy month of 2026
2026-09-19,Tools,Redundant analytics subscription,18500,31,Auto-renewed annual plan I forgot to cancel
2026-10-16,Delegation,Fractional QA Tester,19000,84,Cut regression bugs by 60%
2026-12-03,Learning,Annual Retreat Workshop,8800,89,Clarified 2027 narrow focus`;

const MAYA_PROJECTS = `date,project,milestone,status,hours,blocker
2026-01-15,Design System Kit,v1.0 released,shipped,32,None
2026-02-25,FintechX Redesign,Discovery & wireframes,shipped,58,Unclear stakeholder sign-off
2026-03-18,FintechX Redesign,Scope round 4 rework,delayed,71,Unbounded Slack feedback
2026-04-20,Chitrak Indie App,Alpha stalled,paused,4,Client calls displaced morning blocks
2026-05-28,Chitrak Indie App,Beta spec & flow complete,shipped,26,Unlocked by contractor handoff
2026-06-21,Chitrak Indie App,Closed beta (42 users),shipped,38,None — 18 paid requests
2026-07-26,Enterprise Workshop,Slide deck & audit,shipped,54,Split focus with beta support
2026-09-12,Chitrak v1.2,DB migration hotfix,incident,63,Double-booked with client launch
2026-10-22,Chitrak v1.3,Onboarding polish & billing,shipped,29,QA tester caught 9 bugs early
2026-12-10,Chitrak v1.4,Annual roadmap release,shipped,24,None`;

const MAYA_RETROS = `# Quarterly Retrospectives — 2026

## Q1 Retro (2026-03-31)
Wins: Landed FintechX; shipped Design System Kit cleanly.
Drains: Three late-night weeks in March. Too many ad-hoc calls creeping into Tue/Thu mornings.
Lesson: Verbal agreements without written scope turn into rework.

## Q2 Retro (2026-06-30)
Wins: Hiring Ankit in May completely flipped velocity. Chitrak hit closed beta with real demand.
Drains: Still avoided pushing back on discounted retainer pricing.
Lesson: Delegation isn't a luxury — it's what bought back my own product.

## Q3 Retro (2026-09-30)
Wins: Took family break in Bastar (though laptop crept in).
Drains: September was brutal — highest stress spend, worst sleep, double-booked launch.
Lesson: Auto-renewed SaaS and unscheduled client urgencies quietly tax both cash and focus.

## Q4 Retro (2026-12-15)
Wins: 6:30 PM curtain held 85% of weeks since Oct 15. Fractional QA made releases boring (in a good way).
Missing data warning: Almost zero journal or expense rows captured during November 2026 — reflection on Nov is incomplete.`;

const MAYA_PRIVATE_NOTES = `# Private Financial & Health Log — 2026
[PRIVATE]
2026-03-20: Annual health checkup notes — cholesterol borderline, doctor suggested consistent cardio 3x/week and cutting caffeine after 3 PM.
2026-06-30: Personal tax savings transfer and emergency fund target: keep 8 months runway before leaving retainers.
2026-10-02: Personal therapy reflection — learned I equate "saying no" with letting people down, leading to over-promising timelines.
[/PRIVATE]`;

const MAYA_MONTHLY: MonthlyMetric[] = [
  { month: 'Jan', monthIndex: 1, energy: 80, load: 42, spend: 19500, meetings: 10, shipped: 2, sourceCount: 4, thinEvidence: false, highlight: 'Protected deep-work blocks' },
  { month: 'Feb', monthIndex: 2, energy: 68, load: 62, spend: 22400, meetings: 16, shipped: 1, sourceCount: 4, thinEvidence: false, highlight: 'FintechX landed' },
  { month: 'Mar', monthIndex: 3, energy: 36, load: 88, spend: 28900, meetings: 24, shipped: 1, sourceCount: 5, thinEvidence: false, highlight: 'Scope creep & late nights' },
  { month: 'Apr', monthIndex: 4, energy: 44, load: 74, spend: 16800, meetings: 21, shipped: 0, sourceCount: 4, thinEvidence: false, highlight: 'Indie app stalled' },
  { month: 'May', monthIndex: 5, energy: 78, load: 54, spend: 36200, meetings: 13, shipped: 2, sourceCount: 4, thinEvidence: false, highlight: 'Turning point: hired Ankit' },
  { month: 'Jun', monthIndex: 6, energy: 90, load: 58, spend: 14900, meetings: 12, shipped: 2, sourceCount: 4, thinEvidence: false, highlight: 'Chitrak closed beta' },
  { month: 'Jul', monthIndex: 7, energy: 50, load: 79, spend: 23600, meetings: 20, shipped: 1, sourceCount: 4, thinEvidence: false, highlight: 'Context-switch drag' },
  { month: 'Aug', monthIndex: 8, energy: 71, load: 48, spend: 29500, meetings: 11, shipped: 0, sourceCount: 3, thinEvidence: false, highlight: 'Bastar family break' },
  { month: 'Sep', monthIndex: 9, energy: 28, load: 94, spend: 41200, meetings: 27, shipped: 1, sourceCount: 5, thinEvidence: false, highlight: 'Peak burnout & incident' },
  { month: 'Oct', monthIndex: 10, energy: 82, load: 52, spend: 26800, meetings: 14, shipped: 2, sourceCount: 4, thinEvidence: false, highlight: '6:30 PM curtain held' },
  { month: 'Nov', monthIndex: 11, energy: 62, load: 55, spend: 0, meetings: 0, shipped: 0, sourceCount: 1, thinEvidence: true, highlight: 'Thin evidence (1 note)' },
  { month: 'Dec', monthIndex: 12, energy: 84, load: 46, spend: 18400, meetings: 11, shipped: 2, sourceCount: 4, thinEvidence: false, highlight: 'Sharp & calm finish' },
];

const MAYA_INSIGHTS: Insight[] = [
  {
    id: 'ins-p1',
    category: 'pattern',
    title: 'After-hours meetings directly track your stress-spend spikes',
    claim: 'Whenever monthly meetings crossed 20 (March, July, September), late-night delivery & coffee spend jumped 2.1× and shipped milestones stalled or regressed.',
    honestNote: 'Consistent across 3 separate quarters, linking calendar timestamps directly with expense rows.',
    month: 'Mar / Jul / Sep',
    strength: 'strong',
    confidence: 92,
    pushbackStatus: 'none',
    citations: [
      { id: 'c1', sourceId: 'src-cal', sourceName: 'calendar-export-2026.ics', lineStart: 15, lineEnd: 18, date: '2026-03-09', quote: 'Client Revision Marathon — Deck v9 (22:00) · Third late meeting this week' },
      { id: 'c2', sourceId: 'src-exp', sourceName: 'expenses-activity-2026.csv', lineStart: 4, lineEnd: 4, date: '2026-03-07', quote: 'Food/Stress, Late-night delivery & espresso, ₹9,400, energy_after=34' },
      { id: 'c3', sourceId: 'src-exp', sourceName: 'expenses-activity-2026.csv', lineStart: 11, lineEnd: 11, date: '2026-09-11', quote: 'Food/Stress, Late-night coffee & cab surge, ₹12,900, energy_after=26' },
      { id: 'c4', sourceId: 'src-cal', sourceName: 'calendar-export-2026.ics', lineStart: 47, lineEnd: 50, date: '2026-09-08', quote: 'Double Launch War Room (21:00) · Peak meeting density: 27 meetings/month' },
    ],
  },
  {
    id: 'ins-p2',
    category: 'pattern',
    title: 'Your morning deep-work blocks only survive when delegated capacity exists',
    claim: 'Indie product progress stalled whenever you solo-carried client implementation (Apr), then surged immediately after bringing in Ankit and a fractional QA tester (May–Jun, Oct).',
    honestNote: 'Backed by project hours, calendar cancellations, and two quarterly retrospectives.',
    month: 'Apr → Jun, Oct',
    strength: 'strong',
    confidence: 89,
    pushbackStatus: 'none',
    citations: [
      { id: 'c5', sourceId: 'src-cal', sourceName: 'calendar-export-2026.ics', lineStart: 23, lineEnd: 26, date: '2026-04-22', quote: 'CANCELED — Indie Product Build Block · Replaced by client status call' },
      { id: 'c6', sourceId: 'src-proj', sourceName: 'project-log-2026.csv', lineStart: 6, lineEnd: 7, date: '2026-05-28', quote: 'Chitrak Beta spec shipped (26h) · Unlocked by contractor handoff' },
      { id: 'c7', sourceId: 'src-exp', sourceName: 'expenses-activity-2026.csv', lineStart: 13, lineEnd: 13, date: '2026-10-16', quote: 'Delegation, Fractional QA Tester, ₹19,000, energy_after=84 · Cut regression bugs 60%' },
    ],
  },
  {
    id: 'ins-t1',
    category: 'turning_point',
    title: 'Hiring Ankit in May unlocked your highest-energy creative stretch',
    claim: 'May 12 was the hinge of your year: shifting ₹28,000/sprint into Webflow delegation ended 3 months of exhaustion and led to Chitrak’s 42-user beta with 18 inbound paid requests.',
    honestNote: 'Clear before/after step change across energy (+42 pts), meetings (-41%), and product output.',
    month: 'May',
    strength: 'strong',
    confidence: 94,
    pushbackStatus: 'none',
    citations: [
      { id: 'c8', sourceId: 'src-jrn', sourceName: 'journal-notes-2026.md', lineStart: 9, lineEnd: 9, date: '2026-05-12', quote: 'Hired Ankit part-time for Webflow builds and dropped two low-fit maintenance clients. First full weekend offline!' },
      { id: 'c9', sourceId: 'src-jrn', sourceName: 'journal-notes-2026.md', lineStart: 11, lineEnd: 11, date: '2026-06-18', quote: 'Launched Chitrak closed beta to 42 designers. Zero paid ads, 18 replies asking to pay.' },
      { id: 'c10', sourceId: 'src-ret', sourceName: 'q1-q4-retrospectives.txt', lineStart: 10, lineEnd: 11, date: '2026-06-30', quote: 'Hiring Ankit in May completely flipped velocity. Delegation bought back my own product.' },
    ],
  },
  {
    id: 'ins-t2',
    category: 'turning_point',
    title: 'The October 15 6:30 PM calendar curtain rescued Q4 momentum',
    claim: 'Adding a hard recurring evening cutoff correlated with an immediate rebound from September’s 28/100 energy trough to 82/100 in October while shipping faster.',
    honestNote: 'Strong immediate signal in Oct/Dec, though November lacks enough logged rows to prove continuity.',
    month: 'Oct',
    strength: 'moderate',
    confidence: 76,
    pushbackStatus: 'none',
    citations: [
      { id: 'c11', sourceId: 'src-cal', sourceName: 'calendar-export-2026.ics', lineStart: 51, lineEnd: 54, date: '2026-10-15', quote: 'RECURRING — Hard 6:30 PM Calendar Curtain · Auto-declines meetings past 6:30 PM' },
      { id: 'c12', sourceId: 'src-ret', sourceName: 'q1-q4-retrospectives.txt', lineStart: 20, lineEnd: 21, date: '2026-12-15', quote: '6:30 PM curtain held 85% of weeks since Oct 15. Fractional QA made releases boring.' },
    ],
  },
  {
    id: 'ins-b1',
    category: 'blind_spot',
    title: 'You call "quick calls" harmless — yet they repeatedly cannibalized your roadmap',
    claim: 'You wrote about wanting indie ownership, but agreed to unscheduled client syncs and postponed pricing pushbacks twice, costing ~5 weeks of Chitrak momentum.',
    honestNote: 'Stated priority ("own product + calm pace") conflicts with recorded calendar and journal concessions.',
    month: 'Apr / Jul',
    strength: 'strong',
    confidence: 87,
    pushbackStatus: 'none',
    citations: [
      { id: 'c13', sourceId: 'src-jrn', sourceName: 'journal-notes-2026.md', lineStart: 7, lineEnd: 8, date: '2026-04-02', quote: 'I keep saying yes to urgent "quick calls" that eat my mornings. Haven’t touched Chitrak in 5 weeks.' },
      { id: 'c14', sourceId: 'src-jrn', sourceName: 'journal-notes-2026.md', lineStart: 17, lineEnd: 17, date: '2026-09-24', quote: 'Every time I rescue someone else’s deadline, my own roadmap pays the interest.' },
      { id: 'c15', sourceId: 'src-jrn', sourceName: 'journal-notes-2026.md', lineStart: 21, lineEnd: 21, date: '2026-12-06', quote: 'Still avoid pricing conversations until the last second.' },
    ],
  },
  {
    id: 'ins-b2',
    category: 'blind_spot',
    title: 'Unchecked SaaS auto-renewals quietly drained ₹41,200+ in low-leverage tools',
    claim: 'Forgotten prototyping and analytics subscriptions renewed during high-stress months — nearly equal to 1.5 sprints of high-ROI contractor delegation.',
    honestNote: 'Only visible in expenses CSV; never mentioned once in your journals until Q3 retro.',
    month: 'Feb / Apr / Sep',
    strength: 'thin',
    confidence: 62,
    pushbackStatus: 'none',
    citations: [
      { id: 'c16', sourceId: 'src-exp', sourceName: 'expenses-activity-2026.csv', lineStart: 3, lineEnd: 3, date: '2026-02-20', quote: 'Tools, SaaS Stack (unreviewed renewals), ₹14,800 · 3 overlapping prototyping tools' },
      { id: 'c17', sourceId: 'src-exp', sourceName: 'expenses-activity-2026.csv', lineStart: 12, lineEnd: 12, date: '2026-09-19', quote: 'Tools, Redundant analytics subscription, ₹18,500 · Auto-renewed annual plan' },
    ],
  },
];

const MAYA_THIN: ThinEvidenceFlag[] = [
  {
    id: 'thin-nov',
    area: 'November 2026 gap',
    reason: 'Only 1 brief journal bullet exists for November — zero calendar, expense, or project CSV rows were logged.',
    missingMonths: ['Nov'],
    suggestedUpload: 'Upload November bank/card CSV or calendar export before locking Q4 conclusions.',
  },
  {
    id: 'thin-rev',
    area: 'Client profitability vs hours',
    reason: 'You logged expenses and project hours, but no invoice revenue CSV — so margin-per-hour blind spots cannot be quantified yet.',
    missingMonths: ['Jan–Dec'],
    suggestedUpload: 'Add invoices-2026.csv (date, client, amount, status) for true ROI analysis.',
  },
  {
    id: 'thin-rest',
    area: 'Rest & recovery habits',
    reason: 'Sleep/exercise mentions appear only during burnout weeks; healthy-week baselines are under-sampled.',
    missingMonths: ['Jan', 'Feb', 'Jun', 'Oct'],
    suggestedUpload: 'Optional habit tracker CSV or Apple Health / Garmin summary.',
  },
];

const MAYA_PLAN: PlanItem[] = [
  {
    id: 'plan-1',
    quarter: 'Q1',
    title: 'Cap client calls to 14/month & ban unscheduled "quick syncs"',
    rationale: 'Directly counters the pattern where >20 monthly meetings triggered late-night delivery spend and stalled Chitrak.',
    metric: '≤ 14 client meetings/mo + 0 calls after 6:30 PM',
    type: 'guardrail',
    feasibility: 88,
    status: 'active',
    linkedInsightIds: ['ins-p1', 'ins-b1'],
    citationIds: ['c1', 'c4', 'c11'],
  },
  {
    id: 'plan-2',
    quarter: 'Q1',
    title: 'Cancel overlapping SaaS & run a 20-minute monthly renewal audit',
    rationale: 'Reclaims ~₹33,000+/yr of silent renewal bleed and redirects it straight into high-ROI QA/delegation.',
    metric: 'Trim tool stack by ₹2,500+/mo before Jan 31',
    type: 'stop',
    feasibility: 94,
    status: 'planned',
    linkedInsightIds: ['ins-b2'],
    citationIds: ['c16', 'c17'],
  },
  {
    id: 'plan-3',
    quarter: 'Q2',
    title: 'Lock in Ankit + fractional QA on a predictable monthly cadence',
    rationale: 'Replicates the May turning point that delivered your highest energy (90/100) and cleanest releases.',
    metric: 'Delegate 100% of routine Webflow + pre-release QA',
    type: 'keep',
    feasibility: 84,
    status: 'planned',
    linkedInsightIds: ['ins-p2', 'ins-t1'],
    citationIds: ['c6', 'c7', 'c8'],
  },
  {
    id: 'plan-4',
    quarter: 'Q2',
    title: 'Script every renewal/pricing ask 14 days early',
    rationale: 'Addresses your admitted blind spot of delaying pricing conversations until you lose leverage.',
    metric: 'Send written rate card 2 weeks before every renewal',
    type: 'experiment',
    feasibility: 78,
    status: 'planned',
    linkedInsightIds: ['ins-b1'],
    citationIds: ['c15'],
  },
  {
    id: 'plan-5',
    quarter: 'Q3',
    title: 'One-sentence OOO rule for family breaks (laptop stays zipped)',
    rationale: 'In August you took a 6-day trip yet still logged 4 laptop sessions because no auto-responder was set.',
    metric: '0 client Slack checks during planned PTO',
    type: 'guardrail',
    feasibility: 81,
    status: 'planned',
    linkedInsightIds: ['ins-b1'],
    citationIds: ['c13'],
  },
  {
    id: 'plan-6',
    quarter: 'Q4',
    title: 'Close the November blind spot with 5-minute monthly log check-ins',
    rationale: 'Prevents end-of-year reflection from having thin-evidence gaps like November 2026.',
    metric: '12/12 months with ≥1 retro note + expense CSV row',
    type: 'experiment',
    feasibility: 90,
    status: 'planned',
    linkedInsightIds: [],
    citationIds: ['c12'],
  },
];

function makeSource(
  id: string,
  name: string,
  kind: SourceDocument['kind'],
  content: string,
  dateRange: string,
  isPrivate: boolean,
  tags: string[],
  summary: string
): SourceDocument {
  const lines = content.split('\n');
  let privateLineCount = 0;
  let inBlock = false;
  for (const line of lines) {
    if (line.includes('[PRIVATE]')) inBlock = true;
    if (inBlock || /#private/i.test(line)) privateLineCount++;
    if (line.includes('[/PRIVATE]')) inBlock = false;
  }
  return {
    id,
    name,
    kind,
    content,
    lineCount: lines.length,
    dateRange,
    isPrivate,
    privateLineCount: isPrivate ? lines.length : privateLineCount,
    tags,
    uploadedAt: '2026-12-18T10:30:00Z',
    summary,
  };
}

export function createMayaPack(): WorkspaceState {
  return {
    id: 'ws-maya-2026',
    packId: 'solo_maya',
    personaName: 'Maya Deshmukh',
    personaRole: 'Independent Designer & Founder',
    year: '2026',
    currency: '₹',
    engine: 'local',
    engineLabel: 'Citation Engine · Ready for Gemini Live',
    lastAnalyzedAt: '2026-12-19T05:30:00Z',
    headlineSummary:
      'You built your most exciting product yet — but only after stopping yourself from rescuing every client deadline.',
    honestCaveat:
      'Strong evidence across 10 months (29 citations). November 2026 has only 1 brief note, and invoice revenue CSV is missing — flagged openly below.',
    sources: [
      makeSource('src-jrn', 'journal-notes-2026.md', 'journal', MAYA_JOURNAL, 'Jan–Dec 2026', false, ['personal', 'energy', 'has-private'], '21 dated reflections including 3 private lines flagged for redaction.'),
      makeSource('src-cal', 'calendar-export-2026.ics', 'calendar', MAYA_CALENDAR, 'Jan–Dec 2026', false, ['meetings', 'boundaries'], 'Key deep-work, late-night client sync, OOO, and cutoff events.'),
      makeSource('src-exp', 'expenses-activity-2026.csv', 'csv', MAYA_EXPENSES, 'Jan–Dec 2026', false, ['spend', 'energy', 'has-private'], '13 expense/delegation entries with post-event energy ratings.'),
      makeSource('src-proj', 'project-log-2026.csv', 'project_log', MAYA_PROJECTS, 'Jan–Dec 2026', false, ['shipping', 'blockers'], '10 shipped, delayed, paused, and incident milestones.'),
      makeSource('src-ret', 'q1-q4-retrospectives.txt', 'retro', MAYA_RETROS, 'Q1–Q4 2026', false, ['retros', 'lessons'], 'Quarterly self-retrospectives noting the thin November gap.'),
      makeSource('src-priv', 'private-health-finance.md', 'note', MAYA_PRIVATE_NOTES, 'Mar–Oct 2026', true, ['private', 'excluded-from-share'], 'Whole document locked Private — 100% stripped from public Story.'),
    ],
    insights: MAYA_INSIGHTS,
    monthly: MAYA_MONTHLY,
    thinFlags: MAYA_THIN,
    messages: [
      {
        id: 'msg-welcome',
        role: 'assistant',
        text: 'I read all 6 files (154+ lines, including 1 private locked doc kept out of your shareable Story). Ask anything about your year — like **"Which months drained me most, and why?"** — or push back on any insight if I misread the context.',
        createdAt: '2026-12-19T05:31:00Z',
        engine: 'Tracy Citation Engine',
      },
    ],
    plan: MAYA_PLAN,
    privacyRules: { ...DEFAULT_PRIVACY_RULES },
    publishedShare: null,
  };
}

// Second pack: Team retrospective pack (Kaveri Studio)
const TEAM_RETROS = `# Kaveri Studio — 2026 Team Retrospectives (6-person crew)
2026-01-29: Shipped Client Portal v2 on schedule. Daily standups stayed under 12 mins.
2026-02-26: Added 2 new enterprise accounts without adding QA buffer. Rework doubled in Week 3.
2026-03-27: Burnout alert: 4 team members logged weekend hotfixes. We skipped retro in late March.
2026-04-30: Turning point — adopted "No-Deploy Fridays" and 2-week cooldown cycles. Morale lifted immediately.
2026-05-28: First incident-free month since January! Team shipped 3 smaller bets instead of 1 giant launch.
2026-06-25: [PRIVATE] Comp review note: Riya flagged pay-band gap for senior frontend; HR to revise bands privately with founder@kaveri.studio. [/PRIVATE]
2026-07-30: Scope creep crept back during monsoon hackathon rush. Two designers felt unheard in kickoff.
2026-08-27: Introduced written RFCs before coding. Debate time dropped, PR clarity surged.
2026-09-25: Onboarded junior dev Devika; mentorship slowed velocity 15% temporarily but reduced bus factor.
2026-10-30: Best sprint velocity of 2026! Zero weekend deploys for 90 consecutive days.
2026-12-12: Note: November retro doc was lost in Slack migration — evidence for Nov is thin.`;

const TEAM_METRICS_CSV = `date,category,item,amount_inr,energy_after,note
2026-01-18,Infra,Cloud staging cluster,24000,82,Clean utilization
2026-03-21,Overtime,Weekend pizza & incident cabs,16500,29,4 weekend hotfixes
2026-04-19,Process,QA automation license,18000,85,Saved 14 hrs/sprint
2026-05-22,Offsite,Raipur lunch & cooldown demo,11000,90,High morale spike
2026-07-24,Overtime,Late sprint dinners,14200,41,Hackathon scope spill
2026-08-15,Tools,Unused design seats (x3),21000,45,Idle licenses not canceled
2026-10-18,Learning,RFC & Testing workshop,15000,88,Direct boost to Q4 quality`;

export function createTeamPack(): WorkspaceState {
  return {
    id: 'ws-team-2026',
    packId: 'team_raipur',
    personaName: 'Kaveri Studio Crew',
    personaRole: '6-Person Product Engineering Team',
    year: '2026',
    currency: '₹',
    engine: 'local',
    engineLabel: 'Citation Engine · Ready for Gemini Live',
    lastAnalyzedAt: '2026-12-19T05:30:00Z',
    headlineSummary:
      'Small cooldown cycles and No-Deploy Fridays cut weekend incidents to zero — yet idle seats and skipped kickoffs quietly leaked momentum.',
    honestCaveat:
      'Built from team retros & ops CSV. November retro was lost in a Slack migration, so Q4 continuity is explicitly flagged as thin evidence.',
    sources: [
      makeSource('tsrc-ret', 'kaveri-team-retros-2026.md', 'retro', TEAM_RETROS, 'Jan–Dec 2026', false, ['team', 'retros', 'has-private'], 'Monthly team retrospectives including 1 private HR note.'),
      makeSource('tsrc-csv', 'ops-expenses-2026.csv', 'csv', TEAM_METRICS_CSV, 'Jan–Oct 2026', false, ['ops', 'spend'], 'Cloud, overtime, QA automation, and idle SaaS spend.'),
    ],
    insights: [
      {
        id: 'tins-1',
        category: 'turning_point',
        title: 'No-Deploy Fridays + 2-week cooldowns ended weekend hotfixes',
        claim: 'After 4 weekend incidents in March, introducing cooldown cycles in April yielded the crew’s first incident-free May and 90 straight weekend-free days by October.',
        honestNote: 'Directly corroborated by both retros and absence of overtime CSV entries.',
        month: 'Apr',
        strength: 'strong',
        confidence: 93,
        pushbackStatus: 'none',
        citations: [
          { id: 'tc1', sourceId: 'tsrc-ret', sourceName: 'kaveri-team-retros-2026.md', lineStart: 4, lineEnd: 6, date: '2026-04-30', quote: 'Adopted No-Deploy Fridays and 2-week cooldown cycles. First incident-free month since January!' },
          { id: 'tc2', sourceId: 'tsrc-csv', sourceName: 'ops-expenses-2026.csv', lineStart: 3, lineEnd: 3, date: '2026-03-21', quote: 'Overtime, Weekend pizza & incident cabs, ₹16,500, energy_after=29' },
          { id: 'tc3', sourceId: 'tsrc-ret', sourceName: 'kaveri-team-retros-2026.md', lineStart: 11, lineEnd: 11, date: '2026-10-30', quote: 'Best sprint velocity of 2026! Zero weekend deploys for 90 consecutive days.' },
        ],
      },
      {
        id: 'tins-2',
        category: 'pattern',
        title: 'Written RFCs consistently lowered rework and meeting friction',
        claim: 'Shipping quality jumped every month after August’s RFC mandate, pairing well with automated QA added in April.',
        honestNote: 'Backed by Q2/Q3 retro notes and QA tooling ROI.',
        month: 'Aug–Oct',
        strength: 'moderate',
        confidence: 80,
        pushbackStatus: 'none',
        citations: [
          { id: 'tc4', sourceId: 'tsrc-ret', sourceName: 'kaveri-team-retros-2026.md', lineStart: 9, lineEnd: 9, date: '2026-08-27', quote: 'Introduced written RFCs before coding. Debate time dropped, PR clarity surged.' },
          { id: 'tc5', sourceId: 'tsrc-csv', sourceName: 'ops-expenses-2026.csv', lineStart: 4, lineEnd: 4, date: '2026-04-19', quote: 'Process, QA automation license, ₹18,000, energy_after=85 · Saved 14 hrs/sprint' },
        ],
      },
      {
        id: 'tins-3',
        category: 'blind_spot',
        title: 'Silent scope expansion without design alignment recurred twice',
        claim: 'Both February and July saw rework spikes because new commitments entered sprints without QA buffer or designer buy-in.',
        honestNote: 'Only 2 documented episodes — push back if Q1/Q3 had exceptional external deadlines.',
        month: 'Feb / Jul',
        strength: 'moderate',
        confidence: 74,
        pushbackStatus: 'none',
        citations: [
          { id: 'tc6', sourceId: 'tsrc-ret', sourceName: 'kaveri-team-retros-2026.md', lineStart: 3, lineEnd: 3, date: '2026-02-26', quote: 'Added 2 new enterprise accounts without adding QA buffer. Rework doubled.' },
          { id: 'tc7', sourceId: 'tsrc-ret', sourceName: 'kaveri-team-retros-2026.md', lineStart: 8, lineEnd: 8, date: '2026-07-30', quote: 'Scope creep crept back during monsoon hackathon rush. Two designers felt unheard.' },
        ],
      },
    ],
    monthly: [
      { month: 'Jan', monthIndex: 1, energy: 80, load: 52, spend: 24000, meetings: 14, shipped: 2, sourceCount: 2, thinEvidence: false },
      { month: 'Feb', monthIndex: 2, energy: 58, load: 76, spend: 24000, meetings: 20, shipped: 1, sourceCount: 1, thinEvidence: false },
      { month: 'Mar', monthIndex: 3, energy: 30, load: 92, spend: 40500, meetings: 24, shipped: 1, sourceCount: 2, thinEvidence: false, highlight: '4 weekend hotfixes' },
      { month: 'Apr', monthIndex: 4, energy: 78, load: 56, spend: 18000, meetings: 14, shipped: 2, sourceCount: 2, thinEvidence: false, highlight: 'No-Deploy Fridays' },
      { month: 'May', monthIndex: 5, energy: 88, load: 48, spend: 11000, meetings: 12, shipped: 3, sourceCount: 2, thinEvidence: false, highlight: 'Zero incidents' },
      { month: 'Jun', monthIndex: 6, energy: 76, load: 58, spend: 24000, meetings: 15, shipped: 2, sourceCount: 1, thinEvidence: false },
      { month: 'Jul', monthIndex: 7, energy: 45, load: 82, spend: 38200, meetings: 22, shipped: 1, sourceCount: 2, thinEvidence: false, highlight: 'Hackathon scope spill' },
      { month: 'Aug', monthIndex: 8, energy: 74, load: 54, spend: 21000, meetings: 13, shipped: 2, sourceCount: 2, thinEvidence: false, highlight: 'RFC process launched' },
      { month: 'Sep', monthIndex: 9, energy: 70, load: 60, spend: 24000, meetings: 16, shipped: 2, sourceCount: 1, thinEvidence: false },
      { month: 'Oct', monthIndex: 10, energy: 90, load: 46, spend: 15000, meetings: 11, shipped: 3, sourceCount: 2, thinEvidence: false, highlight: '90 weekend-free days' },
      { month: 'Nov', monthIndex: 11, energy: 65, load: 55, spend: 0, meetings: 0, shipped: 0, sourceCount: 0, thinEvidence: true, highlight: 'Retro lost in Slack migration' },
      { month: 'Dec', monthIndex: 12, energy: 82, load: 48, spend: 24000, meetings: 12, shipped: 2, sourceCount: 1, thinEvidence: false },
    ],
    thinFlags: [
      {
        id: 'tthin-1',
        area: 'November retro lost',
        reason: 'Zero rows logged for November due to Slack migration.',
        missingMonths: ['Nov'],
        suggestedUpload: 'Upload Jira/Linear export CSV for November sprint completion counts.',
      },
      {
        id: 'tthin-2',
        area: 'Individual vs team burnout',
        reason: 'Aggregate retros hide whether load was unevenly distributed across roles.',
        missingMonths: ['Jan–Dec'],
        suggestedUpload: 'Add anonymous pulse survey CSV.',
      },
    ],
    messages: [
      {
        id: 'tmsg-welcome',
        role: 'assistant',
        text: 'Team pack loaded for **Kaveri Studio Crew (2026)**. Try asking *"What changed between March and May?"* or test the **Story** tab to confirm the private HR compensation note is completely stripped.',
        createdAt: '2026-12-19T05:31:00Z',
        engine: 'Tracy Citation Engine',
      },
    ],
    plan: [
      { id: 'tp-1', quarter: 'Q1', title: 'Keep No-Deploy Fridays & 2-week cooldowns mandatory', rationale: 'Directly ended weekend hotfixes and preserved team trust.', metric: '0 unplanned weekend deploys', type: 'keep', feasibility: 95, status: 'active', linkedInsightIds: ['tins-1'], citationIds: ['tc1', 'tc3'] },
      { id: 'tp-2', quarter: 'Q1', title: 'Require written RFC + design sign-off before enterprise scope adds', rationale: 'Blocks February/July rework spikes before code starts.', metric: '100% of >5-day features have RFC', type: 'guardrail', feasibility: 85, status: 'planned', linkedInsightIds: ['tins-2', 'tins-3'], citationIds: ['tc4', 'tc6', 'tc7'] },
      { id: 'tp-3', quarter: 'Q2', title: 'Quarterly license audit to reclaim idle design seats', rationale: '₹21,000 wasted on unused seats in August alone.', metric: '0 idle seats >30 days', type: 'stop', feasibility: 92, status: 'planned', linkedInsightIds: [], citationIds: [] },
      { id: 'tp-4', quarter: 'Q3', title: 'Archive retros outside Slack (Git/Notion backup)', rationale: 'Prevents repeating the lost November 2026 retro.', metric: '12/12 retros archived permanently', type: 'experiment', feasibility: 96, status: 'planned', linkedInsightIds: [], citationIds: [] },
    ],
    privacyRules: { ...DEFAULT_PRIVACY_RULES },
    publishedShare: null,
  };
}
