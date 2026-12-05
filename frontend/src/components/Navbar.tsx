import React from 'react';
import { Sparkles, Sliders, FolderKanban, Sun, Moon } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { TopMenuBar } from './TopMenuBar';
import { FaultNovaLogo } from './FaultNovaLogo';
import { BRANDING } from '../config/branding';

export const Navbar: React.FC = () => {
  const {
    theme,
    toggleTheme,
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
    <header className="h-11 border-b border-[#3A506B]/60 bg-[#0B132B]/90 backdrop-blur-md px-3 flex items-center justify-between select-none z-20 shrink-0">
      {/* Left section: Logo + Title + Top Menu Bar */}
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        <div
          className="flex items-center gap-2 cursor-pointer shrink-0"
          onClick={() => setActiveNav('dashboard')}
          title={`${BRANDING.APP_NAME} — ${BRANDING.PRIMARY_TAGLINE}`}
        >
          <FaultNovaLogo size="sm" showText={true} />
        </div>

        <div className="h-3.5 w-px bg-[#3A506B]/60 shrink-0" />

        {/* Top Menu Bar Panel */}
        <TopMenuBar />
      </div>

      {/* Right section: Capsule Project/Env pill + Theme Toggle + Gemini actions */}
      <div className="flex items-center gap-2.5 shrink-0">
        {activeProject && (
          <div className="flex items-center bg-[#1C2541]/90 hover:bg-[#1C2541] border border-[#3A506B]/70 rounded-full text-xs px-3 py-1 gap-2 whitespace-nowrap shrink-0 transition-all shadow-sm">
            <button
              onClick={() => setActiveNav('projects')}
              className="font-medium text-[#F4D6B0] hover:text-[#5BC0DE] flex items-center gap-1.5 cursor-pointer truncate max-w-[140px] transition-colors"
              title="Click to view/switch projects"
            >
              <FolderKanban className="w-3.5 h-3.5 text-[#5BC0DE] shrink-0" />
              <span className="truncate">{activeProject.name}</span>
            </button>

            {activeEnvironment && (
              <button
                onClick={handleOpenEnvManager}
                className="text-[11px] font-mono text-[#5BC0DE] hover:text-[#F4D6B0] flex items-center gap-1 cursor-pointer pl-2 border-l border-[#3A506B]/70 transition-colors"
                title={`Active Environment: ${activeEnvironment.name} (${activeEnvironment.environment_type}) - click to manage`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#5BC0DE] shadow-[0_0_6px_#5BC0DE]"></span>
                <span className="uppercase font-semibold text-[10px]">{activeEnvironment.environment_type}</span>
              </button>
            )}

            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-0.5 rounded-full hover:bg-[#3A506B]/60 text-slate-300 hover:text-[#F4D6B0] transition-colors cursor-pointer ml-0.5"
              title="Project settings"
            >
              <Sliders className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Light / Dark Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#1C2541]/90 hover:bg-[#3A506B]/70 border border-[#3A506B]/70 text-[#F4D6B0] hover:text-[#5BC0DE] transition-all cursor-pointer shadow-sm"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-[#D97706]" />
              <span className="hidden sm:inline text-[11px]">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[#5BC0DE]" />
              <span className="hidden sm:inline text-[11px]">Dark</span>
            </>
          )}
        </button>

        {/* Omnipresent Ask Gemini Capsule */}
        <button
          onClick={toggleGeminiDrawer}
          className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#1C2541] hover:bg-[#3A506B] border border-[#5BC0DE]/50 text-[#5BC0DE] hover:text-[#F4D6B0] transition-all cursor-pointer shadow-sm shadow-[#5BC0DE]/10"
          title="Direct Gemini Assistant Drawer (Ctrl+I)"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
          <span>Ask Gemini</span>
        </button>

        {/* Compact Gemini Model Pill */}
        {chatStatus && (
          <button
            onClick={toggleGeminiDrawer}
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono bg-[#1C2541]/80 hover:bg-[#3A506B]/60 border border-[#3A506B]/60 text-[#F4D6B0]/90 hover:text-[#5BC0DE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={`Active Gemini Model: ${chatStatus.model} (click to toggle assistant drawer)`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]"></span>
            <span className="text-[11px]">{chatStatus.model}</span>
          </button>
        )}
      </div>
    </header>
  );
};
