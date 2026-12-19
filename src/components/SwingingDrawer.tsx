import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion, PanInfo } from 'framer-motion';
import { X } from 'lucide-react';

interface SwingingDrawerProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  kicker?: string;
  accent?: 'terra' | 'pattern' | 'turn' | 'blind' | 'ink' | 'slate';
  size?: 'auto' | 'tall';
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

const accentClass: Record<string, string> = {
  terra: 'text-terra bg-terra-soft',
  pattern: 'text-pattern bg-pattern-soft',
  turn: 'text-turn bg-turn-soft',
  blind: 'text-blind bg-blind-soft',
  ink: 'text-ink bg-stone-100',
  slate: 'text-slate-600 bg-slate-100',
};

/**
 * Signature Swinging Bottom Drawer:
 * Enters from the bottom dock with a spring-damped pendulum tilt
 * (subtle rotational swing settling cleanly to 0°) and supports
 * vertical drag-to-dismiss, backdrop tap, and ESC key.
 */
export const SwingingDrawer: React.FC<SwingingDrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  kicker,
  accent = 'terra',
  size = 'auto',
  headerRight,
  children,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 95 || info.velocity.y > 460) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center no-print"
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Drawer'}
        >
          {/* Dimmed backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="absolute inset-0 bg-ink/45 backdrop-blur-[3px]"
          />

          {/* Swinging bottom sheet */}
          <motion.div
            initial={{ y: '108%', rotate: -2.4, scale: 0.96, opacity: 0.7 }}
            animate={{
              y: 0,
              rotate: 0,
              scale: 1,
              opacity: 1,
              transition: {
                y: { type: 'spring', stiffness: 310, damping: 24, mass: 0.9 },
                rotate: { type: 'spring', stiffness: 220, damping: 14, mass: 0.85 },
                scale: { type: 'spring', stiffness: 280, damping: 22 },
                opacity: { duration: 0.18 },
              },
            }}
            exit={{
              y: '108%',
              rotate: 1.8,
              scale: 0.97,
              opacity: 0.5,
              transition: { duration: 0.24, ease: [0.32, 0.72, 0, 1] },
            }}
            style={{ transformOrigin: '50% 100%' }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.06, bottom: 0.55 }}
            onDragEnd={handleDragEnd}
            className={`relative z-10 w-full max-w-2xl rounded-t-[28px] bg-[#FFFDF9] border border-b-0 border-stone-200/90 shadow-drawer flex flex-col overflow-hidden ${
              size === 'tall' ? 'max-h-[90dvh]' : 'max-h-[84dvh]'
            }`}
          >
            {/* Drag handle bar */}
            <div className="flex flex-col items-center pt-2.5 pb-1.5 cursor-grab active:cursor-grabbing select-none shrink-0">
              <div className="h-1.5 w-12 rounded-full bg-stone-300/90" />
            </div>

            {/* Header */}
            {(title || kicker) && (
              <div className="px-5 sm:px-6 pt-1 pb-3.5 border-b border-stone-200/70 flex items-start justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  {kicker && (
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.07em] mb-1.5 ${
                        accentClass[accent] || accentClass.terra
                      }`}
                    >
                      {kicker}
                    </span>
                  )}
                  {title && (
                    <h3 className="font-display text-[26px] sm:text-[30px] leading-[1.08] text-ink truncate sm:whitespace-normal">
                      {title}
                    </h3>
                  )}
                  {subtitle && <p className="text-[13px] text-ink-muted mt-0.5">{subtitle}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {headerRight}
                  <button
                    onClick={onClose}
                    aria-label="Close drawer"
                    className="h-9 w-9 rounded-full bg-stone-100 hover:bg-stone-200/80 text-ink-soft flex items-center justify-center transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Scrollable body */}
            <div
              ref={scrollRef}
              onPointerDown={(e) => e.stopPropagation()}
              className="overflow-y-auto px-5 sm:px-6 py-4 pb-[calc(1.75rem+env(safe-area-inset-bottom,0px))] flex-1"
            >
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
