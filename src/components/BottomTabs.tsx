import React from 'react';
import { motion } from 'framer-motion';
import {
  BookOpenCheck,
  LayoutGrid,
  Lock,
  MessageSquareQuote,
  Plus,
} from 'lucide-react';
import { LangCode, TabKey } from '../types';
import { UI_LABELS } from '../lib/i18n';

interface BottomTabsProps {
  active: TabKey;
  lang: LangCode;
  showQuickFab?: boolean;
  showBadges?: boolean;
  privateCount: number;
  thinCount: number;
  onOpenPrivate: () => void;
  onOpenStory: () => void;
  onQuickAction: () => void;
  onOpenAsk: () => void;
  onOpenMore: () => void;
  moreActive?: boolean;
}

/**
 * Clean 5-slot Bottom Navigation Bar:
 * Private | Story | + (Center Gold FAB) | Ask | More
 */
export const BottomTabs: React.FC<BottomTabsProps> = ({
  active,
  lang,
  showQuickFab = true,
  showBadges = true,
  privateCount,
  thinCount,
  onOpenPrivate,
  onOpenStory,
  onQuickAction,
  onOpenAsk,
  onOpenMore,
  moreActive = false,
}) => {
  const lbl = UI_LABELS[lang]?.nav || UI_LABELS.en.nav;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-40 px-3 sm:px-4 pb-[calc(0.65rem+env(safe-area-inset-bottom,0px))] pt-2 pointer-events-none no-print flex justify-center"
    >
      <div className="pointer-events-auto glass-dock shadow-dock rounded-[28px] px-2 py-1.5 flex items-center gap-1 max-w-[540px] w-full justify-between">
        <TabButton
          label={lbl.private}
          icon={Lock}
          active={active === 'vault' && !moreActive}
          onClick={onOpenPrivate}
          badge={showBadges && privateCount > 0 ? privateCount : undefined}
          badgeTone="gold"
        />

        <TabButton
          label={lbl.story}
          icon={BookOpenCheck}
          active={active === 'story' && !moreActive}
          onClick={onOpenStory}
        />

        {showQuickFab && (
          <motion.button
            whileTap={{ scale: 0.86, rotate: -14 }}
            whileHover={{ scale: 1.07 }}
            onClick={onQuickAction}
            aria-label="Open quick drawer"
            title="Quick Actions"
            className="mx-1 h-12 w-12 sm:h-13 sm:w-13 shrink-0 rounded-[18px] bg-gold text-[#0B070D] hover:bg-gold-2 transition-colors flex items-center justify-center shadow-lg"
          >
            <Plus className="h-6 w-6" strokeWidth={2.75} />
          </motion.button>
        )}

        <TabButton
          label={lbl.ask}
          icon={MessageSquareQuote}
          active={active === 'ask' && !moreActive}
          onClick={onOpenAsk}
        />

        <TabButton
          label={lbl.more}
          icon={LayoutGrid}
          active={moreActive || active === 'reflect' || active === 'plan'}
          onClick={onOpenMore}
          badge={showBadges && thinCount > 0 ? thinCount : undefined}
          badgeTone="berry"
        />
      </div>
    </nav>
  );
};

const TabButton: React.FC<{
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  onClick: () => void;
  badge?: number;
  badgeTone?: 'berry' | 'gold';
}> = ({ label, icon: Icon, active, onClick, badge, badgeTone = 'gold' }) => (
  <button
    onClick={onClick}
    aria-current={active ? 'page' : undefined}
    className={`relative flex-1 min-w-0 min-h-[50px] py-1.5 px-1 sm:px-2.5 rounded-[18px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
      active ? 'text-gold' : 'text-muted hover:text-foreground'
    }`}
  >
    {active && (
      <motion.span
        layoutId="activeTabPill"
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className="absolute inset-0 rounded-[18px] bg-gold/15 border border-gold/35"
      />
    )}
    <span className="relative z-10 flex items-center justify-center">
      <Icon className="h-[19px] w-[19px]" />
      {badge !== undefined && badge > 0 && (
        <span
          className={`absolute -top-1.5 -right-3 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center ${
            badgeTone === 'gold' ? 'bg-gold text-[#0B070D]' : 'bg-berry text-snow'
          }`}
        >
          {badge}
        </span>
      )}
    </span>
    <span className="relative z-10 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] leading-none truncate max-w-full">
      {label}
    </span>
  </button>
);
