import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, PanInfo } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  GalleryHorizontal,
  LayoutGrid,
  List,
  Lock,
  Pause,
  Play,
  Printer,
  Share2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Citation, PrivacyRules, RedactedStorySnapshot, StorySlide, WorkspaceState } from '../types';
import { buildRedactedStorySnapshot, generateStandaloneStoryHtml } from '../lib/privacy';
import { CitationChip } from '../components/CitationChip';

export type StoryLayoutMode = 'grid' | 'list' | 'carousel' | 'swipe';

interface StoryViewProps {
  workspace: WorkspaceState;
  publishing: boolean;
  onUpdatePrivacy: (rules: PrivacyRules) => void;
  onOpenPrivacyAudit: (snapshot: RedactedStorySnapshot) => void;
  onPublishShare: (snapshot: RedactedStorySnapshot) => void;
  onCitationClick: (citation: Citation) => void;
}

const SLIDE_ACCENT: Record<string, { borderTop: string; borderLeft: string; text: string; bg: string; bar: string }> = {
  terra: { borderTop: 'border-t-[#FFB020]', borderLeft: 'border-l-[#FFB020]', text: 'text-gold', bg: 'bg-gold/15 border-gold/30', bar: 'bg-gold' },
  pattern: { borderTop: 'border-t-[#10B981]', borderLeft: 'border-l-[#10B981]', text: 'text-good', bg: 'bg-good/15 border-good/30', bar: 'bg-good' },
  turn: { borderTop: 'border-t-[#3B82F6]', borderLeft: 'border-l-[#3B82F6]', text: 'text-info', bg: 'bg-info/15 border-info/30', bar: 'bg-info' },
  blind: { borderTop: 'border-t-[#EF4444]', borderLeft: 'border-l-[#EF4444]', text: 'text-bad', bg: 'bg-bad/15 border-bad/30', bar: 'bg-bad' },
  ink: { borderTop: 'border-t-[#C2185B]', borderLeft: 'border-l-[#C2185B]', text: 'text-rose', bg: 'bg-berry/15 border-berry/30', bar: 'bg-rose' },
};

export const StoryCardsGallery: React.FC<{
  slides: StorySlide[];
  onCitationClick?: (citation: Citation) => void;
  defaultMode?: StoryLayoutMode;
}> = ({ slides, onCitationClick, defaultMode = 'grid' }) => {
  const [mode, setMode] = useState<StoryLayoutMode>(defaultMode);
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);

  const safeIdx = Math.min(activeIdx, Math.max(0, slides.length - 1));

  // Auto-advance timer in Story Swipe mode when Playing
  useEffect(() => {
    if (mode !== 'swipe' || !playing || slides.length <= 1) return;
    const t = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(t);
  }, [mode, playing, slides.length]);

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, next));
    setActiveIdx(clamped);
    if (mode === 'carousel' && carouselRef.current) {
      const child = carouselRef.current.children[clamped] as HTMLElement | undefined;
      child?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const handleSwipeEnd = (_: any, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -300) {
      if (safeIdx < slides.length - 1) goTo(safeIdx + 1);
    } else if (info.offset.x > 60 || info.velocity.x > 300) {
      if (safeIdx > 0) goTo(safeIdx - 1);
    }
  };

  const modes: Array<{ key: StoryLayoutMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { key: 'grid', label: 'Grid', icon: LayoutGrid },
    { key: 'list', label: 'List', icon: List },
    { key: 'carousel', label: 'Carousel', icon: GalleryHorizontal },
    { key: 'swipe', label: 'Story', icon: Smartphone },
  ];

  const renderCardMeta = (slide: StorySlide, accent: (typeof SLIDE_ACCENT)[string]) => (
    <div className="mt-5 pt-4 border-t border-line space-y-3">
      {slide.stat && (
        <div className="inline-flex items-baseline gap-2.5 bg-panel-2 border border-line px-3.5 py-2 rounded-2xl">
          <span className={`font-display text-[19px] ${accent.text}`}>{slide.stat}</span>
          <span className="text-[12px] text-muted">{slide.statLabel}</span>
        </div>
      )}
      {slide.citations.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {slide.citations.map((c) =>
            onCitationClick ? (
              <CitationChip key={c.id} citation={c} onClick={onCitationClick} compact />
            ) : (
              <span
                key={c.id}
                className="inline-flex items-center px-2.5 py-1 rounded-lg bg-ink-2 border border-line text-[11px] font-mono text-muted"
              >
                {c.sourceName}:{c.lineStart}
              </span>
            )
          )}
        </div>
      )}
      {slide.honestCaveat && <p className="text-[11.5px] text-dim italic">Note: {slide.honestCaveat}</p>}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <span className="label-caps">Preview · {slides.length} Public-Safe Cards</span>
        <div
          className="inline-flex items-center gap-1 p-1 rounded-full bg-panel border border-line shadow-sm"
          role="group"
          aria-label="Story layout mode"
        >
          {modes.map((m) => {
            const Icon = m.icon;
            const active = mode === m.key;
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  setMode(m.key);
                  setPlaying(false);
                }}
                className={`min-h-[34px] px-3 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1.5 transition-all ${
                  active ? 'bg-gold text-[#0B070D]' : 'text-muted hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MODE 1: GRID */}
      {mode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {slides.map((slide, idx) => {
            const accent = SLIDE_ACCENT[slide.accent] || SLIDE_ACCENT.terra;
            return (
              <article
                key={slide.id}
                className={`rounded-[26px] bg-panel border border-line border-t-[5px] ${accent.borderTop} p-6 shadow-card flex flex-col justify-between ${
                  idx === 0 ? 'md:col-span-2' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.12em] mb-3">
                    <span className={accent.text}>{slide.kicker}</span>
                    <span className="font-mono text-dim">
                      0{idx + 1} / 0{slides.length}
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
                {renderCardMeta(slide, accent)}
              </article>
            );
          })}
        </div>
      )}

      {/* MODE 2: LIST */}
      {mode === 'list' && (
        <div className="space-y-3">
          {slides.map((slide, idx) => {
            const accent = SLIDE_ACCENT[slide.accent] || SLIDE_ACCENT.terra;
            return (
              <article
                key={slide.id}
                className={`rounded-[22px] bg-panel border border-line border-l-[5px] ${accent.borderLeft} p-5 shadow-card flex flex-col sm:flex-row sm:items-start gap-4`}
              >
                <div className={`h-11 w-11 rounded-2xl border flex items-center justify-center font-display text-[15px] shrink-0 ${accent.bg} ${accent.text}`}>
                  0{idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <span className={`text-[10.5px] font-bold uppercase tracking-[0.12em] ${accent.text}`}>
                      {slide.kicker}
                    </span>
                    {slide.stat && (
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${accent.bg} ${accent.text}`}>
                        {slide.stat} · {slide.statLabel}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-[17px] uppercase leading-snug text-foreground">
                    {slide.headline}
                  </h3>
                  <p className="mt-2 text-[13.5px] text-muted leading-relaxed whitespace-pre-line">
                    {slide.body}
                  </p>
                  {slide.citations.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {slide.citations.map((c) =>
                        onCitationClick ? (
                          <CitationChip key={c.id} citation={c} onClick={onCitationClick} compact />
                        ) : (
                          <span key={c.id} className="px-2 py-0.5 rounded-lg bg-ink-2 border border-line text-[11px] font-mono text-muted">
                            {c.sourceName}:{c.lineStart}
                          </span>
                        )
                      )}
                    </div>
                  )}
                  {slide.honestCaveat && (
                    <p className="mt-2 text-[11.5px] text-dim italic">Note: {slide.honestCaveat}</p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* MODE 3: CAROUSEL */}
      {mode === 'carousel' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-mono text-muted">
              Card 0{safeIdx + 1} / 0{slides.length} · Scroll or tap arrows
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => goTo(safeIdx - 1)}
                disabled={safeIdx === 0}
                aria-label="Previous card"
                className="h-9 w-9 rounded-full bg-panel border border-line hover:border-gold disabled:opacity-35 flex items-center justify-center text-foreground"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => goTo(safeIdx + 1)}
                disabled={safeIdx === slides.length - 1}
                aria-label="Next card"
                className="h-9 w-9 rounded-full bg-panel border border-line hover:border-gold disabled:opacity-35 flex items-center justify-center text-foreground"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3 -mx-1 px-1"
          >
            {slides.map((slide, idx) => {
              const accent = SLIDE_ACCENT[slide.accent] || SLIDE_ACCENT.terra;
              return (
                <article
                  key={slide.id}
                  onClick={() => setActiveIdx(idx)}
                  className={`snap-center shrink-0 w-[86%] sm:w-[70%] md:w-[54%] rounded-[26px] bg-panel border border-t-[5px] ${accent.borderTop} ${
                    safeIdx === idx ? 'border-gold/60' : 'border-line'
                  } p-6 shadow-card flex flex-col justify-between transition-all`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.12em] mb-3">
                      <span className={accent.text}>{slide.kicker}</span>
                      <span className="font-mono text-dim">
                        0{idx + 1} / 0{slides.length}
                      </span>
                    </div>
                    <h3 className="font-display text-[19px] sm:text-[22px] uppercase leading-[1.12] text-foreground">
                      {slide.headline}
                    </h3>
                    <p className="mt-3 text-[14px] text-muted leading-relaxed whitespace-pre-line">
                      {slide.body}
                    </p>
                  </div>
                  {renderCardMeta(slide, accent)}
                </article>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-1.5">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Jump to card ${idx + 1}`}
                onClick={() => goTo(idx)}
                className={`h-2 rounded-full transition-all ${
                  safeIdx === idx ? 'w-7 bg-gold' : 'w-2 bg-line-2 hover:bg-muted'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* MODE 4: STORY SWIPE (Instagram/WhatsApp Story Player with Tabs!) */}
      {mode === 'swipe' && slides[safeIdx] && (() => {
        const current = slides[safeIdx];
        const accent = SLIDE_ACCENT[current.accent] || SLIDE_ACCENT.terra;
        return (
          <div className="max-w-md mx-auto space-y-3">
            {/* Story Segmented Progress Tabs */}
            <div className="flex items-center gap-1.5 px-1">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`Story ${idx + 1}: ${s.kicker}`}
                  className="flex-1 h-2 rounded-full bg-line overflow-hidden relative group"
                >
                  <motion.div
                    initial={false}
                    animate={{ width: idx <= safeIdx ? '100%' : '0%' }}
                    transition={{ duration: idx === safeIdx && playing ? 4.5 : 0.25, ease: 'linear' }}
                    className={`h-full rounded-full ${idx <= safeIdx ? accent.bar : ''}`}
                  />
                </button>
              ))}
            </div>

            {/* Pill Story Tabs */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-print">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
                    safeIdx === idx
                      ? 'bg-leaf text-snow border-emerald-500'
                      : 'bg-panel text-muted border-line hover:border-gold/40'
                  }`}
                >
                  0{idx + 1} · {s.kicker.split('·')[0].trim()}
                </button>
              ))}
            </div>

            {/* Swipeable Story Card */}
            <div className="relative overflow-hidden rounded-[32px]">
              <AnimatePresence mode="wait">
                <motion.article
                  key={current.id}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.35}
                  onDragEnd={handleSwipeEnd}
                  initial={{ opacity: 0, x: 42, rotate: 1.5 }}
                  animate={{ opacity: 1, x: 0, rotate: 0 }}
                  exit={{ opacity: 0, x: -42, rotate: -1.5 }}
                  transition={{ type: 'spring', stiffness: 310, damping: 28 }}
                  className={`hero-surface min-h-[420px] rounded-[32px] border border-gold/35 border-t-[6px] ${accent.borderTop} p-6 sm:p-7 shadow-card flex flex-col justify-between select-none cursor-grab active:cursor-grabbing`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-[0.12em] border ${accent.bg} ${accent.text}`}>
                        {current.kicker}
                      </span>
                      <span className="font-mono text-[11px] text-dim">
                        0{safeIdx + 1} / 0{slides.length}
                      </span>
                    </div>

                    <h3 className="font-display text-[22px] sm:text-[26px] uppercase leading-[1.1] text-foreground">
                      {current.headline}
                    </h3>
                    <p className="mt-4 text-[14.5px] text-muted leading-relaxed whitespace-pre-line">
                      {current.body}
                    </p>
                  </div>

                  {renderCardMeta(current, accent)}
                </motion.article>
              </AnimatePresence>
            </div>

            {/* Controls: Prev / Play-Pause / Next */}
            <div className="flex items-center justify-between gap-2 px-1">
              <button
                type="button"
                onClick={() => goTo(safeIdx - 1)}
                disabled={safeIdx === 0}
                className="min-h-[42px] px-4 rounded-xl bg-panel border border-line hover:border-gold disabled:opacity-35 text-[12.5px] font-bold inline-flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className={`min-h-[42px] px-4 rounded-xl text-[12.5px] font-extrabold inline-flex items-center gap-1.5 border ${
                  playing
                    ? 'bg-leaf text-snow border-emerald-500'
                    : 'bg-panel-2 border-line-2 text-gold'
                }`}
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? 'Pause' : 'Auto-Play'}
              </button>
              <button
                type="button"
                onClick={() => goTo(safeIdx + 1)}
                disabled={safeIdx === slides.length - 1}
                className="min-h-[42px] px-4 rounded-xl bg-gold hover:bg-gold-2 disabled:opacity-35 text-[#0B070D] text-[12.5px] font-extrabold inline-flex items-center gap-1"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <p className="text-center text-[11px] font-mono text-dim">
              Swipe left/right on card or tap story tabs above
            </p>
          </div>
        );
      })()}
    </div>
  );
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

      {/* Export bar */}
      <div className="flex flex-wrap justify-end gap-2 no-print">
        <button
          onClick={handleDownload}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-panel border border-line-2 hover:border-gold text-[12px] font-bold text-foreground inline-flex items-center gap-1.5"
        >
          <Download className="h-3.5 w-3.5 text-gold" /> Download HTML
        </button>
        <button
          onClick={() => window.print()}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-panel border border-line-2 hover:border-gold text-[12px] font-bold text-foreground inline-flex items-center gap-1.5"
        >
          <Printer className="h-3.5 w-3.5 text-gold" /> Print / PDF
        </button>
      </div>

      {/* Reusable 4-mode Story Gallery: Grid / List / Carousel / Story Swipe */}
      <StoryCardsGallery slides={snapshot.slides} onCitationClick={onCitationClick} defaultMode="grid" />
    </div>
  );
};
