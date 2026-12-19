import {
  PrivacyRules,
  SourceDocument,
  WorkspaceState,
} from '../types';
import { runStructuredAnalysis } from '../lib/analyzer';

export const DEFAULT_PRIVACY_RULES: PrivacyRules = {
  stripPrivateTags: true,
  stripWholePrivateDocs: true,
  stripEmails: true,
  stripPhones: true,
  stripAmounts: false,
  customTerms: ['therapy', 'salary', 'medical', 'password'],
};

/**
 * Sample input seed files ONLY — zero hardcoded insights, metrics, or plans.
 * Every initial reflection is genuinely computed via `runStructuredAnalysis()`
 * (and upgraded in place via Gemini 4 Hydrogen when `ai.analyze` runs).
 */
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

/** Build Maya's sample input pack and compute initial insights dynamically from the files. */
export function createMayaPack(): WorkspaceState {
  const sources: SourceDocument[] = [
    makeSource('src-jrn', 'journal-notes-2026.md', 'journal', MAYA_JOURNAL, 'Jan–Dec 2026', false, ['personal', 'energy', 'has-private'], '21 dated reflections including 3 private lines flagged for redaction.'),
    makeSource('src-cal', 'calendar-export-2026.ics', 'calendar', MAYA_CALENDAR, 'Jan–Dec 2026', false, ['meetings', 'boundaries'], '12 structured VEVENT calendar blocks including late-night syncs.'),
    makeSource('src-exp', 'expenses-activity-2026.csv', 'csv', MAYA_EXPENSES, 'Jan–Dec 2026', false, ['spend', 'energy', 'has-private'], '13 expense/delegation rows with post-event energy ratings.'),
    makeSource('src-proj', 'project-log-2026.csv', 'project_log', MAYA_PROJECTS, 'Jan–Dec 2026', false, ['shipping', 'blockers'], '10 shipped, delayed, paused, and incident milestones.'),
    makeSource('src-ret', 'q1-q4-retrospectives.txt', 'retro', MAYA_RETROS, 'Q1–Q4 2026', false, ['retros', 'lessons'], 'Quarterly self-retrospectives noting the thin November gap.'),
    makeSource('src-priv', 'private-health-finance.md', 'note', MAYA_PRIVATE_NOTES, 'Mar–Oct 2026', true, ['private', 'excluded-from-share'], 'Whole document locked Private — 100% stripped from public Story.'),
  ];
  const computed = runStructuredAnalysis(sources, '₹');

  return {
    id: 'ws-maya-2026',
    packId: 'solo_maya',
    personaName: 'Maya Deshmukh',
    personaRole: 'Independent Designer & Founder',
    year: '2026',
    currency: '₹',
    engine: 'local',
    engineLabel: 'Tracy Structured Engine',
    lastAnalyzedAt: new Date().toISOString(),
    headlineSummary: computed.headlineSummary,
    honestCaveat: computed.honestCaveat,
    sources,
    insights: computed.insights,
    monthly: computed.monthly,
    thinFlags: computed.thinFlags,
    messages: [
      {
        id: 'msg-welcome',
        role: 'assistant',
        text: `I parsed all **${sources.length} sample files** (${sources.filter((s) => s.isPrivate).length} locked private doc excluded) and computed fresh patterns, monthly metrics, and a starter 2027 plan directly from them. Tap **Re-Analyze** with Gemini live, ask **"Which months drained me most?"**, or upload your own files!`,
        createdAt: new Date().toISOString(),
        engine: 'Tracy Structured Engine',
      },
    ],
    plan: computed.plan,
    privacyRules: { ...DEFAULT_PRIVACY_RULES },
    publishedShare: null,
  };
}

/** Build Kaveri Studio's team sample pack and compute initial insights dynamically from the files. */
export function createTeamPack(): WorkspaceState {
  const sources: SourceDocument[] = [
    makeSource('tsrc-ret', 'kaveri-team-retros-2026.md', 'retro', TEAM_RETROS, 'Jan–Dec 2026', false, ['team', 'retros', 'has-private'], 'Monthly team retrospectives including 1 private HR note.'),
    makeSource('tsrc-csv', 'ops-expenses-2026.csv', 'csv', TEAM_METRICS_CSV, 'Jan–Oct 2026', false, ['ops', 'spend'], 'Cloud, overtime, QA automation, and idle SaaS spend.'),
  ];
  const computed = runStructuredAnalysis(sources, '₹');

  return {
    id: 'ws-team-2026',
    packId: 'team_raipur',
    personaName: 'Kaveri Studio Crew',
    personaRole: '6-Person Product Engineering Team',
    year: '2026',
    currency: '₹',
    engine: 'local',
    engineLabel: 'Tracy Structured Engine',
    lastAnalyzedAt: new Date().toISOString(),
    headlineSummary: computed.headlineSummary,
    honestCaveat: computed.honestCaveat,
    sources,
    insights: computed.insights,
    monthly: computed.monthly,
    thinFlags: computed.thinFlags,
    messages: [
      {
        id: 'tmsg-welcome',
        role: 'assistant',
        text: 'Parsed **Kaveri Studio Crew (2026)** directly from the raw retro & ops CSV files (private HR note excluded). Ask *"What changed between March and May?"* or upload a new sprint CSV to recompute!',
        createdAt: new Date().toISOString(),
        engine: 'Tracy Structured Engine',
      },
    ],
    plan: computed.plan,
    privacyRules: { ...DEFAULT_PRIVACY_RULES },
    publishedShare: null,
  };
}
