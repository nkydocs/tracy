import { AppSettings, LangCode, TabKey } from '../types';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  appName: 'Tracy',
  tagline: 'Year-in-Review Analyst',
  version: '2.0.0',
  defaultLang: 'en',
  enableVoice: true,
  autoSendVoice: true,
  enableTts: true,
  realtimeTranslate: true,
  showLangSwitcher: true,
  showEngineBadge: true,
  showThemeToggle: true,
  showAdminButton: true,
  showQuickFab: true,
  showBottomBadges: true,
  showInstallPrompt: true,
  speechLocale: 'en-IN',
  currency: '₹',
};

export const LANG_META: Record<
  LangCode,
  { label: string; native: string; short: string; speechCode: string; ttsCode: string; placeholder: string }
> = {
  en: {
    label: 'English',
    native: 'EN',
    short: 'EN',
    speechCode: 'en-IN',
    ttsCode: 'en-IN',
    placeholder: 'Ask or push back (e.g. "Which months drained me most?")',
  },
  hinglish: {
    label: 'Hinglish',
    native: 'Hinglish',
    short: 'Hi-En',
    speechCode: 'en-IN',
    ttsCode: 'hi-IN',
    placeholder: 'Kuch bhi poochho (e.g. "Is mahine kya hua?" ya "Kaun sa month tough tha?")',
  },
  hi: {
    label: 'हिन्दी',
    native: 'हिन्दी',
    short: 'हिं',
    speechCode: 'hi-IN',
    ttsCode: 'hi-IN',
    placeholder: 'कुछ भी पूछें (जैसे "इस महीने क्या हुआ?" या "कौन सा महीना मुश्किल था?")',
  },
};

export const UI_LABELS: Record<
  LangCode,
  {
    askByVoice: string;
    listening: string;
    tapToSpeak: string;
    send: string;
    stop: string;
    speakReply: string;
    translateLive: string;
    geminiLive: string;
    citationEngine: string;
    installApp: string;
    downloadInstall: string;
    tabs: Record<TabKey, string>;
    drawer: {
      voiceKicker: string;
      voiceTitle: string;
      voiceSub: string;
      quickTitle: string;
      quickSub: string;
    };
  }
> = {
  en: {
    askByVoice: 'Ask by Voice',
    listening: 'Listening… speak naturally',
    tapToSpeak: 'Tap mic & ask about your year',
    send: 'Send',
    stop: 'Stop',
    speakReply: 'Listen',
    translateLive: 'Realtime Translation',
    geminiLive: 'Gemini Live',
    citationEngine: 'Citation Engine',
    installApp: 'Install',
    downloadInstall: 'Download & Install App',
    tabs: { vault: 'Vault', reflect: 'Reflect', ask: 'Ask', plan: 'Plan', story: 'Story' },
    drawer: {
      voiceKicker: 'Live Voice Studio',
      voiceTitle: 'Ask by Voice',
      voiceSub: 'English · Hinglish · हिन्दी — finds matching Vault files instantly.',
      quickTitle: 'Quick Actions',
      quickSub: 'Swipe down to tuck back into the dock.',
    },
  },
  hinglish: {
    askByVoice: 'Voice se Poochho',
    listening: 'Sun raha hoon… bolte raho',
    tapToSpeak: 'Mic dabao aur apne saal ke baare me poochho',
    send: 'Bhejo',
    stop: 'Roko',
    speakReply: 'Suno',
    translateLive: 'Live Hinglish',
    geminiLive: 'Gemini Live',
    citationEngine: 'Citation Engine',
    installApp: 'Install',
    downloadInstall: 'App Download & Install Karein',
    tabs: { vault: 'Vault', reflect: 'Reflect', ask: 'Poochho', plan: 'Plan', story: 'Story' },
    drawer: {
      voiceKicker: 'Live Voice Studio',
      voiceTitle: 'Voice se Poochho',
      voiceSub: 'Apni bhasha me bolo — exact matching files aur lines turant milengi.',
      quickTitle: 'Quick Actions',
      quickSub: 'Band karne ke liye neeche swipe karo.',
    },
  },
  hi: {
    askByVoice: 'बोलकर पूछें',
    listening: 'सुन रहा हूँ… बोलिए',
    tapToSpeak: 'माइक दबाएँ और अपने साल के बारे में पूछें',
    send: 'भेजें',
    stop: 'रोकें',
    speakReply: 'सुनें',
    translateLive: 'लाइव हिन्दी',
    geminiLive: 'जेमिनी लाइव',
    citationEngine: 'प्रमाण इंजन',
    installApp: 'इंस्टॉल',
    downloadInstall: 'ऐप डाउनलोड और इंस्टॉल करें',
    tabs: { vault: 'फ़ाइलें', reflect: 'समीक्षा', ask: 'पूछें', plan: 'योजना', story: 'कहानी' },
    drawer: {
      voiceKicker: 'लाइव वॉइस स्टूडियो',
      voiceTitle: 'बोलकर पूछें',
      voiceSub: 'हिन्दी, Hinglish या English में बोलें — सही फ़ाइल और लाइन तुरंत मिलेगी।',
      quickTitle: 'त्वरित विकल्प',
      quickSub: 'बंद करने के लिए नीचे स्वाइप करें।',
    },
  },
};

export function speakText(text: string, lang: LangCode) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const clean = text.replace(/\*\*|\*/g, '').replace(/`[^`]+`/g, '').trim();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = LANG_META[lang]?.ttsCode || 'en-IN';
    utter.rate = lang === 'hi' ? 0.96 : 1.02;
    window.speechSynthesis.speak(utter);
  } catch {}
}

export function stopSpeaking() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {}
}
