import { describe, expect, it } from 'vitest';
import { parseVoiceCommand } from '../src/lib/voiceCommands';
import { createMayaPack } from '../src/data/demoPacks';

describe('Multilingual voice command parser (EN / Hinglish / Hindi)', () => {
  const sources = createMayaPack().sources;

  it('matches English open-file commands directly', () => {
    const res = parseVoiceCommand('Open expenses CSV', sources);
    expect(res.kind).toBe('open_file');
    if (res.kind === 'open_file') {
      expect(res.source.name).toBe('expenses-activity-2026.csv');
    }
  });

  it('matches Hinglish and Hindi commands', () => {
    const hinglish = parseVoiceCommand('Journal kholo', sources);
    const hindi = parseVoiceCommand('खर्च फ़ाइल खोलो', sources);
    expect(hinglish.kind).toBe('open_file');
    expect(hindi.kind).toBe('open_file');
    if (hinglish.kind === 'open_file') expect(hinglish.source.name).toBe('journal-notes-2026.md');
    if (hindi.kind === 'open_file') expect(hindi.source.name).toBe('expenses-activity-2026.csv');
  });

  it('leaves normal analytical questions alone so Q&A answers them', () => {
    expect(parseVoiceCommand('Which months drained me most, and why?', sources)).toEqual({ kind: 'none' });
    expect(parseVoiceCommand('Is mahine kitna kharch hua?', sources)).toEqual({ kind: 'none' });
  });
});
