import React, { useEffect, useState } from 'react';
import { ArrowLeft, ShieldCheck, Printer, Download } from 'lucide-react';
import { api } from '../lib/api';
import { RedactedStorySnapshot } from '../types';
import { generateStandaloneStoryHtml } from '../lib/privacy';
import { StoryCardsGallery } from './StoryView';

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
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="max-w-md rounded-[26px] bg-panel border border-line p-8 text-center shadow-card">
          <h1 className="font-display text-[22px] uppercase text-foreground">Story Not Found</h1>
          <p className="text-[13.5px] text-muted mt-2">{error}</p>
          <button
            onClick={onBack}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-gold text-[#0B070D] text-[13px] font-extrabold"
          >
            Open Tracy
          </button>
        </div>
      </div>
    );
  }

  if (!snapshot) {
    return (
      <div className="min-h-dvh flex items-center justify-center text-muted text-[14px]">
        Loading shared story…
      </div>
    );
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
        <button
          onClick={onBack}
          className="text-[12.5px] font-bold text-muted hover:text-gold inline-flex items-center gap-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Built with Tracy
        </button>
        <div className="flex gap-2">
          <button
            onClick={download}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-panel border border-line text-[12px] font-bold text-foreground inline-flex items-center gap-1"
          >
            <Download className="h-3.5 w-3.5 text-gold" /> Save HTML
          </button>
          <button
            onClick={() => window.print()}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-panel border border-line text-[12px] font-bold text-foreground inline-flex items-center gap-1"
          >
            <Printer className="h-3.5 w-3.5 text-gold" /> Print
          </button>
        </div>
      </div>

      <header className="hero-surface rounded-[28px] border border-gold/35 p-7 shadow-card">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-good/15 border border-good/35 text-[11px] font-bold uppercase tracking-wider text-good mb-3">
          <ShieldCheck className="h-3.5 w-3.5" /> Public-Safe Edition · {snapshot.strippedCount} Stripped
        </span>
        <h1 className="font-display text-[24px] sm:text-[32px] uppercase leading-[1.1] text-foreground">
          {snapshot.title}
        </h1>
        <p className="text-[14px] text-muted mt-2">{snapshot.subtitle}</p>
      </header>

      <StoryCardsGallery slides={snapshot.slides} defaultMode="swipe" />
    </div>
  );
};
