import React, { useState, useRef, useEffect } from 'react';
import { Send, Square, Paperclip, FileText, FileCode } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { ContextAttachmentBadge } from './ContextAttachmentBadge';

interface Props {
  onSendMessage: (text: string) => void;
  onStopGeneration?: () => void;
  isStreaming: boolean;
}

export const ChatInput: React.FC<Props> = ({
  onSendMessage,
  onStopGeneration,
  isStreaming,
}) => {
  const [text, setText] = useState('');
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const {
    activeFile,
    selectedCode,
    attachedContexts,
    attachCurrentFile,
    attachSelectedCode,
    removeAttachment,
  } = useWorkspace();

  // Close attachment dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowAttachMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    onSendMessage(trimmed);
    setText('');
  };

  return (
    <div className="w-full select-none">
      {/* Attached Context Pills or Feedback Banner */}
      {attachedContexts.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 mb-2 px-1">
          {attachedContexts.map((att, idx) => (
            <ContextAttachmentBadge
              key={idx}
              attachment={att}
              onRemove={() => removeAttachment(idx)}
            />
          ))}
        </div>
      ) : (
        <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 mb-1.5 font-sans">
          <span>No code context attached (General prompt). Use 📎 to attach open files.</span>
          {activeFile && (
            <button
              type="button"
              onClick={attachCurrentFile}
              className="text-[#5BC0DE]/90 hover:text-[#F4D6B0] hover:underline cursor-pointer flex items-center gap-1 font-mono"
            >
              + Attach {activeFile.name}
            </button>
          )}
        </div>
      )}

      {/* Input Box matching the screenshot */}
      <div className="relative rounded-2xl border border-[#3A506B]/80 bg-[#1C2541] focus-within:border-[#5BC0DE]/70 focus-within:ring-1 focus-within:ring-[#5BC0DE]/25 transition-all p-3 shadow-inner">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask Gemini about your code..."
          rows={2}
          className="w-full resize-none bg-transparent text-sm text-slate-100 placeholder-slate-500 focus:outline-none leading-relaxed font-sans"
        />

        <div className="flex items-center justify-between mt-1 pt-1 border-t border-[#3A506B]/50">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 font-mono">
            <span>Shift+Enter for newline</span>
            {attachedContexts.length === 0 && (
              <>
                <span className="text-slate-700">•</span>
                <span className="text-slate-500 italic">unattached</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Context attachment dropdown */}
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setShowAttachMenu((prev) => !prev)}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  attachedContexts.length > 0
                    ? 'text-[#5BC0DE] bg-[#1C2541]/40 hover:bg-[#3A506B]/50'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-[#3A506B]/60'
                }`}
                title="Attach file or code selection to context"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              {showAttachMenu && (
                <div className="absolute right-0 bottom-full mb-2 w-64 rounded-xl border border-[#3A506B]/80 bg-[#1C2541] shadow-xl p-1.5 z-30 text-xs">
                  <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-[#3A506B]/60">
                    Add Context
                  </div>

                  <button
                    disabled={!activeFile}
                    onClick={() => {
                      attachCurrentFile();
                      setShowAttachMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 mt-1 rounded text-left text-slate-200 hover:bg-[#3A506B]/60 disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#5BC0DE] shrink-0" />
                    <div className="truncate flex-1">
                      <div className="font-medium truncate">Current File</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {activeFile ? activeFile.name : 'No file open'}
                      </div>
                    </div>
                  </button>

                  <button
                    disabled={!selectedCode || !selectedCode.text.trim()}
                    onClick={() => {
                      attachSelectedCode();
                      setShowAttachMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-left text-slate-200 hover:bg-[#3A506B]/60 disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                  >
                    <FileCode className="w-3.5 h-3.5 text-[#5BC0DE] shrink-0" />
                    <div className="truncate flex-1">
                      <div className="font-medium truncate">Selected Code</div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {selectedCode && selectedCode.startLine
                          ? `Lines ${selectedCode.startLine}-${selectedCode.endLine}`
                          : 'Select code in editor'}
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Send or Stop button */}
            {isStreaming ? (
              <button
                type="button"
                onClick={onStopGeneration}
                className="p-1.5 rounded-lg bg-rose-900/60 hover:bg-rose-800 text-rose-300 transition-colors cursor-pointer"
                title="Stop generation"
              >
                <Square className="w-4 h-4 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!text.trim()}
                className="p-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white disabled:opacity-40 disabled:hover:bg-[#D97706] transition-colors cursor-pointer shadow-sm"
                title="Send to Gemini"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
