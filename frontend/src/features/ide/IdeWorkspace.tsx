import React from 'react';
import { Folder, Sparkles, Terminal } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { FileTree } from './FileTree';
import { EditorTabs } from './EditorTabs';
import { CodeEditor } from './CodeEditor';
import { TerminalDrawer } from './TerminalDrawer';
import { GeminiChat } from '../chat/GeminiChat';

export const IdeWorkspace: React.FC = () => {
  const { ideTab, setIdeTab, isTerminalOpen, setIsTerminalOpen } = useWorkspace();

  return (
    <div className="flex-1 h-full flex flex-col bg-[#0B132B] overflow-hidden select-none">
      {/* Switchable Tabs matching the screenshot */}
      <div className="h-10 px-3 border-b border-[#3A506B]/80 bg-[#1C2541] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5 p-0.5 rounded-lg bg-[#1C2541] border border-[#3A506B]/60">
          <button
            onClick={() => setIdeTab('explorer')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
              ideTab === 'explorer'
                ? 'bg-[#1C2541]/80 text-[#F4D6B0] border border-[#5BC0DE]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Folder className="w-3.5 h-3.5" />
            <span>Explorer</span>
          </button>

          <button
            onClick={() => setIdeTab('chat')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
              ideTab === 'chat'
                ? 'bg-[#1C2541]/80 text-[#F4D6B0] border border-[#5BC0DE]/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#5BC0DE]" />
            <span>Gemini Chat</span>
          </button>
        </div>

        {/* Quick terminal toggle button */}
        <button
          onClick={() => setIsTerminalOpen((prev) => !prev)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
            isTerminalOpen
              ? 'bg-[#1C2541]/80 text-[#F4D6B0] border border-[#5BC0DE]/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-[#3A506B]/60'
          }`}
          title="Toggle Terminal Drawer (Ctrl+`)"
        >
          <Terminal className="w-3.5 h-3.5 text-[#5BC0DE]" />
          <span>Terminal</span>
        </button>
      </div>

      {/* Main Panel Content */}
      <div className="flex-1 h-[calc(100%-40px)] flex overflow-hidden">
        {ideTab === 'explorer' ? (
          <div className="flex-1 h-full flex overflow-hidden">
            <FileTree />
            <div className="flex-1 h-full flex flex-col overflow-hidden">
              <EditorTabs />
              <CodeEditor />
              {isTerminalOpen && <TerminalDrawer />}
            </div>
          </div>
        ) : (
          <GeminiChat />
        )}
      </div>
    </div>
  );
};
