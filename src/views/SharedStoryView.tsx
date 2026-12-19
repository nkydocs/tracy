import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck, Printer, Download } from 'lucide-react';
import { api } from '../lib/api';
import { RedactedStorySnapshot } from '../types';
import { generateStandaloneStoryHtml } from '../lib/privacy';

export const SharedStoryView: React.FC<{ slug: string; onBack: () => void }> = ({ slug, onBack }) => {
  const [snapshot, setSnapshot] = useState<RedactedStorySnapshot | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getShare(slug)
      .then((res) => setSnapshot(res.snapshot))
      .catch((err) => setError(err.message));
  }, [slug]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md rounded-[26px] bg-[#FFFDF9] border border-stone-200 p-8 text-center shadow-card">
          <h1 className="font-display text-[32px] text-ink">Story Not Found</h1>
          <p className="text-[13.5px] text-ink-soft mt-2">{error}</p>
          <button onClick={onBack} className="mt-5 px-5 py-2.5 rounded-xl bg-ink text-paper text-[13px] font-semibold">
            Open Tracy
          </button>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    return <div className="min-h-screen flex items-center justify-center text-ink-muted text-[14px]">Loading shared story…</div>;
  }

  const download = () => {
    const html = generateStandaloneStoryHtml(snapshot);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tracy-story-${slug}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <button onClick={onBack} className="text-[12.5px] font-semibold text-ink-muted hover:text-ink inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" /> Built with Tracy
        </button>
        <div className="flex gap-2">
          <button onClick={download} className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-[12px] font-semibold inline-flex items-center gap-1">
            <Download className="h-3.5 w-3.5" /> Save HTML
          </button>
          <button onClick={() => window.print()} className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-[12px] font-semibold inline-flex items-center gap-1">
            <Printer className="h-3.5 w-3.5" /> Print
          </button>
        </div>
      </div>

      <header className="rounded-[28px] bg-ink text-paper p-7 shadow-card">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[11px] font-bold uppercase tracking-wider text-emerald-200 mb-3">
          <ShieldCheck className="h-3.5 w-3.5" /> Public-Safe Edition · {snapshot.strippedCount} Private Items Stripped
        </span>
        <h1 className="font-display text-[38px] sm:text-[48px] leading-[1.04]">{snapshot.title}</h1>
        <p className="text-[14px] text-stone-300 mt-2">{snapshot.subtitle}</p>
      </header>

      <div className="space-y-4">
        {snapshot.slides.map((s, idx) => (
          <article key={s.id} className="rounded-[24px] bg-[#FFFDF9] border border-stone-200 p-6 shadow-card">
            <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider text-terra mb-2">
              <span>{s.kicker}</span>
              <span className="font-mono text-ink-muted">0{idx + 1} / 0{snapshot.slides.length}</span>
            </div>
            <h2 className="font-display text-[30px] leading-tight text-ink">{s.headline}</h2>
            <p className="mt-2.5 text-[14.5px] text-ink-soft leading-relaxed whitespace-pre-line">{s.body}</p>
            {s.stat && (
              <div className="mt-4 inline-flex items-baseline gap-2 bg-stone-50 border border-stone-200 px-3.5 py-2 rounded-xl">
                <span className="text-[20px] font-bold text-ink">{s.stat}</span>
                <span className="text-[12px] text-ink-muted">{s.statLabel}</span>
              </div>
            )}
            {s.citations.length > 0 && (
              <div className="mt-4 pt-3 border-t border-stone-200 space-y-1.5">
                {s.citations.map((c) => (
                  <div key={c.id} className="text-[11.5px] font-mono bg-stone-50 rounded-lg px-2.5 py-1.5 text-ink-soft">
                    <b>{c.sourceName}:{c.lineStart}</b> — “{c.quote}”
                  </div>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};
