import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Download, FileText, Lock, Printer, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';

export const SharedFileView: React.FC<{ slug: string; onBack: () => void }> = ({ slug, onBack }) => {
  const [data, setData] = useState<{
    enabled: boolean;
    updatedAt: string;
    file: {
      name: string;
      kind: string;
      dateRange: string;
      lineCount: number;
      strippedCount: number;
      content: string;
    };
  } | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api
      .getPublicFile(slug)
      .then((res) => setData(res))
      .catch((err) => setError(err.message));
  }, [slug]);

  if (error) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-[26px] bg-panel border border-line p-8 text-center shadow-card space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-bad/15 text-bad mx-auto flex items-center justify-center">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-display text-[20px] uppercase text-foreground">Link Unavailable</h1>
          <p className="text-[13.5px] text-muted">{error}</p>
          <button
            onClick={onBack}
            className="mt-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-gold text-[#0B070D] text-[13px] font-extrabold"
          >
            Open Tracy
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-dvh flex items-center justify-center text-muted text-[14px] font-mono">
        Loading shared file…
      </div>
    );
  }

  const lines = data.file.content.split('\n');

  const copyContent = () => {
    navigator.clipboard?.writeText(data.file.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const downloadFile = () => {
    const blob = new Blob([data.file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = data.file.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <button
          onClick={onBack}
          className="text-[12.5px] font-bold text-muted hover:text-gold inline-flex items-center gap-1"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Built with Tracy
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={copyContent}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-panel border border-line text-[12px] font-bold text-foreground inline-flex items-center gap-1"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-good" /> : <Copy className="h-3.5 w-3.5 text-gold" />}
            {copied ? 'Copied' : 'Copy Text'}
          </button>
          <button
            onClick={downloadFile}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-panel border border-line text-[12px] font-bold text-foreground inline-flex items-center gap-1"
          >
            <Download className="h-3.5 w-3.5 text-gold" /> Download
          </button>
          <button
            onClick={() => window.print()}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-panel border border-line text-[12px] font-bold text-foreground inline-flex items-center gap-1"
          >
            <Printer className="h-3.5 w-3.5 text-gold" /> Print
          </button>
        </div>
      </div>

      <header className="hero-surface rounded-[26px] border border-gold/35 p-6 shadow-card space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-good/15 border border-good/35 text-[10.5px] font-bold uppercase tracking-wider text-good inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Public Single-File View
          </span>
          {data.file.strippedCount > 0 && (
            <span className="px-2.5 py-1 rounded-full bg-gold/15 border border-gold/35 text-[10.5px] font-bold uppercase tracking-wider text-gold">
              {data.file.strippedCount} Private Line{data.file.strippedCount === 1 ? '' : 's'} Stripped
            </span>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <FileText className="h-6 w-6 text-gold shrink-0" />
          <h1 className="font-display text-[20px] sm:text-[26px] uppercase text-foreground break-all">
            {data.file.name}
          </h1>
        </div>
        <p className="text-[12px] font-mono text-muted">
          {data.file.kind} · {data.file.lineCount} lines · {data.file.dateRange}
        </p>
      </header>

      <section className="rounded-[24px] bg-[#0B070D] border border-line-2 text-stone-200 p-4 font-mono text-[12px] overflow-x-auto shadow-card space-y-1">
        {lines.map((line, i) => {
          const isRedacted = line.includes('[private passage removed]');
          return (
            <div
              key={i}
              className={`flex gap-3 px-2 py-0.5 rounded ${
                isRedacted ? 'bg-amber-500/15 text-amber-300 italic' : ''
              }`}
            >
              <span className="w-7 text-right opacity-45 select-none shrink-0">{i + 1}</span>
              <span className="whitespace-pre-wrap break-words flex-1">{line || ' '}</span>
            </div>
          );
        })}
      </section>
    </div>
  );
};
