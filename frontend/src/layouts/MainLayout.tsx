import React, { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Sidebar } from '../components/Sidebar';
import { DashboardView } from '../features/dashboard/DashboardView';
import { IdeWorkspace } from '../features/ide/IdeWorkspace';
import { LiveCanvas } from '../features/canvas/LiveCanvas';
import { NetworkSimulatorView } from '../features/network/NetworkSimulatorView';
import { ProjectsView } from '../features/projects/ProjectsView';
import { ProjectSettingsModal } from '../features/settings/ProjectSettingsModal';
import { ProjectCreateModal } from '../features/projects/ProjectCreateModal';
import { EnvironmentManagerModal } from '../features/environments/EnvironmentManagerModal';
import { GeminiChat } from '../features/chat/GeminiChat';
import { useWorkspace } from '../context/WorkspaceContext';

export const MainLayout: React.FC = () => {
  const { activeNav, isGeminiDrawerOpen, setIsGeminiDrawerOpen, toggleGeminiDrawer } = useWorkspace();

  // Global keyboard shortcut: Ctrl+I or Ctrl+Alt+G toggles Gemini Assistant
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.key.toLowerCase() === 'i') || (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'g')) {
        e.preventDefault();
        toggleGeminiDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleGeminiDrawer]);

  return (
    <div className="h-screen w-screen flex flex-col fn-ambient-bg text-slate-100 overflow-hidden font-sans">
      <Navbar />
      <div className="flex-1 flex overflow-hidden relative">
        <Sidebar />
        <main className="flex-1 flex overflow-hidden relative">
          {activeNav === 'dashboard' && (
            <DashboardView />
          )}

          {activeNav === 'projects' && (
            <ProjectsView />
          )}

          {activeNav === 'ide' && (
            <IdeWorkspace />
          )}

          {activeNav === 'canvas' && (
            <LiveCanvas isFullWidth={true} />
          )}

          {activeNav === 'network' && (
            <NetworkSimulatorView />
          )}
        </main>

        {/* Global Omnipresent Gemini Assistant Side Drawer */}
        {isGeminiDrawerOpen && (
          <aside
            className="w-[480px] max-w-[92vw] h-full border-l border-[#3A506B]/70 bg-[#0B132B]/95 backdrop-blur-xl shadow-2xl flex flex-col z-30 animate-in slide-in-from-right duration-200"
            role="complementary"
            aria-label="Gemini AI Assistant Drawer"
          >
            <GeminiChat isDrawer={true} onClose={() => setIsGeminiDrawerOpen(false)} />
          </aside>
        )}
      </div>

      {/* Floating Quick Access Pill matching palette */}
      {!isGeminiDrawerOpen && (
        <button
          onClick={toggleGeminiDrawer}
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#D97706] to-[#b86205] hover:from-[#e6820e] hover:to-[#D97706] text-white font-semibold text-xs shadow-lg shadow-[#D97706]/30 hover:shadow-[#D97706]/50 transition-all cursor-pointer border border-[#F4D6B0]/40 select-none group"
          title="Direct Gemini Assistant Drawer (Ctrl+I)"
        >
          <Sparkles className="w-4 h-4 text-[#F4D6B0] group-hover:rotate-12 transition-transform" />
          <span>Ask Gemini</span>
        </button>
      )}

      {/* Global Modals */}
      <ProjectSettingsModal />
      <ProjectCreateModal />
      <EnvironmentManagerModal />
    </div>
  );
};
