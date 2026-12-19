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
  terra: 'border-t-[#FFB020] text-gold',
  pattern: 'border-t-[#10B981] text-good',
  turn: 'border-t-[#3B82F6] text-info',
  blind: 'border-t-[#EF4444] text-bad',
  ink: 'border-t-[#C2185B] text-rose',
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

  const toggleRule = (
    key: keyof Pick<PrivacyRules, 'stripPrivateTags' | 'stripWholePrivateDocs' | 'stripEmails' | 'stripPhones' | 'stripAmounts'>
  ) => {
    onUpdatePrivacy({ ...workspace.privacyRules, [key]: !workspace.privacyRules[key] });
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
      <section className="hero-surface rounded-[26px] border border-gold/30 p-5 sm:p-6 shadow-card no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-good/15 border border-good/35 text-[10.5px] font-bold uppercase tracking-wider text-good mb-2">
              <ShieldCheck className="h-3.5 w-3.5" /> Privacy Shield · {snapshot.strippedCount} Stripped
            </span>
            <h2 className="font-display text-[22px] sm:text-[26px] uppercase leading-[1.1] text-foreground">
              Shareable Story, Zero Leaks.
            </h2>
            <p className="text-[13px] text-muted mt-1.5 max-w-xl">
              Locked files, <code className="font-mono text-gold">[PRIVATE]</code> blocks, emails, and phones are physically omitted before publishing.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={() => onOpenPrivacyAudit(snapshot)}
              className="min-h-[46px] px-4 py-2 rounded-2xl bg-panel-2 hover:bg-line border border-line-2 text-foreground font-bold text-[13px] inline-flex items-center gap-1.5"
            >
              <Eye className="h-4 w-4 text-gold" /> Audit ({snapshot.strippedCount})
            </button>
            <button
              onClick={() => onPublishShare(snapshot)}
              disabled={publishing}
              className="min-h-[46px] px-4 py-2 rounded-2xl bg-gold hover:bg-gold-2 text-[#0B070D] font-extrabold text-[13px] inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Share2 className="h-4 w-4" /> {publishing ? 'Publishing…' : 'Publish Safe Link'}
            </button>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-line flex flex-wrap gap-2">
          {[
            { key: 'stripWholePrivateDocs', label: 'Locked files' },
            { key: 'stripPrivateTags', label: '[PRIVATE]' },
            { key: 'stripEmails', label: 'Emails' },
            { key: 'stripPhones', label: 'Phones' },
            { key: 'stripAmounts', label: 'Amounts' },
          ].map((rule) => {
            const on = workspace.privacyRules[rule.key as keyof PrivacyRules] as boolean;
            return (
              <button
                key={rule.key}
                onClick={() => toggleRule(rule.key as any)}
                className={`min-h-[36px] px-3 py-1 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 border transition-colors ${
                  on ? 'bg-leaf text-snow border-emerald-500' : 'bg-panel-2 border-line text-muted'
                }`}
              >
                <Lock className="h-3 w-3" /> {rule.label}: {on ? 'ON' : 'OFF'}
              </button>
            );
          })}
        </div>

        {workspace.publishedShare && (
          <div className="mt-4 rounded-2xl bg-ink-2 border border-good/40 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] uppercase tracking-wider text-good font-extrabold">
                Live Public-Safe Link Ready
              </div>
              <div className="font-mono text-[12.5px] text-foreground truncate">
                {workspace.publishedShare.url}
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={handleCopyLink}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-panel-2 border border-line-2 text-foreground text-[12px] font-bold inline-flex items-center gap-1"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-good" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <a
                href={workspace.publishedShare.url}
                target="_blank"
                rel="noreferrer"
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-gold text-[#0B070D] text-[12px] font-extrabold inline-flex items-center gap-1"
              >
                Open <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <span className="label-caps">Preview · {snapshot.slides.length} Public-Safe Cards</span>
        <div className="flex gap-2">
          <button
            onClick={handleDownload}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-panel border border-line-2 hover:border-gold text-[12px] font-bold text-foreground inline-flex items-center gap-1.5"
          >
            <Download className="h-3.5 w-3.5 text-gold" /> Download HTML
          </button>
          <button
            onClick={() => window.print()}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-panel border border-line-2 hover:border-gold text-[12px] font-bold text-foreground inline-flex items-center gap-1.5"
          >
            <Printer className="h-3.5 w-3.5 text-gold" /> Print / PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {snapshot.slides.map((slide, idx) => {
          const accent = SLIDE_ACCENT[slide.accent] || SLIDE_ACCENT.terra;
          return (
            <article
              key={slide.id}
              className={`rounded-[26px] bg-panel border border-line border-t-[5px] ${accent.split(' ')[0]} p-6 shadow-card flex flex-col justify-between ${
                idx === 0 ? 'md:col-span-2' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.12em] mb-3">
                  <span className={accent.split(' ')[1]}>{slide.kicker}</span>
                  <span className="font-mono text-dim">
                    0{idx + 1} / 0{snapshot.slides.length}
                  </span>
                </div>
                <h3
                  className={`font-display uppercase leading-[1.12] text-foreground ${
                    idx === 0 ? 'text-[22px] sm:text-[30px]' : 'text-[17px] sm:text-[20px]'
                  }`}
                >
                  {slide.headline}
                </h3>
                <p className="mt-3 text-[14px] text-muted leading-relaxed whitespace-pre-line">
                  {slide.body}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-line space-y-3">
                {slide.stat && (
                  <div className="inline-flex items-baseline gap-2.5 bg-panel-2 border border-line px-3.5 py-2 rounded-2xl">
                    <span className={`font-display text-[19px] ${accent.split(' ')[1]}`}>{slide.stat}</span>
                    <span className="text-[12px] text-muted">{slide.statLabel}</span>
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
                  <p className="text-[11.5px] text-dim italic">Note: {slide.honestCaveat}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
