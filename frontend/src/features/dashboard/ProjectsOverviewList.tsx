import React from 'react';
import { FolderKanban, Globe, Server, ArrowRight, Calendar } from 'lucide-react';
import { DashboardProjectItem } from '../../types/dashboard';
import { useWorkspace } from '../../context/WorkspaceContext';

interface ProjectsOverviewListProps {
  projects: DashboardProjectItem[];
  selectedProjectId?: string;
  onSelectProject: (id: string | undefined) => void;
  isLoading: boolean;
}

export const ProjectsOverviewList: React.FC<ProjectsOverviewListProps> = ({
  projects,
  selectedProjectId,
  onSelectProject,
  isLoading,
}) => {
  const { setActiveNav } = useWorkspace();

  const formatDate = (isoString?: string) => {
    if (!isoString) return '--';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="p-5 rounded-2xl fn-surface-card flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-[#3A506B]/60 mb-4">
        <div className="flex items-center gap-2">
          <FolderKanban className="w-4 h-4 text-[#5BC0DE]" />
          <h2 className="text-sm font-semibold text-slate-100">Registered Projects</h2>
        </div>
        <button
          onClick={() => setActiveNav('projects')}
          className="flex items-center gap-1 text-[11px] font-medium text-[#5BC0DE] hover:text-[#F4D6B0] transition-colors cursor-pointer"
        >
          <span>Manage Projects</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[320px] pr-1">
        {isLoading ? (
          <div className="animate-pulse space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 bg-[#3A506B]/40 rounded-xl" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400">
            <FolderKanban className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-xs">No projects registered yet.</p>
          </div>
        ) : (
          projects.map((project) => {
            const isSelected = selectedProjectId === project.id;
            return (
              <div
                key={project.id}
                onClick={() => onSelectProject(isSelected ? undefined : project.id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#0B132B]/90 border-[#5BC0DE]/70 ring-1 ring-[#5BC0DE]/30'
                    : 'bg-[#0B132B]/55 border-[#3A506B]/60 hover:border-[#5BC0DE]/45 hover:bg-[#1C2541]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#F4D6B0]">{project.name}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                        project.is_active
                          ? 'bg-[#5BC0DE]/15 text-[#5BC0DE] border border-[#5BC0DE]/40'
                          : 'bg-[#3A506B]/50 text-slate-300'
                      }`}
                    >
                      {project.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#D97706]" />
                    {formatDate(project.updated_at || project.created_at)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-300 truncate mb-2">
                  <Globe className="w-3 h-3 text-[#5BC0DE] shrink-0" />
                  <span className="truncate">{project.target_url}</span>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1.5 border-t border-[#3A506B]/45">
                  <div className="flex items-center gap-1.5">
                    <Server className="w-3 h-3 text-[#F4D6B0]" />
                    <span>{project.environments_count} Environment(s)</span>
                  </div>
                  {project.active_environment_name && (
                    <span className="text-[#5BC0DE] font-medium truncate max-w-[120px]">
                      Active: {project.active_environment_name}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
