import React, { useEffect } from 'react';
import { Folder, FileCode, AppWindow, ArrowRight, X } from 'lucide-react';

interface OpenFolderWindowModalProps {
  isOpen: boolean;
  type: 'folder' | 'file';
  itemName: string;
  itemCount?: number;
  onOpenNewWindow: () => void;
  onOpenThisWindow: () => void;
  onClose: () => void;
}

export const OpenFolderWindowModal: React.FC<OpenFolderWindowModalProps> = ({
  isOpen,
  type,
  itemName,
  itemCount,
  onOpenNewWindow,
  onOpenThisWindow,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter') {
        onOpenNewWindow();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, onOpenNewWindow]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs select-none">
      <div className="w-[480px] max-w-[95vw] rounded-xl border border-[#3A506B] bg-[#161c27] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-[#3A506B]/60 bg-[#10141e] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {type === 'folder' ? (
              <div className="w-7 h-7 rounded-lg bg-[#1C2541]/80 border border-[#5BC0DE]/40 flex items-center justify-center text-[#5BC0DE]">
                <Folder className="w-4 h-4" />
              </div>
            ) : (
              <div className="w-7 h-7 rounded-lg bg-sky-950/80 border border-sky-500/40 flex items-center justify-center text-sky-400">
                <FileCode className="w-4 h-4" />
              </div>
            )}
            <h3 className="font-semibold text-slate-100 text-sm tracking-tight">
              {type === 'folder' ? 'Open Folder' : 'Open File'}
            </h3>
          </div>

          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-200 hover:bg-[#3A506B]/60 rounded transition-colors cursor-pointer"
            title="Cancel (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-200 leading-relaxed">
            Do you want to open this {type === 'folder' ? 'folder' : 'file'} in a new window, or in this window?
          </p>

          <div className="p-3 rounded-lg border border-[#3A506B]/60 bg-[#0B132B] flex items-center justify-between text-xs font-mono">
            <div className="flex items-center gap-2 truncate">
              {type === 'folder' ? (
                <Folder className="w-4 h-4 text-[#5BC0DE] shrink-0" />
              ) : (
                <FileCode className="w-4 h-4 text-sky-400 shrink-0" />
              )}
              <span className="font-semibold text-slate-100 truncate">{itemName}</span>
            </div>
            {itemCount !== undefined && (
              <span className="text-[11px] text-slate-400 font-sans shrink-0 pl-2">
                {itemCount} {itemCount === 1 ? 'file' : 'files'}
              </span>
            )}
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Opening in a new window keeps your existing project intact without merging or overwriting any current files.
          </p>
        </div>

        {/* Modal Footer matching VS Code action buttons */}
        <div className="px-5 py-3.5 border-t border-[#3A506B]/60 bg-[#10141e] flex items-center justify-end gap-2.5">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#3A506B] hover:bg-[#3A506B]/60 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            onClick={onOpenThisWindow}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3A506B]/60 hover:bg-[#3A506B] text-slate-200 text-xs font-medium transition-colors cursor-pointer border border-[#3A506B]"
          >
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            <span>This Window</span>
          </button>

          <button
            onClick={onOpenNewWindow}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-semibold shadow-md shadow-[#0B132B] transition-colors cursor-pointer"
          >
            <AppWindow className="w-3.5 h-3.5" />
            <span>Open in New Window</span>
          </button>
        </div>
      </div>
    </div>
  );
};
