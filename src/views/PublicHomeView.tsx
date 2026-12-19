import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  LogIn,
  Megaphone,
  Moon,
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

  const copyLink = (slug: string, url: string) => {
    navigator.clipboard?.writeText(`${window.location.origin}${url}`);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug((x) => (x === slug ? null : x)), 1500);
  };

  const totalPublic = announcements.length + files.length + events.length;

  // Build public-safe Story Mode slides dynamically from the active category!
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
  };

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Clean Public Header */}
      <header className="sticky top-0 z-30 bg-panel/85 backdrop-blur-lg border-b border-line">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-ink-2 border border-gold/50 text-foreground flex items-center justify-center relative shrink-0">
              <span className="font-display text-[17px] leading-none">T</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-gold" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="font-display text-[16px] uppercase text-foreground truncate">{appName}</div>
              <div className="text-[9.5px] font-bold uppercase tracking-[0.12em] text-muted hidden sm:block truncate">
                {tagline}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {showInstall && (
              <button
                onClick={onInstall}
                className="min-h-[38px] px-2.5 sm:px-3 rounded-full bg-leaf hover:bg-emerald-600 text-snow text-[11px] font-bold inline-flex items-center gap-1.5"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Install</span>
              </button>
            )}
            <button
              onClick={onToggleTheme}
              aria-label="Toggle Day/Night"
              className="h-9 w-9 rounded-full bg-panel-2 border border-line hover:border-gold text-muted hover:text-gold flex items-center justify-center"
            >
              {theme === 'night' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => onOpenLogin('admin')}
              aria-label="Admin Portal"
              title="/admin"
              className="h-9 w-9 rounded-full bg-panel-2 border border-line hover:border-berry text-muted hover:text-rose flex items-center justify-center"
            >
              <Shield className="h-4 w-4" />
            </button>
            <button
              onClick={onOpenDemo}
              className="min-h-[46px] px-5 rounded-full bg-berry hover:bg-rose text-snow text-[13px] font-extrabold inline-flex items-center gap-2 shadow-sm"
            >
              <Play className="h-4 w-4" /> 2-Min Hinglish Demo
            </button>
            <button
              onClick={() => onOpenLogin('user')}
              className="min-h-[38px] px-3.5 rounded-full bg-gold hover:bg-gold-2 text-[#0B070D] text-[11.5px] font-extrabold inline-flex items-center gap-1.5"
            >
              <LogIn className="h-3.5 w-3.5" /> Sign In
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Hero */}
        <section className="hero-surface rounded-[28px] border border-gold/30 p-6 sm:p-8 shadow-card">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-good/15 border border-good/35 text-[10.5px] font-bold uppercase tracking-[0.12em] text-good mb-3">
            <ShieldCheck className="h-3.5 w-3.5" /> Public Showcase · Private Data Always Hidden
          </div>
          <h1 className="font-display text-[24px] sm:text-[34px] uppercase leading-[1.08] text-foreground max-w-2xl">
            Announcements, Public Files &amp; Events
          </h1>
          <p className="text-[13.5px] sm:text-[14.5px] text-muted mt-2.5 max-w-xl leading-relaxed">
            Browse stories, files, and dated events explicitly shared by the owner — no login required. Sign in to upload your own year, ask by voice, or publish new stories.
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            {totalPublic > 0 && (
              <button
                onClick={() => openStoryForCategory(tab)}
                className="min-h-[46px] px-5 rounded-full bg-gold hover:bg-gold-2 text-[#0B070D] text-[13px] font-extrabold inline-flex items-center gap-2 shadow-sm"
              >
                <Play className="h-4 w-4" /> Open Story Mode ({buildPublicStorySlides(tab).length})
              </button>
            )}
            <button
              onClick={() => onOpenLogin('user')}
              className="min-h-[46px] px-5 rounded-full bg-panel-2 hover:bg-line border border-line-2 text-foreground text-[13px] font-bold inline-flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4 text-gold" /> Launch My {appName}
            </button>
          </div>
        </section>

        {/* Sticky Category Filter Tabs + Story Mode Trigger */}
        <div className="sticky top-16 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-2.5 bg-ink/88 backdrop-blur-xl border-y border-line flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 min-w-0">
            {[
              { key: 'all' as const, label: `All (${totalPublic})` },
              { key: 'announcements' as const, label: `Announcements (${announcements.length})` },
              { key: 'files' as const, label: `Files (${files.length})` },
              { key: 'events' as const, label: `Events (${events.length})` },
            ].map((item) => (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-full text-[12px] font-bold border transition-all ${
                  tab === item.key
                    ? 'bg-leaf text-snow border-emerald-500 shadow-sm'
                    : 'bg-panel text-muted border-line hover:border-gold/50 hover:text-foreground'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {totalPublic > 0 && (
            <button
              type="button"
              onClick={() => openStoryForCategory(tab)}
              className="shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-full bg-gold hover:bg-gold-2 text-[#0B070D] text-[11.5px] font-extrabold uppercase tracking-wider inline-flex items-center gap-1.5 shadow-sm"
            >
              <Play className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Story Mode</span>
              <span className="sm:hidden">Story</span>
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-12 text-center text-muted font-mono text-[13px]">Loading public feed…</div>
        ) : totalPublic === 0 ? (
          <section className="rounded-[24px] bg-panel border-2 border-dashed border-line-2 p-8 text-center space-y-3">
            <Globe className="h-8 w-8 text-gold mx-auto" />
            <h2 className="font-display text-[18px] uppercase text-foreground">No Public Items Published Yet</h2>
            <p className="text-[13px] text-muted max-w-md mx-auto">
              Private files stay 100% locked until you sign in and click <strong>Share</strong> on a file or <strong>Publish Safe Link</strong> on your Story.
            </p>
            <button
              onClick={onOpenDemo}
              className="min-h-[46px] px-5 rounded-full bg-berry hover:bg-rose text-snow text-[13px] font-extrabold inline-flex items-center gap-2 shadow-sm"
            >
              <Play className="h-4 w-4" /> 2-Min Hinglish Demo
            </button>
            <button
              onClick={() => onOpenLogin('user')}
              className="mt-2 min-h-[44px] px-5 rounded-full bg-gold text-[#0B070D] text-[13px] font-extrabold"
            >
              Sign In &amp; Publish First Item
            </button>
          </section>
        ) : (
          <div className="space-y-7">
            {/* ANNOUNCEMENTS (Published Stories) */}
            {(tab === 'all' || tab === 'announcements') && announcements.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4.5 w-4.5 text-gold" />
                  <h2 className="font-display text-[17px] uppercase text-foreground">Announcements &amp; Stories</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {announcements.map((a) => (
                    <article
                      key={a.slug}
                      className="rounded-[24px] bg-panel border border-line border-t-[4px] border-t-[#FFB020] p-5 shadow-card flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono text-gold mb-2">
                          <span>PUBLIC STORY · {a.year}</span>
                          <span>{a.slideCount} slides</span>
                        </div>
                        <h3 className="font-display text-[17px] uppercase leading-snug text-foreground">
                          {a.title}
                        </h3>
                        <p className="text-[12.5px] text-muted mt-1.5">{a.subtitle}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {a.slides?.length > 0 && (
                          <button
                            onClick={() => setPreviewSlides(a.slides)}
                            className="min-h-[38px] px-3.5 rounded-xl bg-gold text-[#0B070D] text-[12px] font-extrabold inline-flex items-center gap-1.5"
                          >
                            <Play className="h-3.5 w-3.5" /> View Story
                          </button>
                        )}
                        <a
                          href={a.url}
                          className="min-h-[38px] px-3.5 rounded-xl bg-panel-2 border border-line text-foreground text-[12px] font-bold inline-flex items-center gap-1"
                        >
                          Open Link <ExternalLink className="h-3.5 w-3.5" />
                        </a>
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
                  <h2 className="font-display text-[17px] uppercase text-foreground">Public Files</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {files.map((f) => (
                    <article
                      key={f.slug}
                      className="rounded-[22px] bg-panel border border-line p-4 sm:p-5 shadow-card space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-[15px] text-foreground truncate">{f.name}</h3>
                            <span className="px-2 py-0.5 rounded-full bg-good/15 text-good text-[10px] font-extrabold uppercase">
                              Public
                            </span>
                          </div>
                          <p className="text-[11.5px] font-mono text-muted mt-0.5">
                            {f.kind} · {f.lineCount} lines · {f.dateRange}
                            {f.strippedCount > 0 ? ` · ${f.strippedCount} private stripped` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={f.url}
                          className="min-h-[38px] px-3.5 rounded-xl bg-leaf text-snow text-[12px] font-bold inline-flex items-center gap-1.5"
                        >
                          Open File <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                        <button
                          onClick={() => copyLink(f.slug, f.url)}
                          className="min-h-[38px] px-3 rounded-xl bg-panel-2 border border-line text-foreground text-[12px] font-bold inline-flex items-center gap-1"
                        >
                          {copiedSlug === f.slug ? <Check className="h-3.5 w-3.5 text-good" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedSlug === f.slug ? 'Copied' : 'Copy Link'}
                        </button>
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
                  <h2 className="font-display text-[17px] uppercase text-foreground">Events &amp; Timeline</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {events.map((ev) => (
                    <a
                      key={ev.id}
                      href={ev.url}
                      className="rounded-2xl bg-panel border border-line hover:border-info/60 p-4 shadow-card flex items-start justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-mono font-bold text-info">{ev.date}</div>
                        <div className="text-[13.5px] font-semibold text-foreground mt-0.5 line-clamp-2">
                          {ev.title}
                        </div>
                        <div className="text-[11px] font-mono text-dim mt-1">{ev.sourceName}</div>
                      </div>
                      <ExternalLink className="h-4 w-4 text-muted shrink-0 mt-1" />
                    </a>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
        {/* Subtle bottom 2-Min Hinglish Demo card — shown to NEW / logged-out visitors only */}
        <section className="rounded-[24px] bg-panel border border-line p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-card">
          <div>
            <div className="label-caps text-gold">New to {appName}?</div>
            <div className="font-display text-[17px] uppercase text-foreground mt-0.5">
              Watch the 2-Min Hinglish Walkthrough
            </div>
            <p className="text-[12.5px] text-muted mt-0.5">
              Animated tour with Indian voiceover &amp; synced beat explaining every feature.
            </p>
          </div>
          <button
            onClick={onOpenDemo}
            className="min-h-[44px] px-5 rounded-full bg-berry hover:bg-rose text-snow text-[12.5px] font-extrabold inline-flex items-center justify-center gap-2 shrink-0"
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
