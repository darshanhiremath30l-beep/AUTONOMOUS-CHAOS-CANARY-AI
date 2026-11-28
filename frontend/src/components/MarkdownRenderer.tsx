import React, { useState } from 'react';
import { Check, Copy, Play, Zap, FileEdit, Bug, ArrowRight } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [actionDoneIndex, setActionDoneIndex] = useState<{ [idx: number]: string }>({});

  const {
    executeAgentAction,
    activeFile,
  } = useWorkspace();

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleRunCommand = async (cmd: string, index: number) => {
    // Strip leading comments or prompts if present
    const cleanCmd = cmd
      .split('\n')
      .map((l) => l.replace(/^(PS\s+[^>]+>|\$|>|#)\s*/, ''))
      .filter((l) => l.trim() && !l.trim().startsWith('#'))
      .join(' && ');

    setActionDoneIndex((prev) => ({ ...prev, [index]: 'Running...' }));
    await executeAgentAction('terminal_command', cleanCmd || cmd);
    setActionDoneIndex((prev) => ({ ...prev, [index]: 'Executed' }));
    setTimeout(() => {
      setActionDoneIndex((prev) => {
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }, 2500);
  };

  const handleInjectFault = async (rawCode: string, index: number) => {
    let faultType: 'latency' | 'offline' | 'timeout' = 'latency';
    const lower = rawCode.toLowerCase();
    if (lower.includes('offline') || lower.includes('disconnect')) {
      faultType = 'offline';
    } else if (lower.includes('timeout') || lower.includes('500')) {
      faultType = 'timeout';
    }

    setActionDoneIndex((prev) => ({ ...prev, [index]: 'Injecting...' }));
    await executeAgentAction('inject_fault', faultType);
    setActionDoneIndex((prev) => ({ ...prev, [index]: 'Injected!' }));
    setTimeout(() => {
      setActionDoneIndex((prev) => {
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }, 2500);
  };

  const handleApplyCode = async (code: string, index: number) => {
    setActionDoneIndex((prev) => ({ ...prev, [index]: 'Applying...' }));
    await executeAgentAction('apply_code', code);
    setActionDoneIndex((prev) => ({ ...prev, [index]: 'Applied!' }));
    setTimeout(() => {
      setActionDoneIndex((prev) => {
        const next = { ...prev };
        delete next[index];
        return next;
      });
    }, 2500);
  };

  // Split content by code blocks: ```lang ... ```
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-200">
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          // Extract language and code
          const firstLineEnd = part.indexOf('\n');
          let language = 'code';
          let code = '';
          if (firstLineEnd !== -1) {
            language = part.slice(3, firstLineEnd).trim() || 'code';
            code = part.slice(firstLineEnd + 1, -3);
          } else {
            code = part.slice(3, -3);
          }

          const lowerLang = language.toLowerCase();
          const lowerCode = code.toLowerCase();

          const isTerminalBlock =
            ['bash', 'sh', 'shell', 'zsh', 'powershell', 'cmd', 'ps1', 'terminal', 'action:terminal'].includes(lowerLang) ||
            lowerCode.startsWith('npm ') ||
            lowerCode.startsWith('pytest') ||
            lowerCode.startsWith('cd ') ||
            lowerCode.startsWith('git ') ||
            lowerCode.startsWith('alembic ') ||
            lowerCode.startsWith('python -m');

          const isFaultBlock =
            lowerLang.startsWith('action:fault') ||
            lowerCode.startsWith('chaos latency') ||
            lowerCode.startsWith('chaos offline') ||
            lowerCode.includes('type: latency') ||
            lowerCode.includes('type: offline');

          const isCodeBlock =
            !isTerminalBlock &&
            !isFaultBlock &&
            ['python', 'typescript', 'tsx', 'javascript', 'jsx', 'json', 'sql', 'html', 'css', 'yaml', 'ini'].includes(lowerLang);

          const isDebugBlock = lowerLang === 'action:debug';
          const isNavigateBlock = lowerLang === 'action:navigate';

          return (
            <div
              key={idx}
              className="my-3 rounded-lg border border-slate-700/60 bg-[#070b12] overflow-hidden font-mono text-xs shadow-md"
            >
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800 bg-[#0e1420] text-slate-400">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400/90 flex items-center gap-1.5">
                  {isFaultBlock ? <Zap className="w-3 h-3 text-amber-400" /> : null}
                  {isTerminalBlock ? <Play className="w-3 h-3 text-emerald-400" /> : null}
                  {language}
                </span>

                <div className="flex items-center gap-2">
                  {/* Direct Agent Execution Buttons */}
                  {isTerminalBlock && (
                    <button
                      onClick={() => handleRunCommand(code, idx)}
                      className="flex items-center gap-1 text-[11px] font-sans font-medium text-emerald-300 hover:text-emerald-100 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/40 px-2 py-0.5 rounded cursor-pointer transition-colors shadow-sm"
                      title="Directly execute in FaultNova integrated terminal"
                    >
                      <Play className="w-3 h-3 text-emerald-400 fill-emerald-400" />
                      <span>{actionDoneIndex[idx] || 'Run in Terminal'}</span>
                    </button>
                  )}

                  {isFaultBlock && (
                    <button
                      onClick={() => handleInjectFault(code, idx)}
                      className="flex items-center gap-1 text-[11px] font-sans font-medium text-amber-300 hover:text-amber-100 bg-amber-950/80 hover:bg-amber-900 border border-amber-500/40 px-2 py-0.5 rounded cursor-pointer transition-colors shadow-sm"
                      title="Directly inject simulated fault into Live Canvas"
                    >
                      <Zap className="w-3 h-3 text-amber-400 fill-amber-400" />
                      <span>{actionDoneIndex[idx] || 'Inject in Canvas'}</span>
                    </button>
                  )}

                  {isCodeBlock && (
                    <button
                      onClick={() => handleApplyCode(code, idx)}
                      className="flex items-center gap-1 text-[11px] font-sans font-medium text-sky-300 hover:text-sky-100 bg-sky-950/80 hover:bg-sky-900 border border-sky-500/40 px-2 py-0.5 rounded cursor-pointer transition-colors shadow-sm"
                      title={activeFile ? `Apply code directly into ${activeFile.name}` : 'Apply code into active file'}
                    >
                      <FileEdit className="w-3 h-3 text-sky-400" />
                      <span>{actionDoneIndex[idx] || (activeFile ? `Apply to ${activeFile.name}` : 'Apply to Active File')}</span>
                    </button>
                  )}

                  {isDebugBlock && (
                    <button
                      onClick={() => executeAgentAction('start_debugging')}
                      className="flex items-center gap-1 text-[11px] font-sans font-medium text-rose-300 hover:text-rose-100 bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 px-2 py-0.5 rounded cursor-pointer transition-colors shadow-sm"
                      title="Start debugging session"
                    >
                      <Bug className="w-3 h-3 text-rose-400" />
                      <span>Start Debugging</span>
                    </button>
                  )}

                  {isNavigateBlock && (
                    <button
                      onClick={() => executeAgentAction('navigate', code.replace('target:', '').trim())}
                      className="flex items-center gap-1 text-[11px] font-sans font-medium text-emerald-300 hover:text-emerald-100 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/40 px-2 py-0.5 rounded cursor-pointer transition-colors shadow-sm"
                      title="Switch view"
                    >
                      <ArrowRight className="w-3 h-3 text-emerald-400" />
                      <span>Switch View</span>
                    </button>
                  )}

                  {/* Standard Copy button */}
                  <button
                    onClick={() => copyToClipboard(code, idx)}
                    className="flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-slate-200 transition-colors bg-slate-800/80 hover:bg-slate-700 px-2 py-0.5 rounded cursor-pointer"
                    title="Copy snippet"
                  >
                    {copiedIndex === idx ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 font-medium">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <pre className="p-3 overflow-x-auto text-slate-200 selection:bg-emerald-900/50">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        // Parse regular markdown lines
        const lines = part.split('\n');
        return (
          <div key={idx} className="space-y-1.5">
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lineIdx} className="h-1.5" />;

              // Headings
              if (trimmed.startsWith('### ')) {
                return (
                  <h4 key={lineIdx} className="font-semibold text-slate-100 text-sm mt-3 mb-1">
                    {parseInlineMarkdown(trimmed.slice(4))}
                  </h4>
                );
              }
              if (trimmed.startsWith('## ')) {
                return (
                  <h3 key={lineIdx} className="font-semibold text-emerald-400 text-base mt-4 mb-1">
                    {parseInlineMarkdown(trimmed.slice(3))}
                  </h3>
                );
              }
              if (trimmed.startsWith('# ')) {
                return (
                  <h2 key={lineIdx} className="font-bold text-slate-100 text-lg mt-4 mb-2">
                    {parseInlineMarkdown(trimmed.slice(2))}
                  </h2>
                );
              }

              // List items
              if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                return (
                  <li key={lineIdx} className="ml-4 list-disc text-slate-300">
                    {parseInlineMarkdown(trimmed.slice(2))}
                  </li>
                );
              }

              // Ordered list
              const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
              if (numMatch) {
                return (
                  <div key={lineIdx} className="flex items-start gap-2 ml-1 text-slate-300">
                    <span className="text-emerald-400 font-mono text-xs">{numMatch[1]}.</span>
                    <span>{parseInlineMarkdown(numMatch[2])}</span>
                  </div>
                );
              }

              return (
                <p key={lineIdx} className="text-slate-300">
                  {parseInlineMarkdown(line)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

function parseInlineMarkdown(text: string): React.ReactNode[] {
  // Regex parsing for bold **text**, inline `code`, and [link](url)
  const regex = /(\*\*.*?\*\*|`.*?`|\[.*?\]\(.*?\))/g;
  const parts = text.split(regex);

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={index}
          className="font-mono text-xs bg-slate-800 text-emerald-300 px-1.5 py-0.5 rounded border border-slate-700/60"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[(.*?)\]\((.*?)\)$/);
    if (linkMatch) {
      return (
        <a
          key={index}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-emerald-400 underline hover:text-emerald-300"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <span key={index}>{part}</span>;
  });
}
