import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Send,
  Sparkles,
  AlertTriangle,
  RotateCcw,
  Mic,
  Volume2,
  VolumeX,
  Languages,
} from 'lucide-react';
import { Citation, LangCode, WorkspaceState } from '../types';
import { CitationChip } from '../components/CitationChip';
import { LANG_META, speakText, stopSpeaking, UI_LABELS } from '../lib/i18n';
import { api } from '../lib/api';

interface AskViewProps {
  workspace: WorkspaceState;
  sending: boolean;
  lang: LangCode;
  enableVoice: boolean;
  enableTts: boolean;
  realtimeTranslate: boolean;
  onChangeLang: (lang: LangCode) => void;
  onOpenVoice: () => void;
  onSend: (question: string, lang?: LangCode, viaVoice?: boolean) => void;
  onCitationClick: (citation: Citation) => void;
  onClearChat: () => void;
}

const SUGGESTIONS_BY_LANG: Record<LangCode, string[]> = {
  en: [
    'What went on in this month?',
    'Which months drained me most, and why?',
    'Where is your evidence weakest or thin?',
    'What turning point changed my trajectory?',
    'Where did my spending contradict my goals?',
  ],
  hinglish: [
    'Is mahine kya hua?',
    'Kaun se months sabse tiring the aur kyun?',
    'Evidence kahan weak hai?',
    'Turning point kya tha?',
    'Kharch kahan zyada hua?',
  ],
  hi: [
    'इस महीने क्या हुआ?',
    'कौन से महीने सबसे थकाने वाले थे?',
    'कहाँ सबूत कम हैं?',
    'सबसे बड़ा टर्निंग पॉइंट क्या था?',
    'खर्च कहाँ बढ़ा?',
  ],
};

export const AskView: React.FC<AskViewProps> = ({
  workspace,
  sending,
  lang,
  enableVoice,
  enableTts,
  realtimeTranslate,
  onChangeLang,
  onOpenVoice,
  onSend,
  onCitationClick,
  onClearChat,
}) => {
  const [input, setInput] = useState('');
  const [inlineListening, setInlineListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [translated, setTranslated] = useState<Record<string, { text: string; lang: LangCode }>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const recRef = useRef<any>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const composerRef = useRef<HTMLFormElement>(null);

  // Auto-scroll right down to the Q&A input bar whenever opening the Ask tab
  useEffect(() => {
    const t = window.setTimeout(() => {
      composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 220);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (workspace.messages.length > 1 || sending) {
      composerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [workspace.messages.length, sending]);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {}
      stopSpeaking();
    };
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || sending) return;
    setInput('');
    onSend(q, lang, false);
  };

  // Inline mic directly inside the left side of the Q&A bar!
  const toggleInlineMic = () => {
    if (inlineListening) {
      try {
        recRef.current?.stop();
      } catch {}
      setInlineListening(false);
      return;
    }
    const w = window as any;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      onOpenVoice();
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = LANG_META[lang].speechCode;
      rec.interimResults = true;
      rec.onstart = () => setInlineListening(true);
      rec.onresult = (ev: any) => {
        let txt = '';
        for (let i = 0; i < ev.results.length; i++) {
          txt += ev.results[i][0]?.transcript || '';
        }
        setInput(txt.trim());
      };
      rec.onerror = () => setInlineListening(false);
      rec.onend = () => setInlineListening(false);
      recRef.current = rec;
      rec.start();
    } catch {
      onOpenVoice();
    }
  };

  const handleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    speakText(text, lang);
  };

  const handleTranslate = async (id: string, rawText: string, target: LangCode) => {
    setTranslatingId(id);
    try {
      const res = await api.translate(rawText, target);
      setTranslated((prev) => ({ ...prev, [id]: { text: res.text, lang: target } }));
    } catch {}
    setTranslatingId(null);
  };

  const labels = UI_LABELS[lang];

  return (
    <div className="space-y-4">
      <div className="hero-surface rounded-[26px] border border-line-2 shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-gold">
            <Sparkles className="h-3.5 w-3.5" /> Voice &amp; Chat Q&amp;A · Pushback Aware
          </span>
          <h2 className="font-display text-[20px] sm:text-[24px] uppercase leading-tight text-foreground mt-1">
            Ask Anything. Argue Back.
          </h2>
          <p className="text-[13px] text-muted mt-0.5">
            Speak or type in English, Hinglish, or हिन्दी — Tracy finds the exact matching files &amp; lines.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {enableVoice && (
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={onOpenVoice}
              className="min-h-[46px] px-4 py-2 rounded-2xl bg-gold hover:bg-gold-2 text-[#0B070D] text-[13px] font-extrabold inline-flex items-center gap-2 shadow-md"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0B070D] opacity-50" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#0B070D]" />
              </span>
              <Mic className="h-4 w-4" /> {labels.askByVoice}
            </motion.button>
          )}
          <button
            onClick={onClearChat}
            className="min-h-[46px] px-3.5 py-2 rounded-2xl bg-panel-2 hover:bg-line border border-line text-muted hover:text-foreground text-[12px] font-bold inline-flex items-center gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Live Language Switcher Bar */}
      {realtimeTranslate && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="label-caps inline-flex items-center gap-1 mr-1">
              <Languages className="h-3.5 w-3.5 text-gold" /> Language:
            </span>
            {(['en', 'hinglish', 'hi'] as LangCode[]).map((code) => (
              <button
                key={code}
                onClick={() => onChangeLang(code)}
                className={`min-h-[34px] px-3 py-1 rounded-full text-[12px] font-bold border transition-all ${
                  lang === code
                    ? 'bg-leaf text-snow border-emerald-500'
                    : 'bg-panel text-muted border-line hover:border-gold/40'
                }`}
              >
                {LANG_META[code].native}
              </button>
            ))}
          </div>
          <span className="text-[11px] font-mono text-gold">● {labels.translateLive}</span>
        </div>
      )}

      {/* Starter prompt pills */}
      <div className="flex flex-wrap gap-1.5">
        {SUGGESTIONS_BY_LANG[lang].map((s) => (
          <button
            key={s}
            onClick={() => onSend(s, lang, false)}
            disabled={sending}
            className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-panel hover:bg-gold/15 border border-line hover:border-gold/50 text-[12px] font-semibold text-muted hover:text-gold transition-colors"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Conversation thread (accessible live log for screen readers) */}
      <div
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label="Conversation history"
        className="rounded-[26px] bg-panel border border-line shadow-card p-4 sm:p-5 space-y-4 min-h-[320px]"
      >
        {workspace.messages.map((m) => {
          const shownText = translated[m.id]?.text || m.text;
          return (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[92%] sm:max-w-[82%] rounded-[20px] px-4 py-3 text-[13.5px] leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-gold text-[#0B070D] font-semibold rounded-br-md'
                    : 'bg-panel-2 border border-line text-foreground rounded-bl-md'
                }`}
              >
                <div className="whitespace-pre-line">{renderMarkdown(shownText)}</div>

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

                {m.role === 'assistant' && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-dim">
                      {m.engine || 'Tracy Engine'}
                      {translated[m.id] ? ` · ${LANG_META[translated[m.id].lang].native}` : ''}
                    </span>
                    <div className="flex items-center gap-1">
                      {enableTts && (
                        <button
                          onClick={() => handleSpeak(m.id, shownText)}
                          className="px-2 py-1 rounded-lg bg-ink-2 border border-line hover:border-gold text-[10.5px] font-bold text-muted hover:text-gold inline-flex items-center gap-1"
                        >
                          {speakingId === m.id ? <VolumeX className="h-3 w-3 text-gold" /> : <Volume2 className="h-3 w-3" />}
                          {speakingId === m.id ? labels.stop : labels.speakReply}
                        </button>
                      )}
                      {realtimeTranslate && (
                        <button
                          disabled={translatingId === m.id}
                          onClick={() =>
                            handleTranslate(
                              m.id,
                              m.text,
                              translated[m.id]?.lang === 'hi'
                                ? 'en'
                                : translated[m.id]?.lang === 'hinglish'
                                ? 'hi'
                                : 'hinglish'
                            )
                          }
                          className="px-2 py-1 rounded-lg bg-ink-2 border border-line hover:border-gold text-[10.5px] font-bold text-muted hover:text-gold inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <Languages className="h-3 w-3" />
                          {translatingId === m.id ? '…' : 'Translate'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-[20px] rounded-bl-md bg-panel-2 border border-line px-4 py-3 text-[13px] text-muted inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-gold animate-pulse" />
              Searching files &amp; citations ({LANG_META[lang].native})…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Q&A Input Bar with Animated Voice Mic Icon on the LEFT SIDE */}
      <form ref={composerRef} onSubmit={submit} className="flex items-center gap-2 scroll-mb-28">
        <div
          className={`flex-1 flex items-center gap-2 rounded-2xl bg-panel border px-2 py-1 shadow-sm transition-all ${
            inlineListening ? 'border-gold ring-2 ring-gold/30' : 'border-line-2 focus-within:border-gold'
          }`}
        >
          {enableVoice && (
            <button
              type="button"
              onClick={toggleInlineMic}
              title={labels.askByVoice}
              aria-label={labels.askByVoice}
              className={`relative h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                inlineListening
                  ? 'bg-gold text-[#0B070D]'
                  : 'bg-panel-2 text-gold border border-line hover:bg-gold/15'
              }`}
            >
              {inlineListening && (
                <span className="animate-ping absolute inset-0 rounded-xl bg-gold opacity-40" />
              )}
              <Mic className="h-4.5 w-4.5 relative z-10" />
            </button>
          )}
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={inlineListening ? labels.listening : LANG_META[lang].placeholder}
            className="flex-1 min-w-0 min-h-[42px] bg-transparent px-1 text-[14px] text-foreground placeholder:text-dim focus:outline-none"
          />
          {inlineListening && (
            <div className="hidden sm:flex items-center gap-0.5 pr-2">
              {[0, 1, 2, 3].map((i) => (
                <motion.span
                  key={i}
                  animate={{ height: [6, 18, 8, 16, 6] }}
                  transition={{ duration: 0.65, repeat: Infinity, delay: i * 0.1 }}
                  className="w-1 rounded-full bg-gold"
                />
              ))}
            </div>
          )}
        </div>
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="min-h-[52px] px-5 rounded-2xl bg-gold hover:bg-gold-2 disabled:opacity-45 text-[#0B070D] font-extrabold text-[13px] inline-flex items-center gap-1.5 shadow-sm transition-colors shrink-0"
        >
          <Send className="h-4 w-4" /> {labels.send}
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
