import React from 'react';
import { motion } from 'framer-motion';
import {
  BookOpenCheck,
  CalendarCheck2,
  FolderArchive,
  MessageSquareQuote,
  Plus,
  Sparkles,
} from 'lucide-react';
import { TabKey } from '../types';

interface BottomTabsProps {
  active: TabKey;
  onChange: (tab: TabKey) => void;
  onQuickAction: () => void;
  sourceCount: number;
  thinCount: number;
}

const TABS: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'vault', label: 'Vault', icon: FolderArchive },
  { key: 'reflect', label: 'Reflect', icon: Sparkles },
  { key: 'ask', label: 'Ask', icon: MessageSquareQuote },
  { key: 'plan', label: 'Plan', icon: CalendarCheck2 },
  { key: 'story', label: 'Story', icon: BookOpenCheck },
];

export const BottomTabs: React.FC<BottomTabsProps> = ({
  active,
  onChange,
  onQuickAction,
  sourceCount,
  thinCount,
}) => {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 inset-x-0 z-40 px-2.5 sm:px-4 pb-[calc(0.65rem+env(safe-area-inset-bottom,0px))] pt-2 pointer-events-none no-print flex justify-center"
    >
      <div className="pointer-events-auto glass-dock shadow-dock rounded-[26px] px-1.5 py-1.5 flex items-center gap-0.5 sm:gap-1 max-w-[560px] w-full justify-between">
        {TABS.slice(0, 2).map((t) => (
          <TabButton
            key={t.key}
            tab={t}
            active={active === t.key}
            onClick={() => onChange(t.key)}
            badge={t.key === 'vault' ? sourceCount : thinCount > 0 ? thinCount : undefined}
            badgeTone={t.key === 'reflect' ? 'gold' : 'info'}
          />
        ))}

        {/* Center Swinging Drawer FAB */}
        <motion.button
          whileTap={{ scale: 0.86, rotate: -14 }}
          whileHover={{ scale: 1.07 }}
          onClick={onQuickAction}
          aria-label="Open quick drawer"
          title="Swipeable Quick Drawer"
          className="mx-0.5 sm:mx-1.5 h-12 w-12 shrink-0 rounded-[18px] bg-gold text-[#0B070D] hover:bg-gold-2 transition-colors flex items-center justify-center shadow-lg"
        >
          <Plus className="h-6 w-6" strokeWidth={2.75} />
        </motion.button>

        {TABS.slice(2).map((t) => (
          <TabButton
            key={t.key}
            tab={t}
            active={active === t.key}
            onClick={() => onChange(t.key)}
          />
        ))}
      </div>
    </nav>
  );
};

const TabButton: React.FC<{
  tab: (typeof TABS)[number];
  active: boolean;
  onClick: () => void;
  badge?: number;
  badgeTone?: 'info' | 'gold';
}> = ({ tab, active, onClick, badge, badgeTone = 'info' }) => {
  const Icon = tab.icon;
  return (
    <button
      onClick={onClick}
      className={`relative flex-1 min-w-0 min-h-[48px] py-1.5 px-1 sm:px-2.5 rounded-[18px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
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
      <span className="relative z-10 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] leading-none">
        {tab.label}
      </span>
    </button>
  );
};
