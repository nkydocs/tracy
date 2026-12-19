import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, PanInfo } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  GalleryHorizontal,
  Globe,
  LayoutGrid,
  List,
  Lock,
  Mail,
  MessageCircle,
  Pause,
  Play,
  Printer,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { Citation, PrivacyRules, RedactedStorySnapshot, SourceDocument, StorySlide, WorkspaceState } from '../types';
import { buildRedactedStorySnapshot, generateStandaloneStoryHtml } from '../lib/privacy';
import { getToken } from '../lib/api';
import { CitationChip } from '../components/CitationChip';

export type StoryLayoutMode = 'grid' | 'list' | 'carousel' | 'swipe';

interface StoryViewProps {
  workspace: WorkspaceState;
  publishing: boolean;
  showStoryFileShare?: boolean;
  onUpdatePrivacy: (rules: PrivacyRules) => void;
  onOpenPrivacyAudit: (snapshot: RedactedStorySnapshot) => void;
  onPublishShare: (snapshot: RedactedStorySnapshot) => void;
  onToggleFileShare?: (source: SourceDocument) => void;
  onCitationClick: (citation: Citation) => void;
}

const SLIDE_ACCENT: Record<string, { borderTop: string; borderLeft: string; text: string; bg: string; bar: string; fullBg: string }> = {
  terra: {
    borderTop: 'border-t-[#FFB020]',
    borderLeft: 'border-l-[#FFB020]',
    text: 'text-gold',
    bg: 'bg-gold/15 border-gold/30',
    bar: 'bg-gold',
    fullBg: 'linear-gradient(155deg, #2D1808 0%, #170E1A 52%, #0B070D 100%)',
  },
  pattern: {
    borderTop: 'border-t-[#10B981]',
    borderLeft: 'border-l-[#10B981]',
    text: 'text-good',
    bg: 'bg-good/15 border-good/30',
    bar: 'bg-good',
    fullBg: 'linear-gradient(155deg, #062920 0%, #0E1720 55%, #0B070D 100%)',
  },
  turn: {
    borderTop: 'border-t-[#3B82F6]',
    borderLeft: 'border-l-[#3B82F6]',
    text: 'text-info',
    bg: 'bg-info/15 border-info/30',
    bar: 'bg-info',
    fullBg: 'linear-gradient(155deg, #0C1E45 0%, #141024 55%, #0B070D 100%)',
  },
  blind: {
    borderTop: 'border-t-[#EF4444]',
    borderLeft: 'border-l-[#EF4444]',
    text: 'text-bad',
    bg: 'bg-bad/15 border-bad/30',
    bar: 'bg-bad',
    fullBg: 'linear-gradient(155deg, #3A0D18 0%, #1A0E1B 55%, #0B070D 100%)',
  },
  ink: {
    borderTop: 'border-t-[#C2185B]',
    borderLeft: 'border-l-[#C2185B]',
    text: 'text-rose',
    bg: 'bg-berry/15 border-berry/30',
    bar: 'bg-rose',
    fullBg: 'linear-gradient(155deg, #3A0A2A 0%, #17101B 55%, #0B070D 100%)',
  },
};

const MONTHS = [
  { key: 'all', label: 'All', idx: '00' },
  { key: 'jan', label: 'Jan', idx: '01' },
  { key: 'feb', label: 'Feb', idx: '02' },
  { key: 'mar', label: 'Mar', idx: '03' },
  { key: 'apr', label: 'Apr', idx: '04' },
  { key: 'may', label: 'May', idx: '05' },
  { key: 'jun', label: 'Jun', idx: '06' },
  { key: 'jul', label: 'Jul', idx: '07' },
  { key: 'aug', label: 'Aug', idx: '08' },
  { key: 'sep', label: 'Sep', idx: '09' },
  { key: 'oct', label: 'Oct', idx: '10' },
  { key: 'nov', label: 'Nov', idx: '11' },
  { key: 'dec', label: 'Dec', idx: '12' },
];

export const StoryCardsGallery: React.FC<{
  slides: StorySlide[];
  workspace?: WorkspaceState;
  showFileShare?: boolean;
  onToggleFileShare?: (source: SourceDocument) => void;
  onCitationClick?: (citation: Citation) => void;
  onExitFullscreen?: () => void;
  defaultMode?: StoryLayoutMode;
}> = ({ slides, workspace, showFileShare = true, onToggleFileShare, onCitationClick, onExitFullscreen, defaultMode = 'swipe' }) => {
  const [mode, setMode] = useState<StoryLayoutMode>(defaultMode);
  const [lastDetailMode, setLastDetailMode] = useState<'grid' | 'list' | 'carousel'>(
    defaultMode === 'swipe' ? 'grid' : defaultMode
  );
  const [fullscreen, setFullscreen] = useState<boolean>(defaultMode === 'swipe');
  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [playing, setPlaying] = useState(true);
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [copiedFileId, setCopiedFileId] = useState<string | null>(null);
  const [expandedShareId, setExpandedShareId] = useState<string | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const uniqueFilesFor = (slide: StorySlide): SourceDocument[] => {
    if (!workspace) return [];
    const seen = new Set<string>();
    const out: SourceDocument[] = [];
    for (const c of slide.citations) {
      if (seen.has(c.sourceId)) continue;
      const src = workspace.sources.find((s) => s.id === c.sourceId);
      if (src) {
        seen.add(src.id);
        out.push(src);
      }
    }
    return out;
  };

  const shareViaNative = (url: string, title: string) => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ title, text: `Check out ${title} (shared via Tracy)`, url }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(url);
    }
  };

  // Build filtered slides when a specific month or exact date is chosen inside Story Mode
  const filteredSlides = useMemo<StorySlide[]>(() => {
    if (monthFilter === 'all' && !dateFilter) return slides;
    const mMeta = MONTHS.find((m) => m.key === monthFilter);
    const needleDate = dateFilter.trim(); // YYYY-MM-DD
    const needleMonth = mMeta && mMeta.idx !== '00' ? `-${mMeta.idx}-` : '';
    const needleCompact = mMeta && mMeta.idx !== '00' ? `${workspace?.year || '2026'}${mMeta.idx}` : '';
    const needleName = mMeta && mMeta.key !== 'all' ? mMeta.label.toLowerCase() : '';

    const matched: StorySlide[] = [];

    // 1. Matching public-safe story slides
    for (const s of slides) {
      const hay = `${s.kicker} ${s.headline} ${s.body} ${s.stat || ''} ${s.citations.map((c) => `${c.date} ${c.quote}`).join(' ')}`.toLowerCase();
      if (needleDate) {
        if (hay.includes(needleDate)) matched.push(s);
      } else if (needleName && (hay.includes(needleName) || hay.includes(needleMonth))) {
        matched.push(s);
      }
    }

    // 2. Exact non-private Vault lines matching the chosen date or month!
    if (workspace) {
      const evidenceLines: Citation[] = [];
      let inPriv = false;
      for (const src of workspace.sources) {
        if (src.isPrivate) continue;
        inPriv = false;
        const lines = src.content.split('\n');
        lines.forEach((raw, idx) => {
          if (/\[PRIVATE\]/i.test(raw)) inPriv = true;
          const isPriv = inPriv || /#private/i.test(raw);
          if (/\[\/PRIVATE\]/i.test(raw)) inPriv = false;
          if (isPriv || !raw.trim()) return;
          const hit = needleDate
            ? raw.includes(needleDate) || raw.includes(needleDate.replace(/-/g, ''))
            : (needleMonth && raw.includes(needleMonth)) || (needleCompact && raw.includes(needleCompact));
          if (hit) {
            evidenceLines.push({
              id: `dt-${src.id}-${idx + 1}`,
              sourceId: src.id,
              sourceName: src.name,
              lineStart: idx + 1,
              lineEnd: idx + 1,
              date: needleDate || `${workspace.year}-${mMeta?.idx || ''}`,
              quote: raw.trim().slice(0, 180),
            });
          }
        });
      }

      if (evidenceLines.length > 0) {
        const label = needleDate || `${mMeta?.label} ${workspace.year}`;
        matched.push({
          id: `sl-ev-${label}`,
          kicker: `Raw Data · ${label}`,
          headline: `${evidenceLines.length} Public Record${evidenceLines.length === 1 ? '' : 's'} Found`,
          body: evidenceLines.slice(0, 6).map((c) => `• ${c.sourceName}:${c.lineStart} — ${c.quote}`).join('\n'),
          stat: `${evidenceLines.length}`,
          statLabel: 'Non-private lines matched',
          accent: 'pattern',
          citations: evidenceLines.slice(0, 3),
        });
      }
    }

    if (matched.length === 0) {
      const label = needleDate || `${mMeta?.label || ''} ${workspace?.year || '2026'}`.trim();
      return [
        {
          id: `sl-empty-${label}`,
          kicker: `Thin Evidence · ${label}`,
          headline: `No public entries logged for ${label}.`,
          body: 'Tracy refuses to invent data for missing dates. Upload a CSV, calendar, or journal note in the Vault / Private tab to fill this gap.',
          stat: '0',
          statLabel: 'Matching public rows',
          accent: 'blind',
          citations: [],
          honestCaveat: 'Private locked files are excluded from Story Mode.',
        },
      ];
    }

    return matched;
  }, [slides, workspace, monthFilter, dateFilter]);

  const activeSlides = filteredSlides;
  const safeIdx = Math.min(activeIdx, Math.max(0, activeSlides.length - 1));

  // Reset slide index when filter changes
  useEffect(() => {
    setActiveIdx(0);
    setDirection(1);
  }, [monthFilter, dateFilter]);

  // Lock body scroll & wire keyboard arrows/ESC while full-screen story is open
  useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFullscreen(false);
        setMode(lastDetailMode);
      } else if (e.key === 'ArrowRight') {
        setDirection(1);
        setActiveIdx((i) => Math.min(activeSlides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setDirection(-1);
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [fullscreen, lastDetailMode, activeSlides.length]);

  // Auto-advance timer in full-screen Story mode when Playing
  useEffect(() => {
    if (!fullscreen || !playing || activeSlides.length <= 1) return;
    const t = window.setInterval(() => {
      setDirection(1);
      setActiveIdx((i) => {
        if (i >= activeSlides.length - 1) return 0;
        return i + 1;
      });
    }, 5000);
    return () => window.clearInterval(t);
  }, [fullscreen, playing, activeSlides.length]);

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(activeSlides.length - 1, next));
    setDirection(clamped >= safeIdx ? 1 : -1);
    setActiveIdx(clamped);
    if (mode === 'carousel' && carouselRef.current) {
      const child = carouselRef.current.children[clamped] as HTMLElement | undefined;
      child?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  };

  const handleSwipeEnd = (_: any, info: PanInfo) => {
    if (info.offset.x < -55 || info.velocity.x < -280) {
      if (safeIdx < activeSlides.length - 1) goTo(safeIdx + 1);
      else goTo(0);
    } else if (info.offset.x > 55 || info.velocity.x > 280) {
      if (safeIdx > 0) goTo(safeIdx - 1);
    }
  };

  const openStoryFullscreen = (startAt = 0) => {
    setActiveIdx(startAt);
    setDirection(1);
    setPlaying(true);
    setMode('swipe');
    setFullscreen(true);
  };

  const exitFullscreen = () => {
    setFullscreen(false);
    setPlaying(false);
    setMode(lastDetailMode);
    onExitFullscreen?.();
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
                  if (m.key === 'swipe') {
                    openStoryFullscreen(safeIdx);
                  } else {
                    setLastDetailMode(m.key);
                    setMode(m.key);
                    setFullscreen(false);
                    setPlaying(false);
                  }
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

      {/* MODE 4: INLINE PREVIEW TRIGGER + FULL-SCREEN INSTAGRAM-STYLE STORY OVERLAY */}
      {mode === 'swipe' && !fullscreen && (
        <div className="rounded-[26px] hero-surface border border-gold/40 p-8 text-center space-y-3 shadow-card">
          <Sparkles className="h-7 w-7 text-gold mx-auto" />
          <h3 className="font-display text-[20px] uppercase text-foreground">Story Mode Ready</h3>
          <button
            type="button"
            onClick={() => openStoryFullscreen(safeIdx)}
            className="min-h-[48px] px-6 rounded-full bg-gold hover:bg-gold-2 text-[#0B070D] font-extrabold text-[13.5px] inline-flex items-center gap-2"
          >
            <Play className="h-4 w-4" /> Open Full-Screen Story
          </button>
        </div>
      )}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {fullscreen && activeSlides[safeIdx] && (() => {
              const current = activeSlides[safeIdx];
              const accent = SLIDE_ACCENT[current.accent] || SLIDE_ACCENT.terra;
              return (
                <motion.div
                  key="fullscreen-story"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  style={{ background: accent.fullBg }}
                  className="fixed inset-0 z-[9999] flex flex-col text-white no-print overflow-hidden select-none"
                  role="dialog"
                  aria-modal="true"
                  aria-label="Full-Screen Story Viewer"
                >
              {/* Soft ambient glow */}
              <div
                className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-80 w-80 rounded-full opacity-30 blur-3xl"
                style={{ background: current.accent === 'pattern' ? '#10B981' : current.accent === 'turn' ? '#3B82F6' : current.accent === 'blind' ? '#EF4444' : '#FFB020' }}
              />

              {/* Top Instagram Progress Bars + Header + Date/Month Filter */}
              <div className="relative z-20 w-full max-w-xl mx-auto px-4 pt-[calc(0.9rem+env(safe-area-inset-top,0px))] pb-2 space-y-2.5 shrink-0">
                <div className="flex items-center gap-1.5">
                  {activeSlides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goTo(idx)}
                      aria-label={`Slide ${idx + 1}`}
                      className="flex-1 h-1.5 rounded-full bg-white/25 overflow-hidden"
                    >
                      {idx < safeIdx ? (
                        <div className="h-full w-full rounded-full bg-white" />
                      ) : idx === safeIdx ? (
                        <motion.div
                          key={`${safeIdx}-${playing}-${monthFilter}-${dateFilter}`}
                          initial={{ width: '0%' }}
                          animate={{ width: playing ? '100%' : '55%' }}
                          transition={{ duration: playing ? 5 : 0.2, ease: 'linear' }}
                          className={`h-full rounded-full ${accent.bar}`}
                        />
                      ) : null}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-9 w-9 rounded-full bg-white/15 border border-white/25 flex items-center justify-center font-display text-[15px] shrink-0">
                      T
                    </div>
                    <div className="min-w-0 leading-tight">
                      <div className="text-[12.5px] font-bold truncate">Tracy · Year in Review</div>
                      <div className="text-[10.5px] font-mono text-white/70">
                        0{safeIdx + 1} / 0{activeSlides.length} · {current.kicker}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="date"
                      value={dateFilter}
                      onChange={(e) => {
                        setDateFilter(e.target.value);
                        if (e.target.value) setMonthFilter('all');
                      }}
                      aria-label="Filter story by date"
                      title="Filter story by exact date"
                      className="h-9 rounded-full bg-white/15 border border-white/25 px-2.5 text-[11px] font-mono text-white [color-scheme:dark]"
                    />
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      aria-label={playing ? 'Pause story' : 'Play story'}
                      className="h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center shrink-0"
                    >
                      {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={exitFullscreen}
                      aria-label="Close story"
                      className="h-9 w-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center shrink-0"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                  </div>
                </div>

                {/* Month filter pills inside Story Mode */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {MONTHS.map((m) => {
                    const active = !dateFilter && monthFilter === m.key;
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => {
                          setDateFilter('');
                          setMonthFilter(m.key);
                        }}
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-colors ${
                          active
                            ? 'bg-gold text-[#0B070D] border-gold'
                            : 'bg-white/10 text-white/80 border-white/15 hover:bg-white/20'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                  {dateFilter && (
                    <button
                      type="button"
                      onClick={() => setDateFilter('')}
                      className="shrink-0 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-rose/80 text-white border border-white/30"
                    >
                      Clear {dateFilter} ×
                    </button>
                  )}
                </div>
              </div>

              {/* Center Swipeable Story Stage */}
              <div className="relative z-10 flex-1 w-full max-w-xl mx-auto px-4 flex items-center justify-center overflow-hidden">
                <button
                  type="button"
                  aria-label="Previous story"
                  onClick={() => goTo(safeIdx - 1)}
                  className="absolute inset-y-0 left-0 w-[18%] z-20 cursor-pointer bg-transparent"
                />
                <button
                  type="button"
                  aria-label="Next story"
                  onClick={() => goTo(safeIdx < activeSlides.length - 1 ? safeIdx + 1 : 0)}
                  className="absolute inset-y-0 right-0 w-[18%] z-20 cursor-pointer bg-transparent"
                />

                <AnimatePresence mode="wait" custom={direction}>
                  <motion.article
                    key={current.id}
                    custom={direction}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.42}
                    onDragEnd={handleSwipeEnd}
                    initial={{ opacity: 0, x: direction * 90, rotate: direction * 3.5, scale: 0.94 }}
                    animate={{ opacity: 1, x: 0, rotate: 0, scale: 1 }}
                    exit={{ opacity: 0, x: direction * -90, rotate: direction * -3.5, scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 290, damping: 26, mass: 0.85 }}
                    className="relative z-10 w-full rounded-[32px] bg-white/[0.07] backdrop-blur-xl border border-white/20 p-6 sm:p-8 shadow-2xl flex flex-col justify-between min-h-[56vh] max-h-[68vh] overflow-y-auto cursor-grab active:cursor-grabbing"
                  >
                    <div>
                      <span className={`inline-flex px-3 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-[0.14em] border mb-5 ${accent.bg} ${accent.text}`}>
                        {current.kicker}
                      </span>
                      <h2 className="font-display text-[24px] sm:text-[32px] uppercase leading-[1.08] tracking-tight text-white">
                        {current.headline}
                      </h2>
                      <p className="mt-4 text-[15px] sm:text-[16px] text-white/85 leading-relaxed whitespace-pre-line">
                        {current.body}
                      </p>
                    </div>

                    <div className="mt-6 pt-5 border-t border-white/15 space-y-3">
                      {current.stat && (
                        <div className="inline-flex items-baseline gap-2.5 bg-black/30 border border-white/15 px-4 py-2.5 rounded-2xl">
                          <span className={`font-display text-[24px] ${accent.text}`}>{current.stat}</span>
                          <span className="text-[12.5px] text-white/75">{current.statLabel}</span>
                        </div>
                      )}
                      {current.citations.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {current.citations.map((c) => (
                            <span
                              key={c.id}
                              className="px-2.5 py-1 rounded-lg bg-black/30 border border-white/15 text-[11px] font-mono text-white/80"
                            >
                              {c.sourceName}:{c.lineStart}
                            </span>
                          ))}
                        </div>
                      )}
                      {current.honestCaveat && (
                        <p className="text-[12px] text-white/60 italic">Note: {current.honestCaveat}</p>
                      )}

                      {/* Per-file Public Share Enable/Disable + Multi-Medium Share Links — LOGGED-IN USERS ONLY */}
                      {showFileShare && Boolean(getToken()) && onToggleFileShare && uniqueFilesFor(current).length > 0 && (
                        <div
                          className="pt-3 border-t border-white/15 space-y-2"
                          onPointerDown={(e) => e.stopPropagation()}
                        >
                          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
                            Share Cited Files
                          </div>
                          {uniqueFilesFor(current).map((src) => {
                            const isOn = Boolean(src.publicShare?.enabled && src.publicShare?.url);
                            const shareUrl = src.publicShare?.url || '';
                            const shareMsg = encodeURIComponent(`Check out ${src.name} (public-safe via Tracy): ${shareUrl}`);
                            const expanded = expandedShareId === src.id || isOn;
                            return (
                              <div key={src.id} className="rounded-2xl bg-black/35 border border-white/15 p-2.5 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11.5px] font-mono text-white/90 truncate">{src.name}</span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onToggleFileShare(src);
                                        setExpandedShareId(src.id);
                                      }}
                                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase inline-flex items-center gap-1 border transition-colors ${
                                        isOn
                                          ? 'bg-emerald-500 text-[#0B070D] border-emerald-400'
                                          : 'bg-white/15 text-white border-white/25 hover:bg-gold hover:text-[#0B070D]'
                                      }`}
                                    >
                                      {isOn ? <Globe className="h-3 w-3" /> : <Share2 className="h-3 w-3" />}
                                      {isOn ? 'Public ON' : 'Enable Share'}
                                    </button>
                                  </div>
                                </div>

                                {isOn && expanded && (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        navigator.clipboard?.writeText(shareUrl);
                                        setCopiedFileId(src.id);
                                        setTimeout(() => setCopiedFileId((x) => (x === src.id ? null : x)), 1500);
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10.5px] font-bold inline-flex items-center gap-1"
                                    >
                                      {copiedFileId === src.id ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                                      {copiedFileId === src.id ? 'Copied' : 'Copy'}
                                    </button>
                                    <a
                                      href={`https://wa.me/?text=${shareMsg}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-[10.5px] font-bold inline-flex items-center gap-1"
                                    >
                                      <MessageCircle className="h-3 w-3" /> WhatsApp
                                    </a>
                                    <a
                                      href={`https://twitter.com/intent/tweet?text=${shareMsg}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10.5px] font-bold"
                                    >
                                      X / Post
                                    </a>
                                    <a
                                      href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(src.name)}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2.5 py-1 rounded-lg bg-sky-600/80 hover:bg-sky-500 text-[10.5px] font-bold inline-flex items-center gap-1"
                                    >
                                      <Send className="h-3 w-3" /> Telegram
                                    </a>
                                    <a
                                      href={`mailto:?subject=${encodeURIComponent(`Shared file: ${src.name}`)}&body=${shareMsg}`}
                                      className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10.5px] font-bold inline-flex items-center gap-1"
                                    >
                                      <Mail className="h-3 w-3" /> Email
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => shareViaNative(shareUrl, src.name)}
                                      className="px-2.5 py-1 rounded-lg bg-gold text-[#0B070D] text-[10.5px] font-extrabold inline-flex items-center gap-1"
                                    >
                                      <Share2 className="h-3 w-3" /> More
                                    </button>
                                    <a
                                      href={shareUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[10.5px] font-bold inline-flex items-center gap-1"
                                    >
                                      Open <ExternalLink className="h-3 w-3" />
                                    </a>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </motion.article>
                </AnimatePresence>
              </div>

              {/* Bottom Bar: Prev | Back to View Details | Next */}
              <div className="relative z-20 w-full max-w-xl mx-auto px-4 pt-3 pb-[calc(1.1rem+env(safe-area-inset-bottom,0px))] space-y-2.5 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => goTo(safeIdx - 1)}
                    disabled={safeIdx === 0}
                    className="h-11 px-3.5 rounded-full bg-white/12 hover:bg-white/22 disabled:opacity-30 border border-white/20 text-[12.5px] font-bold inline-flex items-center gap-1"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </button>

                  <button
                    type="button"
                    onClick={exitFullscreen}
                    className="h-11 px-5 rounded-full bg-white text-[#0B070D] hover:bg-gold transition-colors text-[12.5px] font-extrabold inline-flex items-center gap-1.5 shadow-lg"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back to View Details
                  </button>

                  <button
                    type="button"
                    onClick={() => goTo(safeIdx < activeSlides.length - 1 ? safeIdx + 1 : 0)}
                    className="h-11 px-3.5 rounded-full bg-gold hover:bg-gold-2 text-[#0B070D] text-[12.5px] font-extrabold inline-flex items-center gap-1"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-center text-[10.5px] font-mono text-white/50">
                  Swipe left/right or tap edges · Space to pause · Esc to exit
                </p>
              </div>
                </motion.div>
              );
            })()}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
};

export const StoryView: React.FC<StoryViewProps> = ({
  workspace,
  publishing,
  showStoryFileShare = true,
  onUpdatePrivacy,
  onOpenPrivacyAudit,
  onPublishShare,
  onToggleFileShare,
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

      {/* Default directly to Full-Screen Story Mode with inside date/month filter & per-file sharing */}
      <StoryCardsGallery
        slides={snapshot.slides}
        workspace={workspace}
        showFileShare={showStoryFileShare}
        onToggleFileShare={onToggleFileShare}
        onCitationClick={onCitationClick}
        defaultMode="swipe"
      />
    </div>
  );
};
