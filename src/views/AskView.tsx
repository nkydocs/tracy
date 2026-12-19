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
      <div className="hero-surface rounded-[26px] border border-line-2 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-gold">
            <Sparkles className="h-3.5 w-3.5" /> Interactive Q&A · Pushback Aware
          </span>
          <h2 className="font-display text-[20px] sm:text-[24px] uppercase leading-tight text-foreground mt-1">
            Ask Anything. Argue Back.
          </h2>
          <p className="text-[13px] text-muted mt-0.5">
            Every reply cites your uploaded files, honors reshaped conclusions, and flags thin spots honestly.
          </p>
        </div>
        <button
          onClick={onClearChat}
          className="min-h-[42px] px-3.5 py-1.5 rounded-xl bg-panel-2 hover:bg-line border border-line text-muted hover:text-foreground text-[12px] font-bold inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onSend(s)}
            disabled={sending}
            className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-panel hover:bg-gold/15 border border-line hover:border-gold/50 text-[12px] font-semibold text-muted hover:text-gold transition-colors"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="rounded-[26px] bg-panel border border-line shadow-card p-4 sm:p-5 space-y-4 min-h-[340px]">
        {workspace.messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[92%] sm:max-w-[82%] rounded-[20px] px-4 py-3 text-[13.5px] leading-relaxed ${
                m.role === 'user'
                  ? 'bg-gold text-[#0B070D] font-semibold rounded-br-md'
                  : 'bg-panel-2 border border-line text-foreground rounded-bl-md'
              }`}
            >
              <div className="whitespace-pre-line">{renderMarkdown(m.text)}</div>

              {m.thinWarning && (
                <div className="mt-2.5 rounded-xl bg-gold/15 border border-gold/35 px-3 py-2 text-[12px] text-gold flex items-start gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{m.thinWarning}</span>
                </div>
              )}

              {m.citations && m.citations.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-line flex flex-wrap gap-1.5">
                  {m.citations.map((c) => (
                    <CitationChip key={c.id} citation={c} onClick={onCitationClick} compact />
                  ))}
                </div>
              )}

              {m.role === 'assistant' && m.engine && (
                <div className="mt-2 text-[10px] font-mono uppercase tracking-wider text-dim">
                  {m.engine}
                </div>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-[20px] rounded-bl-md bg-panel-2 border border-line px-4 py-3 text-[13px] text-muted inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
              Checking citations & pushbacks…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Ask or push back (e.g. "August was a family trip, not burnout")'
          className="flex-1 min-h-[50px] rounded-2xl bg-panel border border-line-2 focus:border-gold focus:outline-none px-4 text-[14px] text-foreground placeholder:text-dim shadow-sm"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="min-h-[50px] px-5 rounded-2xl bg-gold hover:bg-gold-2 disabled:opacity-45 text-[#0B070D] font-extrabold text-[13px] inline-flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
        >
          <Send className="h-4 w-4" /> Send
        </button>
      </form>
    </div>
  );
};

function renderMarkdown(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((p, idx) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold">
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
