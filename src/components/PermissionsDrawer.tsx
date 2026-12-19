import React, { useState } from 'react';
import { Bell, CheckCircle2, Download, Mic, Smartphone } from 'lucide-react';
import { SwingingDrawer } from './SwingingDrawer';

interface PermissionsDrawerProps {
  open: boolean;
  appName: string;
  enableVoice: boolean;
  canInstall: boolean;
  isIos: boolean;
  onClose: () => void;
  onInstall: () => Promise<void>;
  onToast: (msg: string, tone?: 'ok' | 'err') => void;
}

/**
 * Browser-safe first-load Permissions & Quick Setup Swinging Drawer:
 * Works across Web, Android, iOS, and Desktop (calls getUserMedia & Notification.requestPermission
 * strictly from a user tap so browsers always honor the prompt!).
 */
export const PermissionsDrawer: React.FC<PermissionsDrawerProps> = ({
  open,
  appName,
  enableVoice,
  canInstall,
  isIos,
  onClose,
  onInstall,
  onToast,
}) => {
  const [micState, setMicState] = useState<'idle' | 'granted' | 'denied'>('idle');
  const [notifState, setNotifState] = useState<'idle' | 'granted' | 'denied'>(() => {
    if (typeof Notification !== 'undefined') {
      if (Notification.permission === 'granted') return 'granted';
      if (Notification.permission === 'denied') return 'denied';
    }
    return 'idle';
  });

  const requestMic = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicState('denied');
        onToast('Microphone API not supported in this browser.', 'err');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Release immediately so the browser mic indicator turns off until user records
      stream.getTracks().forEach((t) => t.stop());
      setMicState('granted');
      onToast('Voice & Microphone enabled!');
    } catch {
      setMicState('denied');
      onToast('Mic blocked — allow it anytime in browser site settings.', 'err');
    }
  };

  const requestNotif = async () => {
    try {
      if (typeof Notification === 'undefined') return;
      const res = await Notification.requestPermission();
      setNotifState(res === 'granted' ? 'granted' : 'denied');
      if (res === 'granted') onToast('Notifications enabled!');
    } catch {
      setNotifState('denied');
    }
  };

  const enableAll = async () => {
    if (enableVoice && micState !== 'granted') await requestMic();
    if (typeof Notification !== 'undefined' && notifState === 'idle') await requestNotif();
    if (canInstall) await onInstall();
    onClose();
  };

  return (
    <SwingingDrawer
      open={open}
      onClose={onClose}
      kicker="Quick Setup · One Time"
      title={`Enable Voice & App`}
      subtitle={`Turn on permissions once so ${appName} works seamlessly on web, mobile & desktop.`}
      accent="terra"
    >
      <div className="space-y-3">
        {enableVoice && (
          <div className="rounded-2xl bg-panel-2 border border-line p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-gold/15 border border-gold/30 text-gold flex items-center justify-center shrink-0">
                <Mic className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[14px] text-foreground">Voice &amp; Microphone</div>
                <div className="text-[12px] text-muted">Ask in English, Hinglish, or हिन्दी &amp; open files by voice.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={requestMic}
              className={`min-h-[38px] px-3.5 rounded-xl text-[12px] font-extrabold shrink-0 inline-flex items-center gap-1 ${
                micState === 'granted'
                  ? 'bg-good/20 text-good border border-good/40'
                  : 'bg-gold text-[#0B070D] hover:bg-gold-2'
              }`}
            >
              {micState === 'granted' ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
              {micState === 'granted' ? 'Allowed' : micState === 'denied' ? 'Retry' : 'Allow'}
            </button>
          </div>
        )}

        {typeof Notification !== 'undefined' && (
          <div className="rounded-2xl bg-panel-2 border border-line p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-info/15 border border-info/30 text-info flex items-center justify-center shrink-0">
                <Bell className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[14px] text-foreground">Alerts &amp; Updates</div>
                <div className="text-[12px] text-muted">Get gentle reflection reminders &amp; share alerts.</div>
              </div>
            </div>
            <button
              type="button"
              onClick={requestNotif}
              className={`min-h-[38px] px-3.5 rounded-xl text-[12px] font-extrabold shrink-0 inline-flex items-center gap-1 ${
                notifState === 'granted'
                  ? 'bg-good/20 text-good border border-good/40'
                  : 'bg-panel border border-line-2 text-foreground hover:border-gold'
              }`}
            >
              {notifState === 'granted' ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
              {notifState === 'granted' ? 'Allowed' : notifState === 'denied' ? 'Blocked' : 'Allow'}
            </button>
          </div>
        )}

        {canInstall && (
          <div className="rounded-2xl bg-panel-2 border border-line p-4 flex items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-good/15 border border-good/30 text-good flex items-center justify-center shrink-0">
                <Smartphone className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[14px] text-foreground">Download &amp; Install App</div>
                <div className="text-[12px] text-muted">
                  {isIos
                    ? 'iPhone/iPad: Share (↑) → Add to Home Screen.'
                    : 'Install on mobile or desktop for fullscreen launch.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onInstall}
              className="min-h-[38px] px-3.5 rounded-xl bg-leaf hover:bg-emerald-600 text-snow text-[12px] font-extrabold shrink-0 inline-flex items-center gap-1"
            >
              <Download className="h-3.5 w-3.5" /> Install
            </button>
          </div>
        )}

        <div className="flex gap-2 justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-4 rounded-xl bg-panel-2 border border-line text-muted text-[13px] font-bold"
          >
            Not Now
          </button>
          <button
            type="button"
            onClick={enableAll}
            className="min-h-[46px] px-5 rounded-xl bg-gold hover:bg-gold-2 text-[#0B070D] text-[13px] font-extrabold"
          >
            Allow All &amp; Continue
          </button>
        </div>
      </div>
    </SwingingDrawer>
  );
};
