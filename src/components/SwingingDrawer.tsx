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
  terra: 'text-gold bg-gold/15 border border-gold/30',
  pattern: 'text-good bg-good/15 border border-good/30',
  turn: 'text-info bg-info/15 border border-info/30',
  blind: 'text-bad bg-bad/15 border border-bad/30',
  ink: 'text-foreground bg-panel-2 border border-line-2',
  slate: 'text-muted bg-panel-2 border border-line',
};

/**
 * Collecto-styled Signature Swinging Bottom Drawer:
 * - Swings in with pendulum spring physics (slight tilt settling to 0°)
 * - True touch/pointer swipe-down to dismiss on mobile AND desktop
 * - Bottom sheet on phones, centered wide floating drawer on desktop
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
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move initial focus inside dialog for keyboard & screen-reader users
    const raf = requestAnimationFrame(() => {
      const first = panelRef.current?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      (first ?? panelRef.current)?.focus();
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      triggerRef.current?.focus?.();
    };
  }, [open, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 85 || info.velocity.y > 420) {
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
          {/* Dimmed blur backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-[4px]"
          />

          {/* Swinging swipeable bottom sheet */}
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={{ y: '108%', rotate: -2.6, scale: 0.96, opacity: 0.75 }}
            animate={{
              y: 0,
              rotate: 0,
              scale: 1,
              opacity: 1,
              transition: {
                y: { type: 'spring', stiffness: 320, damping: 24, mass: 0.85 },
                rotate: { type: 'spring', stiffness: 215, damping: 14, mass: 0.85 },
                scale: { type: 'spring', stiffness: 280, damping: 22 },
                opacity: { duration: 0.16 },
              },
            }}
            exit={{
              y: '108%',
              rotate: 2,
              scale: 0.97,
              opacity: 0.5,
              transition: { duration: 0.22, ease: [0.32, 0.72, 0, 1] },
            }}
            style={{ transformOrigin: '50% 100%', touchAction: 'none' }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.6 }}
            onDragEnd={handleDragEnd}
            className={`relative z-10 w-full max-w-2xl rounded-t-[28px] bg-panel border border-b-0 border-line-2 shadow-drawer flex flex-col overflow-hidden ${
              size === 'tall' ? 'max-h-[92dvh]' : 'max-h-[85dvh]'
            }`}
          >
            {/* Swipe Handle Bar */}
            <div className="flex flex-col items-center pt-3 pb-2 cursor-grab active:cursor-grabbing select-none shrink-0">
              <div className="h-1.5 w-14 rounded-full bg-line-2" />
              <span className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.14em] text-dim sm:hidden">
                Swipe down to close
              </span>
            </div>

            {/* Header */}
            {(title || kicker) && (
              <div className="px-5 sm:px-6 pt-0.5 pb-3.5 border-b border-line flex items-start justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  {kicker && (
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-[0.12em] mb-1.5 ${
                        accentClass[accent] || accentClass.terra
                      }`}
                    >
                      {kicker}
                    </span>
                  )}
                  {title && (
                    <h3 className="font-display text-[17px] sm:text-[20px] leading-snug text-foreground uppercase tracking-tight">
                      {title}
                    </h3>
                  )}
                  {subtitle && <p className="text-[12.5px] text-muted mt-0.5">{subtitle}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {headerRight}
                  <button
                    onClick={onClose}
                    aria-label="Close drawer"
                    className="h-11 w-11 rounded-full bg-panel-2 hover:bg-line text-muted hover:text-foreground flex items-center justify-center transition-colors border border-line"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Scrollable Body (native scroll works without fighting swipe drag) */}
            <div
              onPointerDown={(e) => e.stopPropagation()}
              style={{ touchAction: 'pan-y' }}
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
