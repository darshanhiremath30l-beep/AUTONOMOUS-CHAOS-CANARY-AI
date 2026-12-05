import React from 'react';
import { LayoutDashboard, FolderKanban, Folder, Code2, Network, Settings } from 'lucide-react';
import { useWorkspace, NavItem } from '../context/WorkspaceContext';

export const Sidebar: React.FC = () => {
  const { activeNav, setActiveNav, setIsSettingsOpen } = useWorkspace();

  const navItems: { id: NavItem; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Intelligence Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'Projects & Envs', icon: FolderKanban },
    { id: 'ide', label: 'IDE & Explorer', icon: Folder },
    { id: 'canvas', label: 'Live Canvas', icon: Code2 },
    { id: 'network', label: 'Network Simulator', icon: Network },
    { id: 'settings', label: 'Project Settings', icon: Settings },
  ];

  const handleNavClick = (id: NavItem) => {
    if (id === 'settings') {
      setIsSettingsOpen(true);
      return;
    }
    setActiveNav(id);
  };

  return (
    <aside className="w-14 border-r border-[#3A506B]/60 bg-[#0B132B]/85 backdrop-blur-md flex flex-col items-center py-3 select-none z-10">
      <div className="flex flex-col gap-2.5 w-full px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              title={item.label}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer relative group ${
                isActive
                  ? 'bg-[#1C2541] text-[#5BC0DE] border border-[#5BC0DE]/50 shadow-md shadow-[#5BC0DE]/15'
                  : 'text-slate-400 hover:text-[#F4D6B0] hover:bg-[#1C2541]/70 border border-transparent hover:border-[#3A506B]/50'
              }`}
            >
              <Icon className="w-5 h-5" />
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-gradient-to-b from-[#5BC0DE] to-[#D97706] rounded-r"></span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
