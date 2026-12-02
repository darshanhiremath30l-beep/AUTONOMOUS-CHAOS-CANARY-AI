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
    <aside className="w-14 border-r border-slate-800/80 bg-[#090d16] flex flex-col items-center py-3 select-none z-10">
      <div className="flex flex-col gap-2 w-full px-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              title={item.label}
              className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all cursor-pointer relative group ${
                isActive
                  ? 'bg-slate-800 text-emerald-400 border border-slate-700/80 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Icon className="w-5 h-5" />
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-emerald-400 rounded-r"></span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
