import {
  Citation,
  PrivacyRules,
  RedactedItem,
  RedactedStorySnapshot,
  StorySlide,
  WorkspaceState,
} from '../types';

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
// Match real phone numbers (with +country code or 10+ digits) while ignoring YYYY-MM-DD ISO dates
const PHONE_RE = /(?:\+\d{1,3}[\s\-]?\d[\d\s\-()]{7,}\d|\b\d{3}[\s\-]\d{3}[\s\-]\d{4}\b|\b\d{5}[\s\-]\d{5}\b)/g;
const AMOUNT_RE = /(?:₹|Rs\.?|\$|USD|INR)\s?[\d,]+(?:\.\d{1,2})?/gi;

export function maskText(text: string): string {
  const words = text.trim();
  if (words.length <= 16) return '████████████';
  return `${words.slice(0, 6)} ····· [REDACTED] ····· (${words.length} chars stripped)`;
}

export function sanitizeString(
  input: string,
  rules: PrivacyRules,
  sourceName: string,
  sourceId: string,
  lineNum: number,
  collector: RedactedItem[]
): { text: string; stripped: boolean } {
  let out = input;
  let stripped = false;

  if (rules.stripPrivateTags) {
    if (/\[PRIVATE\]/i.test(out) || /#private/i.test(out) || /^private:/i.test(out.trim())) {
      collector.push({
        id: `red-${sourceId}-${lineNum}-${collector.length}`,
        sourceId,
        sourceName,
        lineStart: lineNum,
        reason: 'Private tag ([PRIVATE] / #private)',
        previewMasked: maskText(out),
        rawText: out,
      });
      return { text: '', stripped: true };
    }
  }

  if (rules.stripEmails && EMAIL_RE.test(out)) {
    EMAIL_RE.lastIndex = 0;
    collector.push({
      id: `red-em-${sourceId}-${lineNum}-${collector.length}`,
      sourceId,
      sourceName,
      lineStart: lineNum,
      reason: 'Email address masked',
      previewMasked: out.replace(EMAIL_RE, '[email removed]'),
      rawText: out,
    });
    out = out.replace(EMAIL_RE, '[redacted-email]');
    stripped = true;
  }

  if (rules.stripPhones && PHONE_RE.test(out)) {
    PHONE_RE.lastIndex = 0;
    collector.push({
      id: `red-ph-${sourceId}-${lineNum}-${collector.length}`,
      sourceId,
      sourceName,
      lineStart: lineNum,
      reason: 'Phone number masked',
      previewMasked: out.replace(PHONE_RE, '[phone removed]'),
      rawText: out,
    });
    out = out.replace(PHONE_RE, '[redacted-phone]');
    stripped = true;
  }

  if (rules.stripAmounts && AMOUNT_RE.test(out)) {
    AMOUNT_RE.lastIndex = 0;
    collector.push({
      id: `red-am-${sourceId}-${lineNum}-${collector.length}`,
      sourceId,
      sourceName,
      lineStart: lineNum,
      reason: 'Currency figure hidden',
      previewMasked: out.replace(AMOUNT_RE, '[amount hidden]'),
      rawText: out,
    });
    out = out.replace(AMOUNT_RE, '[hidden-amount]');
    stripped = true;
  }

  if (rules.customTerms.length > 0) {
    for (const rawTerm of rules.customTerms) {
      const term = rawTerm.trim();
      if (!term) continue;
      const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      if (re.test(out)) {
        re.lastIndex = 0;
        collector.push({
          id: `red-tm-${sourceId}-${lineNum}-${collector.length}`,
          sourceId,
          sourceName,
          lineStart: lineNum,
          reason: `Blocked term: "${term}"`,
          previewMasked: out.replace(re, '████'),
          rawText: out,
        });
        out = out.replace(re, '████');
        stripped = true;
      }
    }
  }

  return { text: out, stripped };
}

/**
 * Audit every source document and build a strictly redacted shareable story snapshot.
 * Private documents and tagged blocks are physically excluded from `slides`.
 */
export function buildRedactedStorySnapshot(ws: WorkspaceState): RedactedStorySnapshot {
  const rules = ws.privacyRules;
  const strippedItems: RedactedItem[] = [];
  const excludedDocIds = new Set<string>();

  for (const doc of ws.sources) {
    if (rules.stripWholePrivateDocs && doc.isPrivate) {
      excludedDocIds.add(doc.id);
      strippedItems.push({
        id: `red-doc-${doc.id}`,
        sourceId: doc.id,
        sourceName: doc.name,
        lineStart: 1,
        reason: 'Entire file marked Private',
        previewMasked: `${doc.name} (${doc.lineCount} lines completely excluded from public story)`,
        rawText: `[Locked document: ${doc.name}]`,
      });
      continue;
    }

    const lines = doc.content.split('\n');
    let inPrivateBlock = false;
    lines.forEach((line, idx) => {
      if (rules.stripPrivateTags && /\[PRIVATE\]/i.test(line)) {
        inPrivateBlock = true;
      }
      if (inPrivateBlock && rules.stripPrivateTags) {
        if (line.trim().length > 0 && line.trim() !== '[/PRIVATE]' && line.trim() !== '[PRIVATE]') {
          strippedItems.push({
            id: `red-blk-${doc.id}-${idx + 1}`,
            sourceId: doc.id,
            sourceName: doc.name,
            lineStart: idx + 1,
            reason: 'Inside [PRIVATE]…[/PRIVATE] block',
            previewMasked: maskText(line),
            rawText: line,
          });
        }
        if (/\[\/PRIVATE\]/i.test(line)) inPrivateBlock = false;
        return;
      }
      if (line.trim()) {
        sanitizeString(line, rules, doc.name, doc.id, idx + 1, strippedItems);
      }
    });
  }

  const filterCitations = (cits: Citation[]): Citation[] =>
    cits
      .filter((c) => !excludedDocIds.has(c.sourceId) && !c.isPrivate)
      .map((c) => {
        const cleanQuote = sanitizeStringLite(c.quote, rules);
        return { ...c, quote: cleanQuote };
      })
      .filter((c) => c.quote.length > 0);

  const publicInsights = ws.insights.filter((i) => i.pushbackStatus !== 'disputed');
  const topPattern = publicInsights.find((i) => i.category === 'pattern');
  const topTurning = publicInsights.find((i) => i.category === 'turning_point');
  const topBlind = publicInsights.find((i) => i.category === 'blind_spot');

  const peakMonth = [...ws.monthly].sort((a, b) => b.energy - a.energy)[0];
  const drainMonth = [...ws.monthly].filter((m) => !m.thinEvidence).sort((a, b) => a.energy - b.energy)[0];
  const totalShipped = ws.monthly.reduce((acc, m) => acc + m.shipped, 0);
  const totalCitations = ws.insights.reduce((acc, i) => acc + i.citations.length, 0);
  const pushbacksCount = ws.insights.filter((i) => i.pushbackStatus !== 'none').length;

  const slides: StorySlide[] = [
    {
      id: 'sl-cover',
      kicker: `Year in Review · ${ws.year}`,
      headline: sanitizeStringLite(ws.headlineSummary, rules),
      body: `An honest, evidence-backed reflection for ${ws.personaName}. Every claim below is anchored to public-safe source excerpts — all private records were stripped before publishing.`,
      stat: `${totalShipped}`,
      statLabel: 'Milestones shipped in 2026',
      accent: 'terra',
      citations: [],
    },
    {
      id: 'sl-numbers',
      kicker: 'By the Evidence',
      headline: `Peak flow hit in ${peakMonth?.month ?? 'Jun'}. Hardest drain landed in ${drainMonth?.month ?? 'Sep'}.`,
      body: `Across ${ws.sources.length - excludedDocIds.size} shared sources (${excludedDocIds.size} private locked file${excludedDocIds.size === 1 ? '' : 's'} excluded), Tracy surfaced ${ws.insights.length} core findings and openly flagged ${ws.thinFlags.length} thin-evidence gaps.`,
      stat: `${peakMonth?.energy ?? 0} vs ${drainMonth?.energy ?? 0}`,
      statLabel: `Energy score (${peakMonth?.month} peak / ${drainMonth?.month} low)`,
      accent: 'ink',
      citations: [],
      honestCaveat: ws.thinFlags[0]?.reason,
    },
  ];

  if (topPattern) {
    slides.push({
      id: 'sl-pattern',
      kicker: 'Defining Pattern',
      headline: sanitizeStringLite(topPattern.title, rules),
      body: sanitizeStringLite(topPattern.claim, rules),
      stat: `${topPattern.confidence}%`,
      statLabel: `Evidence strength (${topPattern.strength})`,
      accent: 'pattern',
      citations: filterCitations(topPattern.citations).slice(0, 2),
      honestCaveat: topPattern.pushbackStatus === 'reshaped' ? 'Reframed directly by user pushback.' : undefined,
    });
  }

  if (topTurning) {
    slides.push({
      id: 'sl-turning',
      kicker: 'The Turning Point',
      headline: sanitizeStringLite(topTurning.title, rules),
      body: sanitizeStringLite(topTurning.claim, rules),
      stat: topTurning.month || ws.year,
      statLabel: 'Inflection point',
      accent: 'turn',
      citations: filterCitations(topTurning.citations).slice(0, 2),
    });
  }

  if (topBlind) {
    slides.push({
      id: 'sl-blind',
      kicker: 'Honest Blind Spot',
      headline: sanitizeStringLite(topBlind.title, rules),
      body: sanitizeStringLite(topBlind.claim, rules),
      stat: topBlind.strength.toUpperCase(),
      statLabel: 'Evidence confidence',
      accent: 'blind',
      citations: filterCitations(topBlind.citations).slice(0, 2),
      honestCaveat: sanitizeStringLite(topBlind.honestNote, rules),
    });
  }

  const nextHighlights = ws.plan.slice(0, 3);
  slides.push({
    id: 'sl-next',
    kicker: `Looking Ahead · ${Number(ws.year) + 1}`,
    headline: 'A smaller, calmer, evidence-backed plan.',
    body: nextHighlights.map((p) => `• ${p.quarter}: ${sanitizeStringLite(p.title, rules)}`).join('\n'),
    stat: `${ws.plan.length}`,
    statLabel: `Concrete commitments for ${Number(ws.year) + 1}`,
    accent: 'terra',
    citations: [],
  });

  // Deduplicate stripped items count visually while keeping full audit
  return {
    slug: ws.publishedShare?.slug,
    title: `${ws.personaName} — ${ws.year} Honest Review`,
    subtitle: 'Public-safe edition · Private files and tagged passages permanently stripped',
    year: ws.year,
    personaName: ws.personaName,
    currency: ws.currency,
    generatedAt: new Date().toISOString(),
    engine: ws.engineLabel,
    slides,
    strippedCount: strippedItems.length,
    strippedItems,
    stats: {
      sourcesUsed: ws.sources.length - excludedDocIds.size,
      sourcesExcluded: excludedDocIds.size,
      citationsCount: totalCitations,
      thinAreasCount: ws.thinFlags.length,
      pushbacksCount,
    },
  };
}

function sanitizeStringLite(input: string, rules: PrivacyRules): string {
  let out = input;
  if (rules.stripPrivateTags && (/\[PRIVATE\]/i.test(out) || /#private/i.test(out))) {
    out = out.replace(/\[PRIVATE\][\s\S]*?\[\/PRIVATE\]/gi, '[private passage removed]');
    out = out.replace(/.*#private.*/gi, '[private line removed]');
  }
  if (rules.stripEmails) out = out.replace(EMAIL_RE, '[email removed]');
  if (rules.stripPhones) out = out.replace(PHONE_RE, '[phone removed]');
  if (rules.stripAmounts) out = out.replace(AMOUNT_RE, '[amount hidden]');
  for (const rawTerm of rules.customTerms) {
    const term = rawTerm.trim();
    if (!term) continue;
    const re = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
    out = out.replace(re, '████');
  }
  return out;
}

/** Generate a standalone, beautifully styled shareable HTML file for download */
export function generateStandaloneStoryHtml(snapshot: RedactedStorySnapshot): string {
  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const accentColor: Record<string, string> = {
    terra: '#D4573A',
    pattern: '#0F766E',
    turn: '#B45309',
    blind: '#BE123C',
    ink: '#17171A',
  };

  const slidesHtml = snapshot.slides
    .map(
      (s, idx) => `
      <section class="slide" style="--accent:${accentColor[s.accent] || '#D4573A'}">
        <div class="meta"><span>0${idx + 1} / 0${snapshot.slides.length}</span><span>${esc(s.kicker)}</span></div>
        <h2>${esc(s.headline)}</h2>
        <p class="body">${esc(s.body).replace(/\n/g, '<br/>')}</p>
        ${s.stat ? `<div class="stat"><strong>${esc(s.stat)}</strong><span>${esc(s.statLabel || '')}</span></div>` : ''}
        ${
          s.citations.length
            ? `<div class="cites">${s.citations
                .map(
                  (c) =>
                    `<div class="cite"><b>${esc(c.sourceName)}:${c.lineStart}</b> — “${esc(c.quote)}”</div>`
                )
                .join('')}</div>`
            : ''
        }
        ${s.honestCaveat ? `<div class="caveat">Honest caveat: ${esc(s.honestCaveat)}</div>` : ''}
      </section>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(snapshot.title)} — Tracy</title>
<style>
  body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#F6F3EC; color:#17171A; }
  .wrap { max-width: 720px; margin: 0 auto; padding: 36px 20px 64px; }
  .badge { display:inline-block; background:#17171A; color:#F6F3EC; font-size:12px; padding:6px 12px; border-radius:999px; margin-bottom:20px; }
  header h1 { font-family: Georgia, serif; font-size: 42px; line-height: 1.05; margin: 0 0 8px; }
  header p { color: #5E5D59; margin: 0 0 28px; }
  .slide { background:#fff; border:1px solid #E3DEC9; border-left:5px solid var(--accent); border-radius:20px; padding:28px; margin-bottom:20px; box-shadow:0 8px 24px -16px rgba(0,0,0,.15); }
  .meta { display:flex; justify-content:space-between; font-size:11px; text-transform:uppercase; letter-spacing:.08em; color:var(--accent); font-weight:700; margin-bottom:12px; }
  h2 { font-family: Georgia, serif; font-size: 30px; line-height:1.12; margin:0 0 12px; }
  .body { font-size:15px; line-height:1.65; color:#3B3A37; margin:0 0 16px; }
  .stat { display:inline-flex; align-items:baseline; gap:10px; background:#F6F3EC; padding:10px 14px; border-radius:12px; margin-bottom:14px; }
  .stat strong { font-size:22px; color:var(--accent); }
  .stat span { font-size:12px; color:#5E5D59; }
  .cites { border-top:1px dashed #DCD6C4; padding-top:12px; margin-top:8px; display:grid; gap:8px; }
  .cite { font-size:12px; color:#4B4A46; font-family: ui-monospace, monospace; background:#FAF8F3; padding:8px 10px; border-radius:8px; }
  .caveat { margin-top:12px; font-size:12px; color:#64748B; font-style:italic; }
  footer { text-align:center; font-size:12px; color:#73716B; margin-top:32px; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="badge">🛡 Public-safe story · ${snapshot.strippedCount} private items stripped</div>
    <header>
      <h1>${esc(snapshot.title)}</h1>
      <p>${esc(snapshot.subtitle)}</p>
    </header>
    ${slidesHtml}
    <footer>Generated with Tracy · Evidence-backed reflection · ${new Date(snapshot.generatedAt).toLocaleDateString()}</footer>
  </div>
</body>
</html>`;
}
