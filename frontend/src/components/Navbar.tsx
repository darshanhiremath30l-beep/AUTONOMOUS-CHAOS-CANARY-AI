import React from 'react';
import { Sparkles, Sliders, FolderKanban } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { TopMenuBar } from './TopMenuBar';
import { FaultNovaLogo } from './FaultNovaLogo';
import { BRANDING } from '../config/branding';

export const Navbar: React.FC = () => {
  const {
    chatStatus,
    activeProject,
    activeEnvironment,
    setIsSettingsOpen,
    setIsEnvironmentManagerOpen,
    setEnvironmentManagerProjectId,
    setActiveNav,
    toggleGeminiDrawer,
  } = useWorkspace();

  const handleOpenEnvManager = () => {
    if (activeProject) {
      setEnvironmentManagerProjectId(activeProject.id);
      setIsEnvironmentManagerOpen(true);
    }
  };

  return (
    <header className="h-10 border-b border-slate-800/80 bg-[#0c1017] px-3 flex items-center justify-between select-none z-20 shrink-0">
      {/* Left section: Logo + Title + Top Menu Bar */}
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        <div
          className="flex items-center gap-2 cursor-pointer shrink-0"
          onClick={() => setActiveNav('ide')}
          title={`${BRANDING.APP_NAME} — ${BRANDING.PRIMARY_TAGLINE}`}
        >
          <FaultNovaLogo size="sm" showText={true} />
        </div>

        <div className="h-3.5 w-px bg-slate-800 shrink-0" />

        {/* Top Menu Bar Panel: File Edit Selection View Go Run Terminal Help */}
        <TopMenuBar />
      </div>

      {/* Right section: Unified Project/Env pill + Gemini Model badge */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Consolidated Project & Environment Pill */}
        {activeProject && (
          <div className="flex items-center bg-slate-800/60 hover:bg-slate-800/90 border border-slate-700/60 rounded-md text-xs px-2.5 py-0.5 gap-2 whitespace-nowrap shrink-0 transition-colors">
            <button
              onClick={() => setActiveNav('projects')}
              className="font-medium text-slate-200 hover:text-emerald-400 flex items-center gap-1.5 cursor-pointer truncate max-w-[140px] transition-colors"
              title="Click to view/switch projects"
            >
              <FolderKanban className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{activeProject.name}</span>
            </button>

            {activeEnvironment && (
              <button
                onClick={handleOpenEnvManager}
                className="text-[11px] font-mono text-emerald-400/90 hover:text-emerald-300 flex items-center gap-1 cursor-pointer pl-1.5 border-l border-slate-700 transition-colors"
                title={`Active Environment: ${activeEnvironment.name} (${activeEnvironment.environment_type}) - click to manage`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span className="uppercase font-semibold text-[10px]">{activeEnvironment.environment_type}</span>
              </button>
            )}

            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-0.5 rounded hover:bg-slate-700/70 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer ml-0.5"
              title="Project settings"
            >
              <Sliders className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Omnipresent Ask Gemini Button */}
        <button
          onClick={toggleGeminiDrawer}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-500/40 text-emerald-300 hover:text-emerald-100 transition-all cursor-pointer shadow-sm"
          title="Direct Gemini Assistant Drawer (Ctrl+I)"
        >
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-semibold">Ask Gemini</span>
        </button>

        {/* Compact Gemini Model Pill */}
        {chatStatus && (
          <button
            onClick={toggleGeminiDrawer}
            className="hidden md:flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-mono bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 text-slate-300 hover:text-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={`Active Gemini Model: ${chatStatus.model} (click to toggle assistant drawer)`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            <span className="text-[11px]">{chatStatus.model}</span>
          </button>
        )}
      </div>
    </header>
  );
};
