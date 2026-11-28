import React from 'react';
import { X, Sparkles } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

export const EditorTabs: React.FC = () => {
  const {
    openFiles,
    activeFilePath,
    openFileByPath,
    closeFile,
    attachCurrentFile,
    setIdeTab,
  } = useWorkspace();

  if (openFiles.length === 0) return null;

  return (
    <div className="h-9 border-b border-slate-800 bg-[#0c101a] flex items-center justify-between px-2 overflow-x-auto select-none">
      <div className="flex items-center gap-1 overflow-x-auto">
        {openFiles.map((file) => {
          const isActive = activeFilePath === file.path;
          return (
            <div
              key={file.path}
              onClick={() => openFileByPath(file.path)}
              className={`flex items-center gap-2 px-3 py-1 text-xs rounded-t-md transition-colors cursor-pointer group border-t-2 ${
                isActive
                  ? 'bg-[#0f172a] text-emerald-300 border-emerald-400 font-medium'
                  : 'bg-transparent text-slate-400 hover:text-slate-200 border-transparent hover:bg-slate-800/40'
              }`}
            >
              <span className="truncate max-w-[140px]">{file.name}</span>
              {file.isDirty ? (
                <span className="w-2 h-2 rounded-full bg-amber-400 group-hover:hidden" title="Unsaved changes" />
              ) : null}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeFile(file.path);
                }}
                className="p-0.5 hover:bg-slate-700/60 rounded text-slate-400 hover:text-slate-200 transition-colors"
                title="Close file"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 shrink-0 ml-2">
        {activeFilePath && (
          <button
            onClick={() => {
              attachCurrentFile();
              setIdeTab('chat');
            }}
            className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-400 border border-emerald-500/30 transition-colors cursor-pointer"
            title="Attach this file to Gemini Assistant"
          >
            <Sparkles className="w-3 h-3" />
            <span>Ask Gemini</span>
          </button>
        )}
      </div>
    </div>
  );
};
