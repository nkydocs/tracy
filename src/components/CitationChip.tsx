import React from 'react';
import { FileText, Lock } from 'lucide-react';
import { Citation } from '../types';

export const CitationChip: React.FC<{
  citation: Citation;
  onClick: (citation: Citation) => void;
  compact?: boolean;
}> = ({ citation, onClick, compact }) => {
  return (
    <button
      type="button"
      onClick={() => onClick(citation)}
      title={citation.quote}
      className="group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100/90 hover:bg-terra-soft border border-stone-200 hover:border-terra/40 text-[11px] font-mono text-ink-soft hover:text-terra-deep transition-all text-left max-w-full"
    >
      {citation.isPrivate ? (
        <Lock className="h-3 w-3 shrink-0 text-amber-700" />
      ) : (
        <FileText className="h-3 w-3 shrink-0 text-ink-muted group-hover:text-terra" />
      )}
      <span className="truncate">
        {compact ? citation.sourceName.split('.')[0] : citation.sourceName}:{citation.lineStart}
      </span>
      {!compact && citation.date && (
        <span className="text-ink-muted/70 shrink-0 hidden sm:inline">· {citation.date.slice(5)}</span>
      )}
    </button>
  );
};
