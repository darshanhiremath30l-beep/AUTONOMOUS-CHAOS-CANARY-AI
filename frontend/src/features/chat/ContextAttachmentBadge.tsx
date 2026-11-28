import React from 'react';
import { FileCode, FileText, X } from 'lucide-react';
import { ContextAttachment } from '../../types/chat';

interface Props {
  attachment: ContextAttachment;
  onRemove?: () => void;
  compact?: boolean;
}

export const ContextAttachmentBadge: React.FC<Props> = ({
  attachment,
  onRemove,
  compact = false,
}) => {
  const isSelection = attachment.type === 'selection';

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded bg-slate-800/90 border border-slate-700/80 text-slate-300 font-mono text-[11px] px-2 py-0.5 ${
        compact ? 'text-[10px] py-0 px-1.5' : ''
      }`}
    >
      {isSelection ? (
        <FileCode className="w-3 h-3 text-emerald-400 shrink-0" />
      ) : (
        <FileText className="w-3 h-3 text-emerald-400 shrink-0" />
      )}
      <span className="truncate max-w-[150px]">{attachment.fileName}</span>
      {isSelection && attachment.startLine && attachment.endLine && (
        <span className="text-slate-400">
          (L{attachment.startLine}-{attachment.endLine})
        </span>
      )}
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="text-slate-400 hover:text-slate-100 hover:bg-slate-700/60 rounded p-0.5 ml-0.5"
          title="Remove context attachment"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};
