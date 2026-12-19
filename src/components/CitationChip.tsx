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
      className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-panel-2 hover:bg-gold/15 border border-line hover:border-gold/50 text-[11px] font-mono text-muted hover:text-gold transition-all text-left max-w-full min-h-[34px]"
    >
      {citation.isPrivate ? (
        <Lock className="h-3 w-3 shrink-0 text-gold" />
      ) : (
        <FileText className="h-3 w-3 shrink-0 text-dim group-hover:text-gold" />
      )}
      <span className="truncate">
        {compact ? citation.sourceName.split('.')[0] : citation.sourceName}:{citation.lineStart}
      </span>
      {!compact && citation.date && (
        <span className="text-dim shrink-0 hidden sm:inline">· {citation.date.slice(5)}</span>
      )}
    </button>
  );
};
