import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, MicOff, Send, Sparkles, Languages } from 'lucide-react';
import { LangCode } from '../types';
import { LANG_META, UI_LABELS } from '../lib/i18n';

interface VoiceDrawerBodyProps {
  lang: LangCode;
  onChangeLang: (lang: LangCode) => void;
  autoSend: boolean;
  autoStart?: boolean;
  onSubmit: (transcript: string, lang: LangCode) => void;
  onClose: () => void;
}

const SAMPLE_BY_LANG: Record<LangCode, string[]> = {
  en: [
    'What went on in this month?',
    'Which months drained me most, and why?',
    'Find my expense CSV notes',
  ],
  hinglish: [
    'Is mahine kya hua?',
    'Kaun se months sabse tiring the?',
    'Kharch aur budget CSV me kya dikha?',
  ],
  hi: [
    'इस महीने क्या हुआ?',
    'कौन से महीने सबसे ज़्यादा थकाने वाले थे?',
    'मेरे खर्च और कैलेंडर में क्या दिखा?',
  ],
};

function getSpeechRecognitionCtor(): any {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const VoiceDrawerBody: React.FC<VoiceDrawerBodyProps> = ({
  lang,
  onChangeLang,
  autoSend,
  autoStart = true,
  onSubmit,
  onClose,
}) => {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState('');
  const [supported, setSupported] = useState(true);
  const recRef = useRef<any>(null);
  const finalRef = useRef('');

  const stopRec = () => {
    try {
      recRef.current?.stop();
    } catch {}
    setListening(false);
  };

  const startRec = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSupported(false);
      setError('Live mic recognition works best in Chrome / Edge. You can also tap a sample or type below.');
      return;
    }
    setError('');
    finalRef.current = '';
    setTranscript('');
    setInterim('');

    try {
      const rec = new Ctor();
      rec.lang = LANG_META[lang]?.speechCode || 'en-IN';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onstart = () => setListening(true);
      rec.onresult = (event: any) => {
        let finalStr = '';
        let interimStr = '';
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) finalStr += piece + ' ';
          else interimStr += piece;
        }
        if (finalStr.trim()) {
          finalRef.current = finalStr.trim();
          setTranscript(finalStr.trim());
        }
        setInterim(interimStr.trim());
      };
      rec.onerror = (ev: any) => {
        setListening(false);
        if (ev.error === 'not-allowed') {
          setError('Microphone permission blocked. Allow mic access in browser settings or type below.');
        } else if (ev.error !== 'aborted' && ev.error !== 'no-speech') {
          setError(`Mic status: ${ev.error}. Tap orb to retry or type below.`);
        }
      };
      rec.onend = () => {
        setListening(false);
        const text = finalRef.current.trim();
        if (autoSend && text) {
          onSubmit(text, lang);
          onClose();
        }
      };

      recRef.current = rec;
      rec.start();
    } catch (e: any) {
      setListening(false);
      setError(e?.message || 'Could not start microphone.');
    }
  };

  useEffect(() => {
    if (autoStart) {
      const t = window.setTimeout(() => startRec(), 180);
      return () => {
        window.clearTimeout(t);
        stopRec();
      };
    }
    return () => stopRec();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLangSwitch = (next: LangCode) => {
    stopRec();
    onChangeLang(next);
  };

  const displayText = [transcript, interim].filter(Boolean).join(' ').trim();
  const labels = UI_LABELS[lang];

  return (
    <div className="space-y-5">
      {/* Language switcher */}
      <div className="flex items-center justify-center gap-1.5 flex-wrap">
        <Languages className="h-4 w-4 text-gold mr-1" />
        {(['en', 'hinglish', 'hi'] as LangCode[]).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => handleLangSwitch(code)}
            className={`min-h-[38px] px-3.5 rounded-full text-[12px] font-bold border transition-all ${
              lang === code
                ? 'bg-gold text-[#0B070D] border-gold'
                : 'bg-panel-2 text-muted border-line hover:border-gold/40'
            }`}
          >
            {LANG_META[code].native}
          </button>
        ))}
      </div>

      {/* Animated Glowing Mic Orb + Waveform */}
      <div className="flex flex-col items-center py-3">
        <div className="relative flex items-center justify-center h-32 w-32">
          {listening && (
            <>
              <motion.span
                initial={{ scale: 0.9, opacity: 0.6 }}
                animate={{ scale: 1.75, opacity: 0 }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full border-2 border-gold"
              />
              <motion.span
                initial={{ scale: 0.9, opacity: 0.5 }}
                animate={{ scale: 1.45, opacity: 0 }}
                transition={{ duration: 1.4, delay: 0.45, repeat: Infinity, ease: 'easeOut' }}
                className="absolute inset-0 rounded-full bg-gold/20"
              />
            </>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => (listening ? stopRec() : startRec())}
            aria-label={listening ? 'Stop listening' : 'Start listening'}
            className={`relative z-10 h-24 w-24 rounded-full flex items-center justify-center shadow-xl transition-all border-2 ${
              listening
                ? 'bg-gold text-[#0B070D] border-gold-2'
                : 'bg-panel-2 text-gold border-gold/50 hover:bg-gold/15'
            }`}
          >
            {listening ? <Mic className="h-9 w-9" /> : supported ? <Mic className="h-9 w-9" /> : <MicOff className="h-9 w-9" />}
          </motion.button>
        </div>

        {/* Equalizer waveform bars */}
        <div className="h-10 flex items-center justify-center gap-1 mt-2">
          {Array.from({ length: 14 }).map((_, i) => (
            <motion.span
              key={i}
              animate={
                listening
                  ? {
                      height: [8, 18 + ((i * 13) % 24), 10, 28 - ((i * 7) % 16), 8],
                    }
                  : { height: 6 }
              }
              transition={
                listening
                  ? { duration: 0.85 + (i % 4) * 0.12, repeat: Infinity, ease: 'easeInOut', delay: i * 0.04 }
                  : { duration: 0.2 }
              }
              className={`w-1.5 rounded-full ${listening ? 'bg-gold' : 'bg-line-2'}`}
              style={{ height: 6 }}
            />
          ))}
        </div>

        <p className="text-[13px] font-bold text-foreground mt-2">
          {listening ? labels.listening : labels.tapToSpeak}
        </p>
        <p className="text-[11px] font-mono text-muted mt-0.5">
          {LANG_META[lang].label} · {LANG_META[lang].speechCode} · Searches all Vault files
        </p>
      </div>

      {/* Live transcript / editable text */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <input
            value={displayText}
            onChange={(e) => {
              setInterim('');
              setTranscript(e.target.value);
              finalRef.current = e.target.value;
            }}
            placeholder={LANG_META[lang].placeholder}
            className="flex-1 min-h-[48px] rounded-2xl bg-ink-2 border border-gold/40 px-4 text-[14px] text-foreground placeholder:text-dim focus:border-gold focus:outline-none"
          />
          <button
            type="button"
            disabled={!displayText}
            onClick={() => {
              stopRec();
              onSubmit(displayText, lang);
              onClose();
            }}
            className="min-h-[48px] px-4 rounded-2xl bg-gold hover:bg-gold-2 disabled:opacity-40 text-[#0B070D] font-extrabold text-[13px] inline-flex items-center gap-1.5 shrink-0"
          >
            <Send className="h-4 w-4" /> {labels.send}
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-gold/10 border border-gold/30 px-3 py-2 text-[12px] text-gold">
            {error}
          </div>
        )}
      </div>

      {/* One-tap voice sample chips */}
      <div className="space-y-1.5">
        <div className="label-caps flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-gold" /> Try asking in {LANG_META[lang].label}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_BY_LANG[lang].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                stopRec();
                onSubmit(q, lang);
                onClose();
              }}
              className="min-h-[36px] px-3 py-1 rounded-full bg-panel-2 hover:bg-gold/15 border border-line hover:border-gold/50 text-[12px] font-semibold text-foreground transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
