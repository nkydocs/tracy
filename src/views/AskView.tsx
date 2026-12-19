import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, AlertTriangle, RotateCcw } from 'lucide-react';
import { Citation, WorkspaceState } from '../types';
import { CitationChip } from '../components/CitationChip';

interface AskViewProps {
  workspace: WorkspaceState;
  sending: boolean;
  onSend: (question: string) => void;
  onCitationClick: (citation: Citation) => void;
  onClearChat: () => void;
}

const SUGGESTIONS = [
  'Which months drained me most, and why?',
  'Where is your evidence weakest or thin?',
  'What turning point changed my trajectory?',
  'Where did my spending contradict my goals?',
  'How should my pushbacks change 2027?',
];

export const AskView: React.FC<AskViewProps> = ({
  workspace,
  sending,
  onSend,
  onCitationClick,
  onClearChat,
}) => {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [workspace.messages.length, sending]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || sending) return;
    setInput('');
    onSend(q);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[26px] bg-[#FFFDF9] border border-stone-200/90 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-terra">
            <Sparkles className="h-3.5 w-3.5" /> Interactive Q&A · Pushback Aware
          </span>
          <h2 className="font-display text-[30px] leading-tight text-ink mt-0.5">
            Interrogate your year — or argue back.
          </h2>
          <p className="text-[13px] text-ink-soft mt-0.5">
            Every reply cites your uploaded files, honors your reshaped conclusions, and flags thin spots honestly.
          </p>
        </div>
        <button
          onClick={onClearChat}
          className="px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-ink-soft text-[12px] font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Thread
        </button>
      </div>

      {/* Prompt chips */}
      <div className="flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onSend(s)}
            disabled={sending}
            className="px-3 py-1.5 rounded-full bg-[#FFFDF9] hover:bg-terra-soft border border-stone-200 hover:border-terra/40 text-[12px] font-medium text-ink-soft hover:text-terra-deep transition-colors"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Thread */}
      <div className="rounded-[26px] bg-[#FFFDF9] border border-stone-200/90 shadow-card p-4 sm:p-5 space-y-4 min-h-[340px]">
        {workspace.messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[92%] sm:max-w-[82%] rounded-[20px] px-4 py-3 text-[13.5px] leading-relaxed ${
                m.role === 'user'
                  ? 'bg-ink text-paper rounded-br-md'
                  : 'bg-stone-50 border border-stone-200/90 text-ink rounded-bl-md'
              }`}
            >
              <div className="whitespace-pre-line">{renderBold(m.text)}</div>

              {m.thinWarning && (
                <div className="mt-2.5 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[12px] text-amber-900 flex items-start gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-700" />
                  <span>{m.thinWarning}</span>
                </div>
              )}

              {m.citations && m.citations.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-stone-200/70 flex flex-wrap gap-1.5">
                  {m.citations.map((c) => (
                    <CitationChip key={c.id} citation={c} onClick={onCitationClick} compact />
                  ))}
                </div>
              )}

              {m.role === 'assistant' && m.engine && (
                <div className="mt-2 text-[10px] font-mono uppercase tracking-wider text-ink-muted">
                  {m.engine}
                </div>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-[20px] rounded-bl-md bg-stone-50 border border-stone-200 px-4 py-3 text-[13px] text-ink-muted inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-terra animate-pulse" />
              Checking citations & pushbacks…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form onSubmit={submit} className="flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Ask a follow-up or push back (e.g. "Actually August was a family trip, not burnout")'
          className="flex-1 rounded-2xl bg-[#FFFDF9] border border-stone-300 focus:border-terra focus:outline-none focus:ring-2 focus:ring-terra/20 px-4 py-3 text-[14px] text-ink placeholder:text-ink-muted shadow-sm"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="h-[48px] px-5 rounded-2xl bg-terra hover:bg-terra-deep disabled:opacity-45 text-white font-semibold text-[13px] inline-flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
        >
          <Send className="h-4 w-4" /> Send
        </button>
      </form>
    </div>
  );
};

function renderBold(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((p, idx) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold">
          {p.slice(2, -2)}
        </strong>
      );
    }
    if (p.startsWith('*') && p.endsWith('*')) {
      return (
        <em key={idx} className="italic opacity-85">
          {p.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{p}</React.Fragment>;
  });
}
