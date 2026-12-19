import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  LogIn,
  Megaphone,
  Moon,
  Pause,
  Play,
  Shield,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { api } from '../lib/api';
import { ThemeMode } from '../lib/theme';
import { StorySlide } from '../types';
import { StoryCardsGallery } from './StoryView';

interface PublicHomeViewProps {
  theme: ThemeMode;
  appName: string;
  tagline: string;
  showInstall: boolean;
  onToggleTheme: () => void;
  onInstall: () => void;
  onOpenLogin: (mode: 'user' | 'admin') => void;
  onOpenDemo: () => void;
}

type FeedTab = 'all' | 'announcements' | 'files' | 'events';

interface HeroSlide {
  id: string;
  image: string;
  headline: string;
  subline: string;
  kicker: string;
  fallbackGrad: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'h1',
    image: '/media/hero-1.jpg',
    headline: 'Reflect With Truth',
    subline: 'Turn journals, calendars, and expense CSVs into honest, citation-backed clarity.',
    kicker: 'Year-in-Review Analyst · Gemini 4',
    fallbackGrad: 'linear-gradient(135deg, #2A1624 0%, #3E212B 45%, #8C583E 100%)',
  },
  {
    id: 'h2',
    image: '/media/hero-2.jpg',
    headline: 'Every Claim Cited',
    subline: 'Patterns, turning points, and blind spots — always linked to exact files and lines.',
    kicker: 'Structured Proof · Thin-Evidence Audit',
    fallbackGrad: 'linear-gradient(135deg, #16101B 0%, #2C1E26 50%, #6D4423 100%)',
  },
  {
    id: 'h3',
    image: '/media/hero-3.jpg',
    headline: 'Private Stays Private',
    subline: 'Locked documents and [PRIVATE] lines are stripped cleanly before anything is shared.',
    kicker: 'Privacy Shield · Zero Data Leaks',
    fallbackGrad: 'linear-gradient(135deg, #0D1B22 0%, #162E35 50%, #2D4E4D 100%)',
  },
  {
    id: 'h4',
    image: '/media/hero-4.jpg',
    headline: 'Speak In Any Voice',
    subline: 'Ask by voice or text across English, Hinglish, and Hindi — with instant file lookup.',
    kicker: 'Multilingual AI · Mobile & Desktop PWA',
    fallbackGrad: 'linear-gradient(135deg, #190D24 0%, #3A1538 50%, #7C3D52 100%)',
  },
];

export const PublicHomeView: React.FC<PublicHomeViewProps> = ({
  theme,
  appName,
  tagline,
  showInstall,
  onToggleTheme,
  onInstall,
  onOpenLogin,
  onOpenDemo,
}) => {
  const [tab, setTab] = useState<FeedTab>('all');
  const [loading, setLoading] = useState(true);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [files, setFiles] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [previewSlides, setPreviewSlides] = useState<StorySlide[] | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Auto-sliding hero state
  const [heroIdx, setHeroIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hoverPause, setHoverPause] = useState(false);

  useEffect(() => {
    api
      .publicFeed()
      .then((res) => {
        setAnnouncements(res.announcements || []);
        setFiles(res.files || []);
        setEvents(res.events || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!autoPlay || hoverPause) return;
    const t = window.setInterval(() => {
      setHeroIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(t);
  }, [autoPlay, hoverPause]);

  const copyLink = (slug: string, url: string) => {
    navigator.clipboard?.writeText(`${window.location.origin}${url}`);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug((x) => (x === slug ? null : x)), 1500);
  };

  const totalPublic = announcements.length + files.length + events.length;

  const scrollToFeed = (targetTab?: FeedTab) => {
    if (targetTab) setTab(targetTab);
    document.getElementById('public-showcase')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const buildPublicStorySlides = (category: FeedTab): StorySlide[] => {
    const out: StorySlide[] = [];
    if (category === 'all' || category === 'announcements') {
      for (const a of announcements) {
        if (Array.isArray(a.slides) && a.slides.length) {
          out.push(...a.slides);
        } else {
          out.push({
            id: `pub-a-${a.slug}`,
            kicker: `Announcement · ${a.year || '2026'}`,
            headline: a.title,
            body: a.subtitle || 'Published public year-in-review story.',
            stat: `${a.slideCount || 1}`,
            statLabel: 'Slides',
            accent: 'terra',
            citations: [],
          });
        }
      }
    }
    if (category === 'all' || category === 'files') {
      for (const f of files) {
        out.push({
          id: `pub-f-${f.slug}`,
          kicker: `Public File · ${f.kind}`,
          headline: f.name,
          body: `Public-safe single-file link (${f.dateRange}). ${f.strippedCount > 0 ? `${f.strippedCount} private line(s) were automatically stripped before publishing.` : 'Zero private lines flagged.'}`,
          stat: `${f.lineCount}`,
          statLabel: 'Lines shared',
          accent: 'pattern',
          citations: [],
        });
      }
    }
    if (category === 'all' || category === 'events') {
      for (const ev of events.slice(0, 10)) {
        out.push({
          id: `pub-e-${ev.id}`,
          kicker: `Event · ${ev.date}`,
          headline: ev.title,
          body: `Source: ${ev.sourceName} (public event excerpt — private details excluded).`,
          stat: ev.date.slice(5, 10) || ev.date,
          statLabel: 'Event date',
          accent: 'turn',
          citations: [],
        });
      }
    }
    return out;
  };

  const openStoryForCategory = (category: FeedTab = tab) => {
    const list = buildPublicStorySlides(category);
    if (list.length > 0) setPreviewSlides(list);
    else scrollToFeed('all');
  };

  const slide = HERO_SLIDES[heroIdx];

  return (
    <div className="min-h-dvh flex flex-col bg-ink">
      {/* ============ EDITORIAL FULL-BLEED AUTO-SLIDING HERO ============ */}
      <section
        className="relative w-full min-h-[82svh] lg:min-h-[90svh] flex flex-col justify-between overflow-hidden bg-[#120B16] text-white"
        onMouseEnter={() => setHoverPause(true)}
        onMouseLeave={() => setHoverPause(false)}
      >
        {/* Crossfading background photo layer + Ken Burns motion */}
        <AnimatePresence mode="sync">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: 'easeInOut' }}
            className="absolute inset-0 z-0"
            style={{ background: slide.fallbackGrad }}
          >
            <img
              src={slide.image}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover object-center animate-ken-burns"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.opacity = '0';
              }}
            />
          </motion.div>
        </AnimatePresence>

        {/* Cinematic dark gradient scrim + subtle soft blur reflection on left for crisp readability */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(11,7,13,0.82) 0%, rgba(18,12,21,0.58) 42%, rgba(18,12,21,0.18) 100%), linear-gradient(180deg, rgba(11,7,13,0.55) 0%, rgba(11,7,13,0.08) 38%, rgba(11,7,13,0.72) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-y-0 left-0 w-[52%] z-[1] pointer-events-none"
          style={{
            backdropFilter: 'blur(2.5px)',
            WebkitBackdropFilter: 'blur(2.5px)',
            maskImage: 'linear-gradient(90deg, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage: 'linear-gradient(90deg, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)',
          }}
        />

        {/* -------- Overlaid 2-Row Frosted Glass Navbar (Reference Style) -------- */}
        <header className="relative z-20 hero-glass-nav w-full">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-3 pb-3 sm:pt-4 sm:pb-4 flex items-center justify-between gap-4">
            {/* Emblem + Serif Brand Lockup */}
            <button
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-3 text-left shrink-0 group"
            >
              <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-full bg-gradient-to-br from-[#F2D591] via-[#D8B470] to-[#9E7330] text-[#0B070D] flex items-center justify-center shadow-lg ring-2 ring-white/25 shrink-0">
                <span className="font-editorial text-[24px] sm:text-[26px] font-bold leading-none">T</span>
              </div>
              <div className="leading-tight">
                <div className="font-editorial text-[22px] sm:text-[27px] font-semibold tracking-tight text-white">
                  {appName}
                </div>
                <div className="text-[10.5px] sm:text-[11px] text-white/85 font-medium tracking-[0.04em] hidden sm:block">
                  {tagline}
                </div>
                <div className="text-[9px] text-[#E6C47F] font-editorial italic tracking-wide hidden sm:block">
                  Reflect With Truth
                </div>
              </div>
            </button>

            {/* Desktop 2-row right navigation (mirrors reference layout) */}
            <div className="hidden lg:flex flex-col flex-1 max-w-4xl">
              {/* Row 1: Utility ticker bar */}
              <div className="flex items-center justify-between pb-2.5 border-b border-white/25 text-[11.5px] text-white/85">
                <div className="flex items-center gap-5 font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span className="text-white/65">AI</span>
                    <strong className="text-white font-semibold">Gemini 4 Live</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-white/65">SHIELD</span>
                    <strong className="text-emerald-300 font-semibold">100% Redacted</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="text-white/65">PUBLIC</span>
                    <strong className="text-[#E6C47F] font-semibold">{totalPublic} Items</strong>
                  </span>
                </div>
                <div className="flex items-center gap-5 font-medium">
                  {showInstall && (
                    <button
                      onClick={onInstall}
                      className="text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1 transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" /> Install App
                    </button>
                  )}
                  <button
                    onClick={() => onOpenLogin('admin')}
                    className="hover:text-[#E6C47F] transition-colors"
                  >
                    Admin Portal
                  </button>
                  <button
                    onClick={() => onOpenLogin('user')}
                    className="hover:text-[#E6C47F] transition-colors inline-flex items-center gap-1"
                  >
                    <LogIn className="h-3.5 w-3.5" /> Sign In
                  </button>
                </div>
              </div>

              {/* Row 2: Primary navigation links + icon buttons */}
              <nav aria-label="Primary showcase navigation" className="flex items-center justify-between pt-3 text-[13.5px] font-medium text-white/95">
                <div className="flex items-center gap-7">
                  <button onClick={() => scrollToFeed('all')} className="hover:text-[#E6C47F] transition-colors">
                    Showcase
                  </button>
                  <button onClick={() => scrollToFeed('announcements')} className="hover:text-[#E6C47F] transition-colors">
                    Announcements
                  </button>
                  <button onClick={() => scrollToFeed('files')} className="hover:text-[#E6C47F] transition-colors">
                    Public Files
                  </button>
                  <button onClick={() => scrollToFeed('events')} className="hover:text-[#E6C47F] transition-colors">
                    Events
                  </button>
                  <button onClick={() => openStoryForCategory('all')} className="hover:text-[#E6C47F] transition-colors inline-flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-[#E6C47F]" /> Story Mode
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    onClick={onToggleTheme}
                    aria-label="Toggle Day/Night"
                    className="h-8 w-8 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors text-white/90"
                  >
                    {theme === 'night' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
                  </button>
                  <button
                    onClick={() => onOpenLogin('admin')}
                    aria-label="Admin Portal"
                    className="h-8 w-8 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors text-white/90"
                  >
                    <Shield className="h-4.5 w-4.5" />
                  </button>
                  <button
                    onClick={() => onOpenLogin('user')}
                    className="h-8 px-4 rounded-full bg-[#E6C47F]/95 hover:bg-[#F2D591] text-[#0B070D] text-[12px] font-bold transition-colors"
                  >
                    Sign In
                  </button>
                </div>
              </nav>
            </div>

            {/* Mobile/Tablet clean single frosted row */}
            <div className="flex lg:hidden items-center gap-1.5 shrink-0">
              {showInstall && (
                <button
                  onClick={onInstall}
                  aria-label="Install App"
                  className="h-9 w-9 rounded-full bg-leaf/90 text-white flex items-center justify-center"
                >
                  <Download className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={onToggleTheme}
                aria-label="Toggle Day/Night"
                className="h-9 w-9 rounded-full bg-white/10 backdrop-blur-md border border-white/25 text-white flex items-center justify-center"
              >
                {theme === 'night' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <button
                onClick={() => onOpenLogin('admin')}
                aria-label="Admin Portal"
                className="h-9 w-9 rounded-full bg-white/10 backdrop-blur-md border border-white/25 text-white flex items-center justify-center"
              >
                <Shield className="h-4 w-4" />
              </button>
              <button
                onClick={() => onOpenLogin('user')}
                className="min-h-[36px] px-3.5 rounded-full bg-[#E6C47F] text-[#0B070D] text-[12px] font-extrabold inline-flex items-center gap-1"
              >
                <LogIn className="h-3.5 w-3.5" /> Sign In
              </button>
            </div>
          </div>
        </header>

        {/* -------- Hero Editorial Statement (Left-aligned, Reference Style) -------- */}
        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-8 my-auto py-12 sm:py-16">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="max-w-2xl"
            >
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#E6C47F] mb-3">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{slide.kicker}</span>
              </div>

              <h1 className="font-editorial text-[42px] sm:text-[64px] lg:text-[78px] font-medium leading-[1.03] tracking-[-0.015em] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.5)]">
                {slide.headline}
              </h1>

              {/* Iconic golden accent divider line */}
              <div className="w-40 sm:w-56 h-[2px] bg-[#E6C47F] my-5 sm:my-6 shadow-[0_0_12px_rgba(230,196,127,0.55)]" />

              <p className="text-[14.5px] sm:text-[17px] text-white/88 leading-relaxed max-w-lg mb-7 drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]">
                {slide.subline}
              </p>

              {/* Two sleek frosted glass pill buttons with arrows */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => onOpenLogin('user')}
                  className="hero-pill-primary min-h-[46px] px-6 rounded-full text-white text-[13.5px] font-semibold tracking-wide inline-flex items-center gap-2.5 group"
                >
                  <span>launch {appName.toLowerCase()}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
                <button
                  onClick={() => (totalPublic > 0 ? openStoryForCategory('all') : scrollToFeed('all'))}
                  className="hero-pill-btn min-h-[46px] px-6 rounded-full text-white text-[13.5px] font-semibold tracking-wide inline-flex items-center gap-2.5 group"
                >
                  <span>{totalPublic > 0 ? 'story mode' : 'explore feed'}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* -------- Bottom Frosted Reflection Stats Strip + Slide Controls -------- */}
        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-8 pb-6 sm:pb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="hero-glass-bar rounded-2xl px-4 sm:px-6 py-3.5 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-7 max-w-xl">
            <div>
              <div className="font-editorial text-[20px] sm:text-[23px] font-semibold text-white leading-none">
                {announcements.length}
              </div>
              <div className="text-[10px] uppercase tracking-[0.12em] text-white/70 mt-1">Stories</div>
            </div>
            <div>
              <div className="font-editorial text-[20px] sm:text-[23px] font-semibold text-[#E6C47F] leading-none">
                {files.length}
              </div>
              <div className="text-[10px] uppercase tracking-[0.12em] text-white/70 mt-1">Public Files</div>
            </div>
            <div>
              <div className="font-editorial text-[20px] sm:text-[23px] font-semibold text-white leading-none">
                {events.length}
              </div>
              <div className="text-[10px] uppercase tracking-[0.12em] text-white/70 mt-1">Events</div>
            </div>
            <div>
              <div className="font-editorial text-[20px] sm:text-[23px] font-semibold text-emerald-300 leading-none">
                100%
              </div>
              <div className="text-[10px] uppercase tracking-[0.12em] text-white/70 mt-1">Shielded</div>
            </div>
          </div>

          {/* Slide Dots + Prev/Next/Pause Controls */}
          <div className="flex items-center gap-2 self-end">
            <button
              onClick={() => setHeroIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
              aria-label="Previous background slide"
              className="h-9 w-9 rounded-full hero-pill-btn text-white flex items-center justify-center"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1.5 px-2">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setHeroIdx(idx)}
                  aria-label={`Show slide ${idx + 1}: ${s.headline}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === heroIdx ? 'w-7 bg-[#E6C47F]' : 'w-2 bg-white/45 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
            <button
              onClick={() => setHeroIdx((i) => (i + 1) % HERO_SLIDES.length)}
              aria-label="Next background slide"
              className="h-9 w-9 rounded-full hero-pill-btn text-white flex items-center justify-center"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => setAutoPlay((p) => !p)}
              aria-label={autoPlay ? 'Pause slideshow' : 'Play slideshow'}
              className="h-9 w-9 rounded-full hero-pill-btn text-white flex items-center justify-center"
            >
              {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </section>

      {/* ============ PUBLIC SHOWCASE SECTION BELOW HERO ============ */}
      <main id="public-showcase" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="label-caps text-gold">Public Showcase · No Login Required</div>
            <h2 className="font-editorial text-[26px] sm:text-[34px] font-semibold text-foreground leading-tight mt-0.5">
              Announcements, Public Files &amp; Events
            </h2>
          </div>
          <p className="text-[12.5px] text-muted max-w-sm">
            Only items explicitly toggled public by the owner appear here. Private documents remain strictly hidden.
          </p>
        </div>

        {/* Sticky Glass Category Filter Tabs + Story Mode Launcher */}
        <div className="sticky top-0 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-ink/80 backdrop-blur-xl border-y border-line/80 shadow-sm">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5 scrollbar-none">
              {(
                [
                  ['all', `All (${totalPublic})`],
                  ['announcements', `Announcements (${announcements.length})`],
                  ['files', `Files (${files.length})`],
                  ['events', `Events (${events.length})`],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`shrink-0 min-h-[38px] px-4 rounded-full text-[12px] font-bold border transition-all ${
                    tab === k
                      ? 'bg-good text-[#0B070D] border-good shadow-sm'
                      : 'bg-panel/80 text-muted border-line hover:text-foreground hover:border-line-2'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <button
              onClick={() => openStoryForCategory(tab)}
              disabled={totalPublic === 0}
              className="shrink-0 min-h-[38px] px-4 rounded-full bg-gold hover:bg-gold-2 disabled:opacity-40 text-[#0B070D] text-[12px] font-extrabold inline-flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Story Mode</span>
              <span className="sm:hidden">Story</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-muted font-mono text-[13px]">Loading public feed…</div>
        ) : totalPublic === 0 ? (
          <section className="glass-card-reflect rounded-[24px] border-2 border-dashed border-line-2 p-10 text-center space-y-3">
            <Globe className="h-9 w-9 text-gold mx-auto" />
            <h3 className="font-editorial text-[22px] text-foreground">No Public Items Published Yet</h3>
            <p className="text-[13px] text-muted max-w-md mx-auto">
              Private files stay 100% locked until you sign in and click <strong>Share</strong> on a file or <strong>Publish Safe Link</strong> on your Story.
            </p>
            <button
              onClick={() => onOpenLogin('user')}
              className="mt-2 min-h-[44px] px-6 rounded-full bg-gold hover:bg-gold-2 text-[#0B070D] text-[13px] font-extrabold inline-flex items-center gap-2"
            >
              Sign In &amp; Publish First Item <ArrowRight className="h-4 w-4" />
            </button>
          </section>
        ) : (
          <div className="space-y-8">
            {/* ANNOUNCEMENTS */}
            {(tab === 'all' || tab === 'announcements') && announcements.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4.5 w-4.5 text-gold" />
                  <h3 className="font-editorial text-[20px] text-foreground">Announcements &amp; Stories</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {announcements.map((a) => (
                    <article
                      key={a.slug}
                      className="glass-card-reflect rounded-[22px] border border-line hover:border-gold/50 p-5 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-gold/15 border border-gold/30 text-gold text-[10px] font-bold uppercase tracking-wider">
                            {a.year} Story · {a.slideCount} slides
                          </span>
                          <span className="text-[10.5px] font-mono text-good">
                            {a.strippedCount} redacted
                          </span>
                        </div>
                        <h4 className="font-editorial text-[20px] text-foreground leading-snug">{a.title}</h4>
                        <p className="text-[13px] text-muted mt-1 line-clamp-2">{a.subtitle}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          onClick={() =>
                            setPreviewSlides(
                              Array.isArray(a.slides) && a.slides.length
                                ? a.slides
                                : [
                                    {
                                      id: a.slug,
                                      kicker: 'Public Story',
                                      headline: a.title,
                                      body: a.subtitle,
                                      accent: 'terra',
                                      citations: [],
                                    },
                                  ]
                            )
                          }
                          className="min-h-[38px] px-4 rounded-full bg-gold text-[#0B070D] text-[12px] font-extrabold inline-flex items-center gap-1.5"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Play Story Mode
                        </button>
                        <a
                          href={a.url}
                          className="min-h-[38px] px-3.5 rounded-full bg-panel-2 border border-line text-[11.5px] font-bold text-foreground inline-flex items-center gap-1"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Open
                        </a>
                        <button
                          onClick={() => copyLink(a.slug, a.url)}
                          className="min-h-[38px] px-3 rounded-full bg-panel-2 border border-line text-[11.5px] font-bold text-muted hover:text-foreground inline-flex items-center gap-1"
                        >
                          {copiedSlug === a.slug ? <Check className="h-3.5 w-3.5 text-good" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedSlug === a.slug ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* PUBLIC FILES */}
            {(tab === 'all' || tab === 'files') && files.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-4.5 w-4.5 text-good" />
                  <h3 className="font-editorial text-[20px] text-foreground">Shared Public Files</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {files.map((f) => (
                    <article
                      key={f.slug}
                      className="glass-card-reflect rounded-[20px] border border-line hover:border-good/50 p-4 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[13px] font-bold text-foreground truncate">{f.name}</span>
                          <span className="px-2 py-0.5 rounded-full bg-good/15 text-good text-[9.5px] font-bold uppercase shrink-0">
                            Public
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-muted mt-0.5">
                          {f.kind} · {f.dateRange} · {f.lineCount} lines
                          {f.strippedCount > 0 ? ` · ${f.strippedCount} redacted` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => copyLink(f.slug, f.url)}
                          className="h-9 w-9 rounded-full bg-panel-2 border border-line flex items-center justify-center text-muted hover:text-gold"
                          aria-label="Copy public link"
                        >
                          {copiedSlug === f.slug ? <Check className="h-4 w-4 text-good" /> : <Copy className="h-4 w-4" />}
                        </button>
                        <a
                          href={f.url}
                          className="min-h-[36px] px-3.5 rounded-full bg-good text-[#0B070D] text-[11.5px] font-extrabold inline-flex items-center gap-1"
                        >
                          View <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* EVENTS */}
            {(tab === 'all' || tab === 'events') && events.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4.5 w-4.5 text-info" />
                  <h3 className="font-editorial text-[20px] text-foreground">Public Events &amp; Timeline</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {events.map((ev) => (
                    <a
                      key={ev.id}
                      href={ev.url}
                      className="glass-card-reflect rounded-[18px] border border-line hover:border-info/50 p-4 flex items-start justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono font-bold text-info">{ev.date}</div>
                        <div className="text-[13.5px] font-bold text-foreground mt-0.5 line-clamp-2">{ev.title}</div>
                        <div className="text-[11px] font-mono text-muted mt-1">{ev.sourceName}</div>
                      </div>
                      <ExternalLink className="h-4 w-4 text-muted shrink-0 mt-1" />
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Bottom 2-Min Hinglish Demo Card — shown to NEW / logged-out visitors only */}
        <section className="glass-card-reflect rounded-[24px] border border-gold/25 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="label-caps text-gold">New to {appName}?</div>
            <div className="font-editorial text-[21px] sm:text-[23px] font-semibold text-foreground mt-0.5">
              Watch the 2-Min Hinglish Walkthrough
            </div>
            <p className="text-[12.5px] text-muted mt-0.5">
              Studio Indian-accent voiceover &amp; synced 92-BPM beat explaining every feature.
            </p>
          </div>
          <button
            onClick={onOpenDemo}
            className="min-h-[44px] px-6 rounded-full bg-berry hover:bg-rose text-snow text-[12.5px] font-extrabold inline-flex items-center justify-center gap-2 shrink-0 shadow-md"
          >
            <Play className="h-4 w-4" /> Watch Demo
          </button>
        </section>
      </main>

      {/* Inline Full-Screen Story Modal when playing a public announcement story */}
      {previewSlides && (
        <StoryCardsGallery
          slides={previewSlides}
          defaultMode="swipe"
          showFileShare={false}
          onExitFullscreen={() => setPreviewSlides(null)}
        />
      )}
    </div>
  );
};
