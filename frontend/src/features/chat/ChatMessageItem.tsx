import React, { useState } from 'react';
import { Sparkles, Copy, Check, AlertTriangle, RotateCcw, AlertCircle } from 'lucide-react';
import { ChatMessage } from '../../types/chat';
import { MarkdownRenderer } from '../../components/MarkdownRenderer';
import { ContextAttachmentBadge } from './ContextAttachmentBadge';

interface Props {
  message: ChatMessage;
  onRegenerate?: () => void;
}

export const ChatMessageItem: React.FC<Props> = ({ message, onRegenerate }) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const isIncomplete = message.status === 'incomplete';

  const copyResponse = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full">
      <div className="rounded-xl border border-slate-800/80 bg-[#121824]/90 p-3.5 shadow-sm transition-all hover:border-slate-700/80">
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 font-semibold text-xs tracking-wide">
            {isUser ? (
              <span className="text-slate-200">You</span>
            ) : (
              <div className="flex items-center gap-1.5 text-emerald-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gemini</span>
              </div>
            )}
          </div>

          {!isUser && !message.is_error && !isIncomplete && (
            <button
              onClick={copyResponse}
              className="text-slate-400 hover:text-slate-200 text-[11px] flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-slate-800 transition-colors cursor-pointer"
              title="Copy message"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Attached context badges */}
        {isUser && message.context_attachments && message.context_attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {message.context_attachments.map((att, idx) => (
              <ContextAttachmentBadge key={idx} attachment={att} compact />
            ))}
          </div>
        )}

        {/* Interrupted status alert banner */}
        {!isUser && isIncomplete && (
          <div className="mb-2.5 p-2 rounded-lg bg-amber-950/40 border border-amber-800/50 flex items-center justify-between text-xs text-amber-300">
            <div className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="font-medium">Generation Interrupted</span>
            </div>
            {onRegenerate && (
              <button
                onClick={onRegenerate}
                className="px-2 py-0.5 rounded bg-amber-900/60 hover:bg-amber-800 text-amber-200 text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                title="Regenerate this response"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Regenerate</span>
              </button>
            )}
          </div>
        )}

        {/* Content */}
        {message.is_error ? (
          <div className="flex flex-col gap-2 text-rose-300 text-xs bg-rose-950/30 border border-rose-900/50 p-2.5 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <div className="flex-1">
                <MarkdownRenderer content={message.content} />
              </div>
            </div>
            {onRegenerate && (
              <div className="flex justify-end pt-1 border-t border-rose-900/40">
                <button
                  onClick={onRegenerate}
                  className="px-2.5 py-1 rounded bg-rose-900/60 hover:bg-rose-800 text-rose-200 text-[11px] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry Request</span>
                </button>
              </div>
            )}
          </div>
        ) : isUser ? (
          <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
            {message.content}
          </p>
        ) : (
          <div className={isIncomplete ? 'opacity-90' : ''}>
            <MarkdownRenderer content={message.content} />
          </div>
        )}
      </div>
    </div>
  );
};
