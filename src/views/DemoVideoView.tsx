import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Film,
  Globe,
  Languages,
  Layers,
  Lock,
  Maximize2,
  Mic,
  Minimize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DemoBeatEngine } from '../lib/demoMusic';

interface DemoScene {
  id: string;
  durationSec: number; // total sums to exactly 120s (2 minutes!)
  chapter: string;
  kicker: string;
  title: string;
  accent: 'gold' | 'green' | 'blue' | 'rose' | 'berry';
  bg: string;
  hinglishVoice: string;
  subtitle: string;
  bullets: string[];
  visual: 'intro' | 'public' | 'vault' | 'reflect' | 'voice' | 'story' | 'plan_admin' | 'outro';
}

const SCENES: DemoScene[] = [
  {
    id: 's1',
    durationSec: 18,
    chapter: '01 · Intro',
    kicker: 'PromptWar Raipur · Tracy v3.0',
    title: 'Aapke Saal Ka Saccha AI Mirror',
    accent: 'gold',
    bg: 'linear-gradient(155deg, #2D1808 0%, #170E1A 52%, #0B070D 100%)',
    hinglishVoice:
      'Namaste dosto aur judges! Aaj main aapko dikha raha hoon Tracy v3, ek Gen AI powered Year in Review Analyst. Ye aapke poore saal ki messy files — diary notes, calendars, CSV expenses aur team retros — ko ek sacche, proof-backed reflection mein badal deta hai!',
    subtitle: 'Namaste! Tracy v3 aapke pure saal ki files ko ek sacche, evidence-backed reflection mein badalta hai.',
    bullets: ['Zero hallucination · Every claim cited', 'Built on Gemini 4 Hydrogen + PHP 8 / MySQL', 'Works on Desktop, Mobile & PWA'],
    visual: 'intro',
  },
  {
    id: 's2',
    durationSec: 15,
    chapter: '02 · Public Home',
    kicker: 'No-Login Public Showcase ( / )',
    title: 'Announcements, Files & Events',
    accent: 'green',
    bg: 'linear-gradient(155deg, #062920 0%, #0E1720 55%, #0B070D 100%)',
    hinglishVoice:
      'Jab koi bina login kiye tracy.hickter.com kholta hai, usko sirf wahi cheezein dikhti hain jo owner ne public ki hain — Announcements, Public Files, aur Events. Sticky glass tabs se category filter karo, ya ek tap mein full screen Story Mode chala lo. Private data bilkul hidden rehta hai!',
    subtitle: 'Bina login sirf Public Announcements, Files & Events — sticky tabs aur instant Story Mode ke saath!',
    bullets: ['Sticky filter: All · Announcements · Files · Events', 'Private data 100% locked from public feed', 'One-tap Story Mode for visitors'],
    visual: 'public',
  },
  {
    id: 's3',
    durationSec: 17,
    chapter: '03 · Private Vault',
    kicker: 'Bottom Tab: Private · Proof Engine',
    title: 'File Uploads, Privacy Lock & Citations',
    accent: 'gold',
    bg: 'linear-gradient(155deg, #27150A 0%, #160E1A 55%, #0B070D 100%)',
    hinglishVoice:
      'Login karke Private tab mein aap apni journal, calendar dot I C S, expense C S V aur retro files upload kar sakte ho. Kisi bhi sensitive line ko private tag karo, ya poori file lock kar do. Aur kisi bhi file pe Share button dabake safe public link enable ya disable kar sakte ho — sirf logged-in user ke liye!',
    subtitle: 'Upload .md, .ics, .csv & retros. Lock private lines, ya single-file safe link ON/OFF karo (login only).',
    bullets: ['Solo (Maya) & Team (Kaveri) demo packs', 'Auto-strips [PRIVATE] blocks before sharing', 'Per-file /file/:slug link toggle'],
    visual: 'vault',
  },
  {
    id: 's4',
    durationSec: 17,
    chapter: '04 · Honest Reflect',
    kicker: 'Patterns · Turning Points · Blind Spots',
    title: 'Proof Dikhao. Gap Chhupao Mat.',
    accent: 'blue',
    bg: 'linear-gradient(155deg, #0C1E45 0%, #141024 55%, #0B070D 100%)',
    hinglishVoice:
      'Reflect screen pe Tracy aapke saal ke patterns, turning points aur blind spots nikaalta hai — Energy versus Load chart ke saath! Har point ke neeche citation chip hai — tap karo toh swinging bottom drawer mein exact line khulti hai. November mein data kam tha? Tracy jhooth nahi bolta, seedha Thin Evidence flag karta hai! Aur Push Back dabake aap conclusion badal bhi sakte ho.',
    subtitle: 'Energy vs Load chart, clickable citation drawer, honest November gap warning & Push Back / Reshape!',
    bullets: ['Every claim tied to source:line citation', 'Explicit Thin-Evidence Audit (no guessing)', 'Push Back updates Ask & Story live'],
    visual: 'reflect',
  },
  {
    id: 's5',
    durationSec: 18,
    chapter: '05 · Voice & Hinglish',
    kicker: 'Ask Tab · Live Voice Studio',
    title: 'Bolo Hinglish, Hindi Ya English!',
    accent: 'berry',
    bg: 'linear-gradient(155deg, #3A0A2A 0%, #17101B 55%, #0B070D 100%)',
    hinglishVoice:
      'Ab dekho sabse mazedaar feature — Ask by Voice! Upar header se ya Q and A bar ke left mic se bolke poochho: Is mahine kya hua? Ya sidha bolo: Open expenses C S V — Tracy khud wo exact file swinging drawer mein khol dega! Top Translate button se poora app English, Hinglish aur Hindi mein live switch hota hai, aur Gemini 4 Hydrogen real-time reply deta hai.',
    subtitle: 'Mic se poochho ya bolo "Open expenses CSV" — exact file khulegi! Live EN / Hinglish / हिन्दी translation.',
    bullets: ['Animated glowing mic orb & waveform bars', 'Voice commands open exact Vault files', 'Smart EN/Hinglish/Hindi citation finder'],
    visual: 'voice',
  },
  {
    id: 's6',
    durationSec: 19,
    chapter: '06 · Story Mode',
    kicker: 'Instagram-Style Full-Screen Player',
    title: 'Swipeable Story With Date Filter',
    accent: 'rose',
    bg: 'linear-gradient(155deg, #3A0D18 0%, #1A0E1B 55%, #0B070D 100%)',
    hinglishVoice:
      'Story tab dabate hi khulta hai full-screen Instagram style Story Mode! Progress bars animate hote hain, left-right swipe karo, ya upar month aur date picker se September select karo — exact public records mil jaate hain! Har cited file ke liye WhatsApp, X, Telegram aur Email share buttons hain, aur Back to View Details se Grid, List ya Carousel mode mein wapas aa sakte ho.',
    subtitle: 'Full-screen Insta-style swipe stories, month/date filter, Auto-Play & WhatsApp/X/Telegram share!',
    bullets: ['Grid · List · Carousel · Full-Screen Story', 'Date filter pulls real public Vault lines', 'Back to View Details button'],
    visual: 'story',
  },
  {
    id: 's7',
    durationSec: 17,
    chapter: '07 · Plan & Admin',
    kicker: '2027 Roadmap + /admin Control Center',
    title: 'Realistic Plan & Full Customization',
    accent: 'green',
    bg: 'linear-gradient(155deg, #062920 0%, #131020 55%, #0B070D 100%)',
    hinglishVoice:
      'More drawer se aap 2027 realistic plan dekho — Keep, Stop, Guardrail aur Experiment commitments with feasibility score! Aur slash admin portal mein owner apna Gemini API key, model, users, MySQL sync, audit log, aur 12 show-hide toggles ek click mein control kar sakta hai!',
    subtitle: 'Q1–Q4 realistic 2027 plan + /admin portal with Gemini key, users, DB sync & 12 live show/hide toggles.',
    bullets: ['More drawer keeps bottom bar super clean', 'Single POST /api/ + HS256 JWT + RBAC', 'Day & Night mode instant switch'],
    visual: 'plan_admin',
  },
  {
    id: 's8',
    durationSec: 14,
    chapter: '08 · Install & Live',
    kicker: 'PWA Ready · Built For Judges',
    title: 'Install Tracy & Try It Live!',
    accent: 'gold',
    bg: 'linear-gradient(155deg, #2D1808 0%, #240B20 52%, #0B070D 100%)',
    hinglishVoice:
      'First load pe Tracy ek baar Voice, Alerts aur Download and Install App ka permission drawer dikhata hai — mobile aur desktop dono pe app ki tarah install ho jaata hai! Abhi try karo tracy dot hickter dot com pe. Shukriya judges — Jai Hind!',
    subtitle: 'One-time Voice & PWA Install drawer. Live on tracy.hickter.com · Shukriya judges!',
    bullets: ['Live: tracy.hickter.com · /admin · /install', 'Repo: github.com/nkydocs/tracy', 'User: user · Admin: admin'],
    visual: 'outro',
  },
];

const TOTAL_SECONDS = SCENES.reduce((acc, s) => acc + s.durationSec, 0); // 120s

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

// Exact chapter start offsets inside /media/videov3.mp4 (matches rendered studio film)
const VIDEO_CHAPTERS = [
  { id: 's1', label: '01 · Intro', startSec: 0 },
  { id: 's2', label: '02 · Public Home', startSec: 18.39 },
  { id: 's3', label: '03 · Private Vault', startSec: 33.61 },
  { id: 's4', label: '04 · Honest Reflect', startSec: 50.89 },
  { id: 's5', label: '05 · Voice & Hinglish', startSec: 67.81 },
  { id: 's6', label: '06 · Story Mode', startSec: 85.36 },
  { id: 's7', label: '07 · Plan & Admin', startSec: 103.92 },
  { id: 's8', label: '08 · Install & Live', startSec: 121.40 },
];

export const DemoVideoView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [mode, setMode] = useState<'video' | 'interactive'>('video');
  const [sceneIdx, setSceneIdx] = useState(0);
  const [elapsedInScene, setElapsedInScene] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [musicOn, setMusicOn] = useState(true);
  const [beatPulse, setBeatPulse] = useState(false);
  const [showScript, setShowScript] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [startedOnce, setStartedOnce] = useState(false);
  const [audioLabel, setAudioLabel] = useState('Studio Indian Voice · Gemini 3.8 TTS');
  const [videoTime, setVideoTime] = useState(0);

  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null);
  const beatRef = useRef<DemoBeatEngine | null>(null);

  const scene = SCENES[sceneIdx];

  const elapsedTotal = useMemo(() => {
    let sum = elapsedInScene;
    for (let i = 0; i < sceneIdx; i++) sum += SCENES[i].durationSec;
    return Math.min(TOTAL_SECONDS, sum);
  }, [sceneIdx, elapsedInScene]);

  const stopVoiceAudio = () => {
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
      voiceAudioRef.current.currentTime = 0;
    }
    try {
      window.speechSynthesis?.cancel();
    } catch {}
    beatRef.current?.setDucked(false);
  };

  // Initialize beat engine
  useEffect(() => {
    const eng = new DemoBeatEngine();
    eng.setBeatListener((_step, strong) => {
      if (strong) {
        setBeatPulse(true);
        window.setTimeout(() => setBeatPulse(false), 160);
      }
    });
    beatRef.current = eng;
    return () => {
      eng.destroy();
      stopVoiceAudio();
    };
  }, []);

  // Sync mute state
  useEffect(() => {
    beatRef.current?.setMuted(!musicOn);
  }, [musicOn]);

  // Play real studio Gemini 3.8 TTS Indian-accent Hinglish M4A clip (with ducked beat!)
  const playSceneAudio = (idx: number) => {
    stopVoiceAudio();
    if (!voiceOn || mode !== 'interactive') return;

    const target = SCENES[idx];
    const audio = new Audio(`/media/${target.id}.m4a`);
    audio.volume = 1.0;
    voiceAudioRef.current = audio;

    audio.onplay = () => {
      setAudioLabel('Studio Indian Voice · Gemini 3.8 TTS');
      beatRef.current?.setDucked(true);
    };
    audio.onended = () => {
      beatRef.current?.setDucked(false);
    };
    audio.onerror = () => {
      // Gentle fallback only if clip failed to load (e.g. offline cache miss)
      setAudioLabel('Browser Voice Fallback');
      beatRef.current?.setDucked(false);
    };
    audio.play().catch(() => {
      setAudioLabel('Tap Play to enable audio');
      beatRef.current?.setDucked(false);
    });
  };

  // Start / Pause master playback in interactive mode
  useEffect(() => {
    if (mode !== 'interactive' || !playing) {
      beatRef.current?.stop();
      stopVoiceAudio();
      return;
    }
    if (musicOn) beatRef.current?.start();
    playSceneAudio(sceneIdx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, playing, sceneIdx, voiceOn]);

  // Stop interactive playback when switching to video mode
  useEffect(() => {
    if (mode === 'video') {
      setPlaying(false);
      beatRef.current?.stop();
      stopVoiceAudio();
    } else if (videoRef.current) {
      videoRef.current.pause();
    }
  }, [mode]);

  // Scene timeline ticker (every 100ms) for interactive mode
  useEffect(() => {
    if (mode !== 'interactive' || !playing) return;
    const t = window.setInterval(() => {
      setElapsedInScene((prev) => {
        const next = prev + 0.1;
        if (next >= SCENES[sceneIdx].durationSec) {
          if (sceneIdx < SCENES.length - 1) {
            setSceneIdx((i) => i + 1);
            return 0;
          }
          setPlaying(false);
          return SCENES[sceneIdx].durationSec;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(t);
  }, [mode, playing, sceneIdx]);

  const startDemo = () => {
    setStartedOnce(true);
    if (elapsedTotal >= TOTAL_SECONDS - 0.5) {
      setSceneIdx(0);
      setElapsedInScene(0);
    }
    setPlaying(true);
  };

  const togglePlay = () => {
    if (playing) setPlaying(false);
    else startDemo();
  };

  const jumpToScene = (idx: number) => {
    const clamped = Math.max(0, Math.min(SCENES.length - 1, idx));
    setElapsedInScene(0);
    setSceneIdx(clamped);
    setStartedOnce(true);
  };

  const seekVideo = (sec: number) => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = sec;
    el.play().catch(() => {});
  };

  const restart = () => {
    setSceneIdx(0);
    setElapsedInScene(0);
    setStartedOnce(true);
    setPlaying(true);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      stageRef.current?.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const accentCls: Record<DemoScene['accent'], string> = {
    gold: 'text-gold bg-gold/15 border-gold/40',
    green: 'text-good bg-good/15 border-good/40',
    blue: 'text-info bg-info/15 border-info/40',
    rose: 'text-rose bg-berry/15 border-berry/40',
    berry: 'text-rose bg-berry/20 border-rose/40',
  };

  const activeVideoChapterIdx = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < VIDEO_CHAPTERS.length; i++) {
      if (videoTime >= VIDEO_CHAPTERS[i].startSec) idx = i;
    }
    return idx;
  }, [videoTime]);

  return (
    <div ref={stageRef} className="min-h-dvh flex flex-col bg-[#0B070D] text-white overflow-x-hidden">
      {/* Top Theater Bar */}
      <header className="sticky top-0 z-30 px-3 sm:px-6 h-14 bg-black/60 backdrop-blur-xl border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => {
              setPlaying(false);
              stopVoiceAudio();
              onBack();
            }}
            className="min-h-[36px] px-3 rounded-full bg-white/10 hover:bg-white/20 text-[12px] font-bold inline-flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> App
          </button>
          <div className="min-w-0 leading-tight">
            <div className="font-display text-[12.5px] sm:text-[15px] uppercase truncate">
              Tracy v3.1 · Hinglish Demo
            </div>
            <div className="text-[10px] font-mono text-gold/90 truncate">
              {mode === 'video' ? 'Studio Indian Voice · 92-BPM Beat' : `${scene.chapter} · ${fmtTime(elapsedTotal)} / ${fmtTime(TOTAL_SECONDS)}`}
            </div>
          </div>
        </div>

        {/* Mode Switcher + Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-white/10 rounded-full p-0.5 border border-white/15">
            <button
              onClick={() => setMode('video')}
              className={`h-8 px-2.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors ${
                mode === 'video' ? 'bg-gold text-[#0B070D]' : 'text-white/75 hover:text-white'
              }`}
            >
              <Film className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Video Film</span>
            </button>
            <button
              onClick={() => setMode('interactive')}
              className={`h-8 px-2.5 rounded-full text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors ${
                mode === 'interactive' ? 'bg-gold text-[#0B070D]' : 'text-white/75 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Interactive</span>
            </button>
          </div>

          {mode === 'interactive' && (
            <>
              <button
                onClick={() => setVoiceOn((v) => !v)}
                title="Toggle Studio Hinglish Voiceover"
                className={`h-9 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 border ${
                  voiceOn ? 'bg-gold text-[#0B070D] border-gold' : 'bg-white/10 text-white/60 border-white/20'
                }`}
              >
                {voiceOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">Voice</span>
              </button>
              <button
                onClick={() => setMusicOn((m) => !m)}
                title="Toggle Synced Beat Music"
                className={`h-9 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 border ${
                  musicOn ? 'bg-emerald-500 text-[#0B070D] border-emerald-400' : 'bg-white/10 text-white/60 border-white/20'
                }`}
              >
                <Music className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Beat</span>
              </button>
            </>
          )}

          <button
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
            className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center border border-white/15"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {mode === 'video' ? (
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-5xl w-full mx-auto space-y-5 flex flex-col justify-center">
          <div className="space-y-2 text-center sm:text-left sm:flex sm:items-end sm:justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-extrabold uppercase tracking-[0.12em] bg-gold/15 border border-gold/40 text-gold">
                <Sparkles className="h-3 w-3" /> Real App Film · Gemini 3.8 Flash TTS Voice
              </span>
              <h1 className="font-display text-[22px] sm:text-[32px] uppercase leading-tight mt-2 text-white">
                Tracy v3.1 — Full Project Walkthrough
              </h1>
              <p className="text-[13px] text-white/70 mt-1">
                Studio Indian-accent Hinglish narration + synced 92-BPM lo-fi background music + live app screens.
              </p>
            </div>
            <a
              href="/media/videov3.mp4"
              download="Tracy-v3-Hinglish-Demo.mp4"
              className="mt-3 sm:mt-0 min-h-[42px] px-4 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[12px] font-bold inline-flex items-center gap-2 shrink-0"
            >
              <Download className="h-4 w-4 text-gold" /> Download MP4
            </a>
          </div>

          {/* Crisp 16:9 Studio MP4 Player */}
          <div className="rounded-[24px] overflow-hidden border border-gold/35 bg-black shadow-2xl">
            <video
              ref={videoRef}
              src="/media/videov3.mp4"
              controls
              playsInline
              preload="metadata"
              onTimeUpdate={(e) => setVideoTime((e.currentTarget as HTMLVideoElement).currentTime)}
              className="w-full aspect-video bg-black"
            />
          </div>

          {/* Clickable Chapter Seek Chips */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {VIDEO_CHAPTERS.map((ch, idx) => (
              <button
                key={ch.id}
                onClick={() => seekVideo(ch.startSec)}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  idx === activeVideoChapterIdx
                    ? 'bg-gold text-[#0B070D] border-gold shadow-lg'
                    : 'bg-white/[0.06] text-white/85 border-white/15 hover:bg-white/15'
                }`}
              >
                <div className={`text-[10px] font-mono ${idx === activeVideoChapterIdx ? 'text-[#0B070D]/75' : 'text-gold'}`}>
                  {fmtTime(ch.startSec)}
                </div>
                <div className="text-[12px] font-bold truncate mt-0.5">{ch.label}</div>
              </button>
            ))}
          </div>

          {/* Full Hinglish Transcript Toggle */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              onClick={() => setMode('interactive')}
              className="text-[12px] font-bold text-gold hover:underline inline-flex items-center gap-1.5"
            >
              <Layers className="h-3.5 w-3.5" /> Switch to Interactive Animated Slideshow →
            </button>
            <button
              onClick={() => setShowScript((s) => !s)}
              className="h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold"
            >
              {showScript ? 'Hide Script' : 'Full Hinglish Script'}
            </button>
          </div>

          {showScript && (
            <div className="rounded-2xl bg-black/60 border border-white/15 p-4 max-h-56 overflow-y-auto space-y-2 text-[12.5px]">
              {SCENES.map((s, idx) => (
                <div
                  key={s.id}
                  onClick={() => seekVideo(VIDEO_CHAPTERS[idx]?.startSec ?? 0)}
                  className={`p-2 rounded-xl cursor-pointer ${
                    idx === activeVideoChapterIdx ? 'bg-gold/20 text-white' : 'text-white/65 hover:bg-white/5'
                  }`}
                >
                  <strong className="text-gold">{s.chapter}:</strong> {s.hinglishVoice}
                </div>
              ))}
            </div>
          )}
        </main>
      ) : (
      /* Main Animated Stage (Powered by real studio /demo/s1..s8.m4a voice clips!) */
      <main
        className="flex-1 flex flex-col justify-between px-4 sm:px-8 py-6 transition-all duration-700 relative overflow-hidden"
        style={{ background: scene.bg }}
      >
        {/* Beat-reactive ambient orb */}
        <motion.div
          animate={{ scale: beatPulse ? 1.18 : 1, opacity: beatPulse ? 0.42 : 0.22 }}
          transition={{ duration: 0.18 }}
          className="pointer-events-none absolute -top-24 right-1/4 h-96 w-96 rounded-full blur-3xl"
          style={{ background: scene.accent === 'green' ? '#10B981' : scene.accent === 'blue' ? '#3B82F6' : scene.accent === 'rose' || scene.accent === 'berry' ? '#C2185B' : '#FFB020' }}
        />

        {/* Scene Chapter Pills */}
        <div className="relative z-10 max-w-5xl w-full mx-auto flex items-center gap-1.5 overflow-x-auto pb-2">
          {SCENES.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => jumpToScene(idx)}
              className={`shrink-0 px-3 py-1 rounded-full text-[10.5px] font-bold border transition-all ${
                idx === sceneIdx
                  ? 'bg-gold text-[#0B070D] border-gold'
                  : idx < sceneIdx
                  ? 'bg-white/20 text-white border-white/25'
                  : 'bg-white/5 text-white/60 border-white/10 hover:bg-white/15'
              }`}
            >
              {s.chapter}
            </button>
          ))}
        </div>

        {/* Center 2-Column Kinetic Storyboard */}
        <div className="relative z-10 max-w-5xl w-full mx-auto my-auto py-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={scene.id}
              initial={{ opacity: 0, y: 22, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 items-center"
            >
              {/* Left: Copy + Bullets */}
              <div className="space-y-4">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-[0.12em] border ${accentCls[scene.accent]}`}>
                  <Sparkles className="h-3 w-3" /> {scene.kicker}
                </span>
                <h1 className="font-display text-[28px] sm:text-[40px] uppercase leading-[1.06] tracking-tight text-white">
                  {scene.title}
                </h1>
                <ul className="space-y-2 pt-1">
                  {scene.bullets.map((b, i) => (
                    <motion.li
                      key={b}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.15 + i * 0.14 }}
                      className="flex items-center gap-2.5 text-[14px] sm:text-[15px] text-white/85 font-medium"
                    >
                      <CheckCircle2 className="h-4 w-4 text-gold shrink-0" />
                      <span>{b}</span>
                    </motion.li>
                  ))}
                </ul>

                {!startedOnce && (
                  <button
                    onClick={startDemo}
                    className="mt-2 min-h-[52px] px-7 rounded-full bg-gold hover:bg-gold-2 text-[#0B070D] font-display text-[14px] uppercase inline-flex items-center gap-2.5 shadow-xl"
                  >
                    <Play className="h-5 w-5" /> Play 2-Min Hinglish Demo
                  </button>
                )}
              </div>

              {/* Right: Animated Live UI Mockup tailored per scene */}
              <div className="rounded-[30px] bg-white/[0.06] backdrop-blur-xl border border-white/20 p-5 sm:p-6 shadow-2xl min-h-[290px] flex flex-col justify-center">
                <SceneVisual visual={scene.visual} beatPulse={beatPulse} playing={playing} />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Subtitle + Beat Visualizer + Controls */}
        <div className="relative z-10 max-w-5xl w-full mx-auto space-y-3">
          {/* Live Hinglish Subtitle Bar */}
          <div className="rounded-2xl bg-black/55 backdrop-blur-md border border-white/15 px-4 py-3 text-center">
            <p className="text-[13.5px] sm:text-[15.5px] font-semibold text-gold-2 leading-snug">
              “{scene.subtitle}”
            </p>
          </div>

          {/* 2-Min Progress Timeline */}
          <div className="flex items-center gap-1.5">
            {SCENES.map((s, idx) => {
              const pct =
                idx < sceneIdx ? 100 : idx === sceneIdx ? Math.min(100, (elapsedInScene / s.durationSec) * 100) : 0;
              return (
                <button
                  key={s.id}
                  onClick={() => jumpToScene(idx)}
                  aria-label={s.chapter}
                  className="h-2 rounded-full bg-white/20 overflow-hidden cursor-pointer"
                  style={{ flex: s.durationSec }}
                >
                  <div className="h-full bg-gold transition-all duration-100 rounded-full" style={{ width: `${pct}%` }} />
                </button>
              );
            })}
          </div>

          {/* Cinema Control Deck */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={togglePlay}
                className="min-h-[44px] px-5 rounded-full bg-gold hover:bg-gold-2 text-[#0B070D] font-extrabold text-[13px] inline-flex items-center gap-1.5 shadow-md"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {playing ? 'Pause' : 'Play Demo'}
              </button>
              <button
                onClick={() => jumpToScene(sceneIdx - 1)}
                disabled={sceneIdx === 0}
                className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center"
              >
                <ChevronLeft className="h-4.5 w-4.5" />
              </button>
              <button
                onClick={() => jumpToScene(sceneIdx + 1)}
                disabled={sceneIdx === SCENES.length - 1}
                className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 flex items-center justify-center"
              >
                <ChevronRight className="h-4.5 w-4.5" />
              </button>
              <button
                onClick={restart}
                aria-label="Restart demo"
                className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Live Beat Bars */}
            <div className="hidden sm:flex items-center gap-1 h-7">
              {Array.from({ length: 12 }).map((_, i) => (
                <motion.span
                  key={i}
                  animate={
                    playing && musicOn
                      ? { height: beatPulse ? 14 + ((i * 7) % 14) : 6 + ((i * 5) % 10) }
                      : { height: 5 }
                  }
                  transition={{ duration: 0.16 }}
                  className="w-1 rounded-full bg-gold/90"
                  style={{ height: 5 }}
                />
              ))}
              <span className="ml-2 text-[10.5px] font-mono text-white/60">92 BPM</span>
            </div>

            {/* Studio Audio Badge + Transcript toggle */}
            <div className="flex items-center gap-2">
              <span className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-gold/15 border border-gold/30 text-[10.5px] font-mono text-gold">
                <Volume2 className="h-3.5 w-3.5" /> {audioLabel}
              </span>
              <button
                onClick={() => setShowScript((s) => !s)}
                className="h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold"
              >
                {showScript ? 'Hide Script' : 'Full Script'}
              </button>
            </div>
          </div>

          {showScript && (
            <div className="rounded-2xl bg-black/60 border border-white/15 p-4 max-h-48 overflow-y-auto space-y-2 text-[12.5px]">
              {SCENES.map((s, idx) => (
                <div
                  key={s.id}
                  onClick={() => jumpToScene(idx)}
                  className={`p-2 rounded-xl cursor-pointer ${idx === sceneIdx ? 'bg-gold/20 text-white' : 'text-white/65 hover:bg-white/5'}`}
                >
                  <strong className="text-gold">{s.chapter} ({s.durationSec}s):</strong> {s.hinglishVoice}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      )}
    </div>
  );
};

/* ---------- Animated Per-Scene Mockup Visuals ---------- */
const SceneVisual: React.FC<{ visual: DemoScene['visual']; beatPulse: boolean; playing: boolean }> = ({
  visual,
  beatPulse,
  playing,
}) => {
  switch (visual) {
    case 'intro':
      return (
        <div className="text-center space-y-4">
          <motion.div
            animate={{ scale: beatPulse ? 1.08 : 1, rotate: playing ? [0, -2, 2, 0] : 0 }}
            transition={{ duration: 0.6 }}
            className="mx-auto h-20 w-20 rounded-3xl bg-[#17101B] border-2 border-gold flex items-center justify-center font-display text-[38px] shadow-xl relative"
          >
            T
            <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-gold border-2 border-[#0B070D]" />
          </motion.div>
          <div className="font-display text-[22px] uppercase text-gold">Tracy v3.0.0</div>
          <div className="flex flex-wrap justify-center gap-2 text-[11px] font-mono">
            <span className="px-2.5 py-1 rounded-full bg-gold/20 text-gold">Private</span>
            <span className="px-2.5 py-1 rounded-full bg-berry/30 text-white">Story</span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300">Ask by Voice</span>
            <span className="px-2.5 py-1 rounded-full bg-sky-500/20 text-sky-300">/admin</span>
          </div>
        </div>
      );

    case 'public':
      return (
        <div className="space-y-3">
          <div className="flex gap-1.5 text-[11px] font-bold">
            <span className="px-3 py-1 rounded-full bg-emerald-600 text-white">All (13)</span>
            <span className="px-3 py-1 rounded-full bg-white/10">Announcements</span>
            <span className="px-3 py-1 rounded-full bg-white/10">Files (1)</span>
            <span className="px-3 py-1 rounded-full bg-gold text-[#0B070D]">Story</span>
          </div>
          {['Q4 Product Retrospective · Story', 'expenses-activity-2026.csv · Public', '2026-09-12 · DB Migration Event'].map((row, i) => (
            <motion.div
              key={row}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.25 }}
              className="rounded-xl bg-black/35 border border-white/15 px-3.5 py-2.5 text-[12.5px] font-semibold flex items-center justify-between"
            >
              <span className="inline-flex items-center gap-2">
                {i === 0 ? <Sparkles className="h-4 w-4 text-gold" /> : i === 1 ? <FileText className="h-4 w-4 text-emerald-400" /> : <Calendar className="h-4 w-4 text-sky-400" />}
                {row}
              </span>
              <Globe className="h-3.5 w-3.5 text-emerald-400" />
            </motion.div>
          ))}
        </div>
      );

    case 'vault':
      return (
        <div className="space-y-2.5 font-mono text-[12px]">
          <div className="rounded-xl bg-black/45 border border-white/15 p-3 flex justify-between items-center">
            <span>journal-notes-2026.md</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-[#0B070D] text-[10px] font-sans font-extrabold">PUBLIC ON</span>
          </div>
          <motion.div
            animate={{ opacity: [0.65, 1, 0.65] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="rounded-xl bg-amber-500/20 border border-amber-400/50 p-3 flex justify-between items-center text-amber-200"
          >
            <span>[PRIVATE] Medical follow-up...</span>
            <Lock className="h-4 w-4" />
          </motion.div>
          <div className="rounded-xl bg-black/45 border border-white/15 p-3 flex justify-between items-center">
            <span>expenses-activity-2026.csv</span>
            <span className="text-gold text-[10px]">/file/file-c521</span>
          </div>
        </div>
      );

    case 'reflect':
      return (
        <div className="space-y-3">
          <div className="text-[11px] font-mono text-white/70">ENERGY (GREEN) VS LOAD (GOLD)</div>
          <svg viewBox="0 0 320 110" className="w-full h-32">
            <motion.path
              d="M10 30 Q 60 85, 110 25 T 210 88 T 310 22"
              fill="none"
              stroke="#10B981"
              strokeWidth="4"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2.2, ease: 'easeInOut' }}
            />
            <motion.path
              d="M10 80 Q 60 20, 110 75 T 210 15 T 310 72"
              fill="none"
              stroke="#FFB020"
              strokeWidth="3.5"
              strokeDasharray="6 5"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 2.5, ease: 'easeInOut' }}
            />
          </svg>
          <div className="rounded-xl border border-dashed border-gold/60 bg-gold/10 px-3 py-2 text-[12px] text-gold font-semibold">
            ⚠ Thin Evidence: November 2026 (only 1 note)
          </div>
        </div>
      );

    case 'voice':
      return (
        <div className="flex flex-col items-center space-y-4">
          <div className="relative flex items-center justify-center h-24 w-24">
            <motion.span
              animate={{ scale: [1, 1.8], opacity: [0.6, 0] }}
              transition={{ duration: 1.4, repeat: Infinity }}
              className="absolute inset-0 rounded-full border-2 border-gold"
            />
            <div className="h-20 w-20 rounded-full bg-gold text-[#0B070D] flex items-center justify-center shadow-xl relative z-10">
              <Mic className="h-9 w-9" />
            </div>
          </div>
          <div className="flex items-center gap-1 h-8">
            {Array.from({ length: 12 }).map((_, i) => (
              <motion.span
                key={i}
                animate={{ height: [6, 16 + ((i * 11) % 18), 8] }}
                transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.05 }}
                className="w-1.5 rounded-full bg-gold"
              />
            ))}
          </div>
          <div className="rounded-full bg-black/45 border border-white/20 px-4 py-1.5 text-[12px] font-mono inline-flex items-center gap-2">
            <Languages className="h-3.5 w-3.5 text-gold" /> “Open expenses CSV” → Opened!
          </div>
        </div>
      );

    case 'story':
      return (
        <div className="space-y-3">
          <div className="flex gap-1">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: n <= 2 ? '100%' : '0%' }}
                  transition={{ duration: 1.2, delay: n * 0.25 }}
                  className="h-full bg-rose"
                />
              </div>
            ))}
          </div>
          <motion.div
            animate={{ x: [0, -8, 8, 0] }}
            transition={{ duration: 3.4, repeat: Infinity }}
            className="rounded-2xl bg-black/45 border border-white/20 p-4 space-y-2"
          >
            <div className="text-[10.5px] font-mono text-emerald-300">RAW DATA · SEP 2026</div>
            <div className="font-display text-[17px] uppercase">5 Public Records Found</div>
            <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold">
              <span className="px-2 py-0.5 rounded bg-emerald-600">WhatsApp</span>
              <span className="px-2 py-0.5 rounded bg-sky-600">Telegram</span>
              <span className="px-2 py-0.5 rounded bg-white/15">X / Post</span>
              <span className="px-2 py-0.5 rounded bg-gold text-[#0B070D]">Copy</span>
            </div>
          </motion.div>
        </div>
      );

    case 'plan_admin':
      return (
        <div className="grid grid-cols-2 gap-2.5 text-[12px]">
          <div className="rounded-xl bg-black/40 border border-emerald-400/40 p-3">
            <div className="text-emerald-300 font-bold mb-1">2027 Plan</div>
            <div className="text-white/75">Q1–Q4 goals · 86% feasible</div>
          </div>
          <div className="rounded-xl bg-black/40 border border-gold/40 p-3">
            <div className="text-gold font-bold mb-1 inline-flex items-center gap-1">
              <Shield className="h-3.5 w-3.5" /> /admin Portal
            </div>
            <div className="text-white/75">Gemini Key · 12 Toggles</div>
          </div>
          <div className="col-span-2 rounded-xl bg-black/40 border border-white/15 p-3 font-mono text-[11px] flex items-center justify-between">
            <span>docs + changes (MySQL)</span>
            <span className="text-emerald-300">HS256 JWT · LIVE</span>
          </div>
        </div>
      );

    case 'outro':
      return (
        <div className="text-center space-y-3">
          <ShieldCheck className="h-12 w-12 text-emerald-400 mx-auto" />
          <div className="font-display text-[20px] uppercase text-white">tracy.hickter.com</div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-600 text-white text-[12px] font-extrabold">
            <Download className="h-4 w-4" /> Download &amp; Install PWA
          </div>
          <div className="text-[11.5px] font-mono text-white/70">
            github.com/nkydocs/tracy
          </div>
        </div>
      );
  }
};
