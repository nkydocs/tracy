import { SourceDocument, TabKey } from '../types';

export type VoiceCommandResult =
  | { kind: 'open_file'; source: SourceDocument }
  | { kind: 'open_tab'; tab: TabKey }
  | { kind: 'none' };

const OPEN_VERBS =
  /\b(open|show|view|display|read|kholo|khol|dikhao|dikha|dekho|dekh)\b|खोलो|खोलें|दिखाओ|दिखाएं|देखो/i;

const TAB_ALIASES: Array<{ tab: TabKey; patterns: RegExp }> = [
  { tab: 'vault', patterns: /\b(vault|files?|documents?|sources?)\b|फ़ाइलें|फाइलें|दस्तावेज़/i },
  { tab: 'reflect', patterns: /\b(reflect|reflection|insights?|dashboard|overview|samiksha)\b|समीक्षा/i },
  { tab: 'plan', patterns: /\b(plan|roadmap|goals?|2027|yojana)\b|योजना/i },
  { tab: 'story', patterns: /\b(story|share|review|kahani)\b|कहानी/i },
  { tab: 'ask', patterns: /\b(ask|chat|qna|poochho)\b|पूछें/i },
];

const FILE_KIND_SYNONYMS: Array<{ words: RegExp; match: (s: SourceDocument) => boolean }> = [
  { words: /\b(journal|diary|notes?|dayari)\b|जर्नल|डायरी/i, match: (s) => s.kind === 'journal' || /journal/i.test(s.name) },
  { words: /\b(calendar|ics|schedule|events?|meetings?)\b|कैलेंडर|मीटिंग/i, match: (s) => s.kind === 'calendar' || /\.ics$/i.test(s.name) },
  { words: /\b(expense|expenses|spend|spending|budget|money|csv|kharch|kharcha|paisa)\b|खर्च|बजट/i, match: (s) => s.kind === 'csv' || /expense|ops/i.test(s.name) },
  { words: /\b(project|projects|milestone|log|logs|sprint)\b|प्रोजेक्ट|लॉग/i, match: (s) => s.kind === 'project_log' || /project/i.test(s.name) },
  { words: /\b(retro|retros|retrospective|review|team)\b|रेट्रो|रिव्यू/i, match: (s) => s.kind === 'retro' || /retro/i.test(s.name) },
  { words: /\b(private|secret|health|finance|locked|personal|niji)\b|निजी|प्राइवेट/i, match: (s) => s.isPrivate || /private/i.test(s.name) },
];

/**
 * Parses voice or chat text for direct "open file" / "open tab" commands
 * in English, Hinglish, and Hindi.
 */
export function parseVoiceCommand(text: string, sources: SourceDocument[]): VoiceCommandResult {
  const clean = text.trim();
  if (!clean) return { kind: 'none' };

  const hasVerb = OPEN_VERBS.test(clean);
  if (!hasVerb) return { kind: 'none' };

  const lower = clean.toLowerCase();

  // 1. Direct filename match (highest priority)
  const byName = sources.find((s) => {
    const base = s.name.toLowerCase().replace(/\.[^.]+$/, '');
    const tokens = base.split(/[-_\s.]+/).filter((t) => t.length >= 4 && t !== '2026' && t !== 'notes');
    return lower.includes(s.name.toLowerCase()) || tokens.some((tok) => lower.includes(tok));
  });
  if (byName) return { kind: 'open_file', source: byName };

  // 2. Semantic kind / synonym match (EN + Hinglish + Hindi)
  for (const syn of FILE_KIND_SYNONYMS) {
    if (syn.words.test(clean)) {
      const hit = sources.find(syn.match);
      if (hit) return { kind: 'open_file', source: hit };
    }
  }

  // 3. Generic "open file" -> open first matching or Vault tab
  for (const t of TAB_ALIASES) {
    if (t.patterns.test(clean)) return { kind: 'open_tab', tab: t.tab };
  }

  return { kind: 'none' };
}
