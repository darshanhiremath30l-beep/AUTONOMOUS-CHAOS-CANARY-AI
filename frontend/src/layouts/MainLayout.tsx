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
    <div className="h-screen w-screen flex flex-col bg-[#0b0f17] text-slate-100 overflow-hidden font-sans">
      <Navbar />
      <div className="flex-1 flex overflow-hidden relative">
        <Sidebar />
        <main className="flex-1 flex overflow-hidden">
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
            className="w-[480px] max-w-[92vw] h-full border-l border-slate-800 bg-[#0b0f17] shadow-2xl flex flex-col z-30 animate-in slide-in-from-right duration-200"
            role="complementary"
            aria-label="Gemini AI Assistant Drawer"
          >
            <GeminiChat isDrawer={true} onClose={() => setIsGeminiDrawerOpen(false)} />
          </aside>
        )}
      </div>

      {/* Floating Quick Access Button when drawer is closed */}
      {!isGeminiDrawerOpen && (
        <button
          onClick={toggleGeminiDrawer}
          className="fixed bottom-4 right-4 z-40 flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-xs shadow-lg shadow-emerald-950/60 hover:shadow-emerald-900/80 transition-all cursor-pointer border border-emerald-400/40 select-none group"
          title="Direct Gemini Assistant Drawer (Ctrl+I)"
        >
          <Sparkles className="w-4 h-4 text-emerald-200 group-hover:rotate-12 transition-transform" />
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
