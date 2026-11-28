import React, { useState, useRef, useEffect } from 'react';
import {
  Terminal as TerminalIcon,
  Plus,
  ChevronDown,
  MoreHorizontal,
  X,
  AlertCircle,
  MessageSquare,
  Code2,
} from 'lucide-react';
import { useWorkspace, TerminalTabType } from '../../context/WorkspaceContext';

interface TerminalLine {
  id: string;
  type: 'cmd' | 'output' | 'error' | 'success' | 'info';
  text: string;
  promptPath?: string;
}

interface TerminalSession {
  id: string;
  name: string;
  cwd: string;
  lines: TerminalLine[];
}

const TerminalBoxIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <rect x="1.5" y="2" width="13" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
    <path d="M4.5 5.5L7 8L4.5 10.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    <line x1="8.5" y1="10.5" x2="11.5" y2="10.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const TerminalDrawer: React.FC = () => {
  const {
    activeTerminalTab,
    setActiveTerminalTab,
    setIsTerminalOpen,
    terminalOutput,
    runTerminalCommand,
    clearTerminalOutput,
  } = useWorkspace();

  const [activeSessionId, setActiveSessionId] = useState<string>('esbuild');
  const [inputVal, setInputVal] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [showSessionDropdown, setShowSessionDropdown] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // Debug console state
  const [debugConsoleInput, setDebugConsoleInput] = useState('');
  const [debugConsoleLines, setDebugConsoleLines] = useState<string[]>([
    'Python 3.12.3 debugpy console (DAP v1.8.1)',
    'Type expressions to evaluate in current stack frame or test Python snippets.',
  ]);

  // Initial Sessions matching the screenshot
  const [sessions, setSessions] = useState<TerminalSession[]>([
    {
      id: 'uvicorn',
      name: 'uvicorn',
      cwd: 'D:\\AUTONOMOUS CHAOS CANARY AI',
      lines: [
        { id: '1', type: 'info', text: 'INFO:     Started server process [2048]' },
        { id: '2', type: 'info', text: 'INFO:     Waiting for application startup.' },
        { id: '3', type: 'success', text: 'INFO:     Application startup complete.' },
        { id: '4', type: 'info', text: 'INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)' },
      ],
    },
    {
      id: 'esbuild',
      name: 'esbuild',
      cwd: 'D:\\AUTONOMOUS CHAOS CANARY AI',
      lines: [
        {
          id: '1',
          type: 'cmd',
          promptPath: 'PS D:\\AUTONOMOUS CHAOS CANARY AI>',
          text: 'cd frontend',
        },
        {
          id: '2',
          type: 'cmd',
          promptPath: '>>',
          text: 'npm run dev',
        },
      ],
    },
  ]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync external terminalOutput updates into the active session
  useEffect(() => {
    if (terminalOutput.length === 0) return;
    const lastMsg = terminalOutput[terminalOutput.length - 1];
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            lines: [
              ...s.lines,
              {
                id: `line_${Date.now()}_${Math.random()}`,
                type: lastMsg.includes('Error') || lastMsg.includes('FAILED')
                  ? 'error'
                  : lastMsg.includes('passed') || lastMsg.includes('PASSED')
                    ? 'success'
                    : 'output',
                text: lastMsg,
              },
            ],
          };
        }
        return s;
      })
    );
  }, [terminalOutput]);

  // Auto scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sessions, activeSessionId]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = inputVal.trim();
    if (!cmd) return;

    setHistory((prev) => [...prev, cmd]);
    setHistoryIndex(-1);
    setInputVal('');

    // Handle clear
    if (cmd === 'clear' || cmd === 'cls') {
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSessionId ? { ...s, lines: [] } : s))
      );
      clearTerminalOutput();
      return;
    }

    // Add command to session lines
    const isPowerShellPrompt = activeSession.cwd.includes('frontend')
      ? 'PS D:\\AUTONOMOUS CHAOS CANARY AI\\frontend>'
      : 'PS D:\\AUTONOMOUS CHAOS CANARY AI>';

    const newLine: TerminalLine = {
      id: `cmd_${Date.now()}`,
      type: 'cmd',
      promptPath: isPowerShellPrompt,
      text: cmd,
    };

    setSessions((prev) =>
      prev.map((s) => (s.id === activeSessionId ? { ...s, lines: [...s.lines, newLine] } : s))
    );

    // Run backend / context logic
    runTerminalCommand(cmd);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIndex = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIndex);
      setInputVal(history[nextIndex]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === -1) return;
      const nextIndex = historyIndex + 1;
      if (nextIndex >= history.length) {
        setHistoryIndex(-1);
        setInputVal('');
      } else {
        setHistoryIndex(nextIndex);
        setInputVal(history[nextIndex]);
      }
    }
  };

  const handleAddSession = (type: string = 'powershell') => {
    const newId = `${type}_${Date.now().toString().slice(-4)}`;
    const newSession: TerminalSession = {
      id: newId,
      name: type,
      cwd: 'D:\\AUTONOMOUS CHAOS CANARY AI',
      lines: [
        {
          id: '1',
          type: 'info',
          text: `Windows PowerShell\nCopyright (C) Microsoft Corporation. All rights reserved.\n`,
        },
      ],
    };
    setSessions((prev) => [...prev, newSession]);
    setActiveSessionId(newId);
    setShowSessionDropdown(false);
  };

  const handleKillSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (sessions.length <= 1) return;
    const remaining = sessions.filter((s) => s.id !== id);
    setSessions(remaining);
    if (activeSessionId === id) {
      setActiveSessionId(remaining[remaining.length - 1].id);
    }
  };

  const tabs: Array<{ id: TerminalTabType; label: string }> = [
    { id: 'problems', label: 'Problems' },
    { id: 'output', label: 'Output' },
    { id: 'debug', label: 'Debug Console' },
    { id: 'terminal', label: 'Terminal' },
    { id: 'ports', label: 'Ports' },
    { id: 'comments', label: 'Comments' },
  ];

  return (
    <div
      className="border-t border-[#2d2d2d] bg-[#181818] flex flex-col transition-all duration-150 select-none h-64"
    >
      {/* Top Header Bar matching VS Code reference image */}
      <div className="h-8 px-3 border-b border-[#2d2d2d] bg-[#181818] flex items-center justify-between shrink-0 text-xs">
        {/* Left Tabs */}
        <div className="flex items-center gap-1.5">
          {tabs.map((tab) => {
            const isActive = activeTerminalTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTerminalTab(tab.id)}
                className={`px-2.5 py-0.5 rounded text-xs transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#2d2d2d] text-white font-normal'
                    : 'text-[#8c8c8c] hover:text-[#cccccc] hover:bg-[#20232a]/40'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right Action Icons: [+ v] [...] [|□|] [X] */}
        <div className="flex items-center gap-1 text-[#cccccc]">
          {/* New Terminal Dropdown Button (+ v) */}
          <div className="relative flex items-center">
            <button
              onClick={() => handleAddSession('powershell')}
              className="p-1 rounded hover:bg-[#2d2d2d] text-[#cccccc] hover:text-white transition-colors cursor-pointer flex items-center gap-0.5"
              title="New Terminal"
            >
              <Plus className="w-3.5 h-3.5" />
              <ChevronDown
                className="w-2.5 h-2.5 opacity-80"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowSessionDropdown((prev) => !prev);
                }}
              />
            </button>

            {showSessionDropdown && (
              <div className="absolute right-0 top-full mt-1 w-44 bg-[#1f2430] border border-slate-700 rounded shadow-xl py-1 z-50 text-xs">
                <button
                  onClick={() => handleAddSession('powershell')}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-700 text-slate-200 flex items-center gap-2"
                >
                  <TerminalIcon className="w-3.5 h-3.5 text-sky-400" />
                  <span>PowerShell</span>
                </button>
                <button
                  onClick={() => handleAddSession('bash')}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-700 text-slate-200 flex items-center gap-2"
                >
                  <TerminalIcon className="w-3.5 h-3.5 text-amber-400" />
                  <span>Git Bash</span>
                </button>
                <button
                  onClick={() => handleAddSession('node')}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-700 text-slate-200 flex items-center gap-2"
                >
                  <Code2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Node.js REPL</span>
                </button>
              </div>
            )}
          </div>

          {/* More Actions (...) */}
          <div className="relative">
            <button
              onClick={() => setShowMoreMenu((prev) => !prev)}
              className="p-1 rounded hover:bg-[#2d2d2d] text-[#cccccc] hover:text-white transition-colors cursor-pointer"
              title="More Actions..."
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
            {showMoreMenu && (
              <div className="absolute right-0 top-full mt-1 w-40 bg-[#1f2430] border border-slate-700 rounded shadow-xl py-1 z-50 text-xs">
                <button
                  onClick={() => {
                    clearTerminalOutput();
                    setSessions((prev) =>
                      prev.map((s) => (s.id === activeSessionId ? { ...s, lines: [] } : s))
                    );
                    setShowMoreMenu(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-700 text-slate-200"
                >
                  Clear Terminal
                </button>
                <button
                  onClick={() => {
                    runTerminalCommand('pytest');
                    setShowMoreMenu(false);
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-slate-700 text-slate-200"
                >
                  Run Pytest
                </button>
              </div>
            )}
          </div>

          {/* Split Terminal Icon */}
          <button
            onClick={() => handleAddSession('split')}
            className="p-1 rounded hover:bg-[#2d2d2d] text-[#cccccc] hover:text-white transition-colors cursor-pointer"
            title="Split Terminal (Ctrl+Shift+5)"
          >
            <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
              <rect x="1.5" y="1.5" width="13" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
              <line x1="8" y1="1.5" x2="8" y2="14.5" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </button>

          {/* Close Panel (X) */}
          <button
            onClick={() => setIsTerminalOpen(false)}
            className="p-1 rounded hover:bg-[#2d2d2d] text-[#cccccc] hover:text-white transition-colors cursor-pointer"
            title="Close Panel (Ctrl+`)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Drawer Body Area */}
      <div className="flex-1 overflow-hidden flex">
        {/* Terminal Tab Content */}
        {activeTerminalTab === 'terminal' && (
          <div className="flex-1 flex overflow-hidden">
            {/* Main Terminal Buffer (Left) */}
            <div
              className="flex-1 h-full overflow-y-auto px-4 py-2 font-mono text-xs text-[#cccccc] flex flex-col justify-between cursor-text bg-[#181818]"
              onClick={() => inputRef.current?.focus()}
            >
              <div className="space-y-0.5 overflow-y-auto select-text leading-relaxed">
                {activeSession.lines.map((l) => (
                  <div key={l.id} className="whitespace-pre-wrap flex items-start">
                    {l.type === 'cmd' ? (
                      <div className="flex items-center flex-wrap">
                        {l.promptPath && (
                          <span className="text-[#cccccc] select-none mr-2 font-mono">
                            {l.promptPath}
                          </span>
                        )}
                        <span className="text-white font-medium">{l.text}</span>
                      </div>
                    ) : l.type === 'error' ? (
                      <span className="text-rose-400">{l.text}</span>
                    ) : l.type === 'success' ? (
                      <span className="text-emerald-400">{l.text}</span>
                    ) : (
                      <span className="text-[#a0a0a0]">{l.text}</span>
                    )}
                  </div>
                ))}

                {/* Prompt Line matching user's image */}
                <form onSubmit={handleCommandSubmit} className="flex items-center mt-0.5">
                  {activeSession.id !== 'esbuild' || activeSession.lines.length > 2 ? (
                    <span className="text-[#cccccc] select-none font-mono mr-2 shrink-0">
                      PS {activeSession.cwd}&gt;
                    </span>
                  ) : null}
                  <div className="relative flex items-center flex-1">
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputVal}
                      onChange={(e) => setInputVal(e.target.value)}
                      onKeyDown={handleKeyDown}
                      className="bg-transparent border-none outline-none text-white font-mono text-xs p-0 m-0 w-full"
                      autoFocus
                    />
                    {inputVal.length === 0 && (
                      <span className="absolute left-0 top-0 text-[#cccccc] font-mono pointer-events-none animate-pulse">
                        _
                      </span>
                    )}
                  </div>
                </form>
                <div ref={bottomRef} />
              </div>
            </div>

            {/* Right Vertical Session List matching screenshot */}
            <div className="w-36 border-l border-[#2d2d2d] bg-[#181818] flex flex-col shrink-0 select-none text-xs p-1 space-y-0.5">
              <div className="flex-1 overflow-y-auto space-y-0.5">
                {sessions.map((sess) => {
                  const isActive = sess.id === activeSessionId;
                  return (
                    <div
                      key={sess.id}
                      onClick={() => setActiveSessionId(sess.id)}
                      className={`px-2 py-1 flex items-center justify-between cursor-pointer rounded-xs transition-colors ${
                        isActive
                          ? 'bg-[#094771]/80 border border-[#007fd4] text-white'
                          : 'text-[#cccccc] hover:bg-[#2a2d2e] border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <TerminalBoxIcon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                        <span className="truncate text-xs">{sess.name}</span>
                      </div>

                      {sessions.length > 1 && (
                        <button
                          onClick={(e) => handleKillSession(sess.id, e)}
                          className="opacity-0 group-hover:opacity-100 hover:text-rose-400 transition-opacity p-0.5 rounded cursor-pointer"
                          title="Kill Terminal"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Problems Tab Content */}
        {activeTerminalTab === 'problems' && (
          <div className="flex-1 p-6 flex flex-col items-center justify-center text-slate-500 font-sans text-xs">
            <AlertCircle className="w-8 h-8 mb-2 text-slate-600/50" />
            <p className="text-slate-300 font-medium">No problems have been detected in the workspace.</p>
            <p className="text-slate-500 text-[11px] mt-0.5">0 errors, 0 warnings found in project files.</p>
          </div>
        )}

        {/* Output Tab Content */}
        {activeTerminalTab === 'output' && (
          <div className="flex-1 p-3 overflow-y-auto font-mono text-xs text-slate-400 space-y-1 select-text bg-[#181818]">
            <div className="text-slate-500 text-[11px] pb-2 mb-2 border-b border-[#2d2d2d] flex items-center justify-between">
              <span>Channel: FaultNova (Main)</span>
              <span className="text-emerald-400">● Live Stream</span>
            </div>
            <div>[System] FaultNova background engine v1.0.0 active.</div>
            <div>[System] SQLite storage engine attached at chaos_canary.db.</div>
            <div>[System] Playwright headless CDP connection standing by.</div>
            <div className="text-emerald-400">[Sync] Browser DOM hierarchy observer listening on port 5173.</div>
            <div className="text-sky-400">[Debug] Python debug adapter (debugpy) initialized on localhost:5678.</div>
          </div>
        )}

        {/* Debug Console Tab Content */}
        {activeTerminalTab === 'debug' && (
          <div className="flex-1 flex flex-col justify-between p-3 font-mono text-xs bg-[#181818]">
            <div className="space-y-1 overflow-y-auto select-text text-slate-300">
              {debugConsoleLines.map((line, idx) => (
                <div key={idx} className="leading-relaxed">
                  {line}
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!debugConsoleInput.trim()) return;
                const cmd = debugConsoleInput.trim();
                setDebugConsoleLines((prev) => [...prev, `> ${cmd}`, `[eval] ${cmd} => <evaluated>`]);
                setDebugConsoleInput('');
              }}
              className="flex items-center gap-2 pt-2 border-t border-[#2d2d2d] mt-2"
            >
              <span className="text-emerald-400 font-bold">&gt;</span>
              <input
                type="text"
                value={debugConsoleInput}
                onChange={(e) => setDebugConsoleInput(e.target.value)}
                placeholder="Evaluate Python expression..."
                className="flex-1 bg-transparent border-none outline-none text-white font-mono text-xs"
              />
            </form>
          </div>
        )}

        {/* Ports Tab Content */}
        {activeTerminalTab === 'ports' && (
          <div className="flex-1 p-3 overflow-y-auto bg-[#181818] text-xs">
            <div className="border border-[#2d2d2d] rounded-md overflow-hidden">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-[#20232a] text-slate-400 border-b border-[#2d2d2d]">
                  <tr>
                    <th className="py-2 px-3">Port</th>
                    <th className="py-2 px-3">Process</th>
                    <th className="py-2 px-3">Forwarded Address</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2d2d2d] text-slate-300">
                  <tr className="hover:bg-[#20232a]/50">
                    <td className="py-2 px-3 text-sky-400 font-semibold">5173</td>
                    <td className="py-2 px-3">Vite Frontend Server</td>
                    <td className="py-2 px-3 text-slate-400">http://localhost:5173</td>
                    <td className="py-2 px-3 text-emerald-400">● Running</td>
                  </tr>
                  <tr className="hover:bg-[#20232a]/50">
                    <td className="py-2 px-3 text-sky-400 font-semibold">8000</td>
                    <td className="py-2 px-3">FastAPI Backend API</td>
                    <td className="py-2 px-3 text-slate-400">http://127.0.0.1:8000</td>
                    <td className="py-2 px-3 text-emerald-400">● Running</td>
                  </tr>
                  <tr className="hover:bg-[#20232a]/50">
                    <td className="py-2 px-3 text-sky-400 font-semibold">5678</td>
                    <td className="py-2 px-3">Python Debug Adapter (debugpy)</td>
                    <td className="py-2 px-3 text-slate-400">localhost:5678</td>
                    <td className="py-2 px-3 text-sky-400">● Listening</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Comments Tab Content */}
        {activeTerminalTab === 'comments' && (
          <div className="flex-1 p-6 flex flex-col items-center justify-center text-slate-500 font-sans text-xs">
            <MessageSquare className="w-8 h-8 mb-2 text-slate-600/50" />
            <p className="text-slate-300 font-medium">No comments in this workspace.</p>
            <p className="text-slate-500 text-[11px] mt-0.5">Inline comments and code reviews will appear here.</p>
          </div>
        )}
      </div>
    </div>
  );
};
