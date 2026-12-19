import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  Share2,
  ShieldCheck,
  Eye,
  Lock,
} from 'lucide-react';
import { Citation, PrivacyRules, RedactedStorySnapshot, WorkspaceState } from '../types';
import { buildRedactedStorySnapshot, generateStandaloneStoryHtml } from '../lib/privacy';
import { CitationChip } from '../components/CitationChip';

interface StoryViewProps {
  workspace: WorkspaceState;
  publishing: boolean;
  onUpdatePrivacy: (rules: PrivacyRules) => void;
  onOpenPrivacyAudit: (snapshot: RedactedStorySnapshot) => void;
  onPublishShare: (snapshot: RedactedStorySnapshot) => void;
  onCitationClick: (citation: Citation) => void;
}

const SLIDE_ACCENT: Record<string, string> = {
  terra: 'border-t-terra text-terra',
  pattern: 'border-t-pattern text-pattern',
  turn: 'border-t-turn text-turn',
  blind: 'border-t-blind text-blind',
  ink: 'border-t-ink text-ink',
};

export const StoryView: React.FC<StoryViewProps> = ({
  workspace,
  publishing,
  onUpdatePrivacy,
  onOpenPrivacyAudit,
  onPublishShare,
  onCitationClick,
}) => {
  const [copied, setCopied] = useState(false);

  const snapshot = useMemo(() => buildRedactedStorySnapshot(workspace), [workspace]);

  const toggleRule = (key: keyof Pick<PrivacyRules, 'stripPrivateTags' | 'stripWholePrivateDocs' | 'stripEmails' | 'stripPhones' | 'stripAmounts'>) => {
    onUpdatePrivacy({
      ...workspace.privacyRules,
      [key]: !workspace.privacyRules[key],
    });
  };

  const handleDownload = () => {
    const html = generateStandaloneStoryHtml(snapshot);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tracy-story-${workspace.year}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyLink = () => {
    if (!workspace.publishedShare?.url) return;
    navigator.clipboard?.writeText(workspace.publishedShare.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Privacy Shield Control Card */}
      <section className="rounded-[26px] bg-ink text-paper p-5 sm:p-6 shadow-card no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[11px] font-bold uppercase tracking-wider text-emerald-200 mb-2">
              <ShieldCheck className="h-3.5 w-3.5" /> Privacy Shield Active · {snapshot.strippedCount} items stripped
            </span>
            <h2 className="font-display text-[32px] sm:text-[38px] leading-[1.04]">
              Your shareable story — minus everything private.
            </h2>
            <p className="text-[13px] text-stone-300 mt-1.5 max-w-xl">
              Locked files, <code className="font-mono text-amber-200">[PRIVATE]</code> blocks, emails, and phones are physically removed before publishing a link.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={() => onOpenPrivacyAudit(snapshot)}
              className="px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-paper font-semibold text-[13px] inline-flex items-center gap-1.5 transition-colors"
            >
              <Eye className="h-4 w-4" /> Audit Stripped ({snapshot.strippedCount})
            </button>
            <button
              onClick={() => onPublishShare(snapshot)}
              disabled={publishing}
              className="px-4 py-2.5 rounded-2xl bg-terra hover:bg-terra-deep text-white font-semibold text-[13px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Share2 className="h-4 w-4" /> {publishing ? 'Publishing…' : 'Publish Safe Link'}
            </button>
          </div>
        </div>

        {/* Toggle pills */}
        <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap gap-2">
          {[
            { key: 'stripWholePrivateDocs', label: 'Locked files' },
            { key: 'stripPrivateTags', label: '[PRIVATE] & #private' },
            { key: 'stripEmails', label: 'Emails' },
            { key: 'stripPhones', label: 'Phones' },
            { key: 'stripAmounts', label: 'Currency amounts' },
          ].map((rule) => {
            const on = workspace.privacyRules[rule.key as keyof PrivacyRules] as boolean;
            return (
              <button
                key={rule.key}
                onClick={() => toggleRule(rule.key as any)}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                  on
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-100'
                    : 'bg-white/5 border-white/20 text-stone-400'
                }`}
              >
                <Lock className="h-3 w-3" /> {rule.label}: {on ? 'ON' : 'OFF'}
              </button>
            );
          })}
        </div>

        {/* Published share URL banner */}
        {workspace.publishedShare && (
          <div className="mt-4 rounded-2xl bg-white/10 border border-white/20 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-bold">
                Live Public-Safe Link Ready
              </div>
              <div className="font-mono text-[12.5px] text-white truncate">
                {workspace.publishedShare.url}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleCopyLink}
                className="px-3 py-1.5 rounded-xl bg-white text-ink text-[12px] font-semibold inline-flex items-center gap-1"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <a
                href={workspace.publishedShare.url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl bg-terra text-white text-[12px] font-semibold inline-flex items-center gap-1"
              >
                Open <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </section>

      {/* Export actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <span className="text-[12px] font-semibold text-ink-muted uppercase tracking-wider">
          Preview · {snapshot.slides.length} editorial cards (Safe View)
        </span>
        <div className="flex gap-2">
          <button
            onClick={handleDownload}
            className="px-3 py-1.5 rounded-xl bg-[#FFFDF9] border border-stone-200 hover:border-ink text-[12px] font-semibold text-ink inline-flex items-center gap-1.5"
          >
            <Download className="h-3.5 w-3.5" /> Download HTML
          </button>
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-xl bg-[#FFFDF9] border border-stone-200 hover:border-ink text-[12px] font-semibold text-ink inline-flex items-center gap-1.5"
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      {/* Editorial story cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {snapshot.slides.map((slide, idx) => {
          const accent = SLIDE_ACCENT[slide.accent] || SLIDE_ACCENT.terra;
          return (
            <article
              key={slide.id}
              className={`rounded-[26px] bg-[#FFFDF9] border border-stone-200/90 border-t-[5px] ${accent.split(' ')[0]} p-6 shadow-card flex flex-col justify-between ${
                idx === 0 ? 'md:col-span-2' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.09em] mb-3">
                  <span className={accent.split(' ')[1]}>{slide.kicker}</span>
                  <span className="font-mono text-ink-muted">
                    0{idx + 1} / 0{snapshot.slides.length}
                  </span>
                </div>
                <h3
                  className={`font-display leading-[1.06] text-ink ${
                    idx === 0 ? 'text-[36px] sm:text-[46px]' : 'text-[28px] sm:text-[32px]'
                  }`}
                >
                  {slide.headline}
                </h3>
                <p className="mt-3 text-[14px] text-ink-soft leading-relaxed whitespace-pre-line">
                  {slide.body}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-stone-200/70 space-y-3">
                {slide.stat && (
                  <div className="inline-flex items-baseline gap-2.5 bg-stone-50 border border-stone-200/80 px-3.5 py-2 rounded-2xl">
                    <span className={`text-[22px] font-bold ${accent.split(' ')[1]}`}>{slide.stat}</span>
                    <span className="text-[12px] text-ink-muted">{slide.statLabel}</span>
                  </div>
                )}
                {slide.citations.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {slide.citations.map((c) => (
                      <CitationChip key={c.id} citation={c} onClick={onCitationClick} compact />
                    ))}
                  </div>
                )}
                {slide.honestCaveat && (
                  <p className="text-[11.5px] text-slate-600 italic">Note: {slide.honestCaveat}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
