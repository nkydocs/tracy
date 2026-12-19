import { useEffect, useState } from 'react';

const DISMISS_KEY = 'tracy_install_prompt_seen';
const INSTALLED_KEY = 'tracy_app_installed';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia?.('(display-mode: standalone)')?.matches;
  const ios = (window.navigator as any)?.standalone === true;
  const saved = (() => {
    try {
      return localStorage.getItem(INSTALLED_KEY) === '1';
    } catch {
      return false;
    }
  })();
  return Boolean(mq || ios || saved);
}

function detectIos(): boolean {
  if (typeof window === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
}

export function usePwaInstall(enabled: boolean) {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(detectStandalone);
  const [showOnceBanner, setShowOnceBanner] = useState(false);
  const [isIos] = useState<boolean>(detectIos);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowOnceBanner(false);
      try {
        localStorage.setItem(INSTALLED_KEY, '1');
      } catch {}
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    // One-time prompt check on first open
    if (enabled && !detectStandalone()) {
      try {
        const seen = localStorage.getItem(DISMISS_KEY) === '1';
        if (!seen) {
          const timer = window.setTimeout(() => setShowOnceBanner(true), 1200);
          return () => {
            window.clearTimeout(timer);
            window.removeEventListener('beforeinstallprompt', onBeforeInstall);
            window.removeEventListener('appinstalled', onAppInstalled);
          };
        }
      } catch {}
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [enabled]);

  const dismissPrompt = () => {
    setShowOnceBanner(false);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {}
  };

  const triggerInstall = async (): Promise<'accepted' | 'dismissed' | 'ios' | 'manual'> => {
    dismissPrompt();
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice?.outcome === 'accepted') {
        setIsInstalled(true);
        try {
          localStorage.setItem(INSTALLED_KEY, '1');
        } catch {}
        return 'accepted';
      }
      return 'dismissed';
    }
    return isIos ? 'ios' : 'manual';
  };

  return {
    isInstalled,
    canPromptNative: Boolean(deferredPrompt),
    showOnceBanner: enabled && !isInstalled && showOnceBanner,
    isIos,
    dismissPrompt,
    triggerInstall,
  };
}
