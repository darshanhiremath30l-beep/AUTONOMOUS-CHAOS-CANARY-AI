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
    <div className="p-5 rounded-xl border border-slate-800 bg-[#0c111c] flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <FolderKanban className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-slate-200">Registered Projects</h2>
        </div>
        <button
          onClick={() => setActiveNav('projects')}
          className="flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
        >
          <span>Manage Projects</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Projects List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[320px] pr-1">
        {isLoading ? (
          <div className="animate-pulse space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 bg-slate-800/50 rounded-lg" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-slate-500">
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
                className={`p-3 rounded-lg border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-950/20 border-emerald-500/50 ring-1 ring-emerald-500/30'
                    : 'bg-[#0f172a]/60 border-slate-800/80 hover:border-slate-700 hover:bg-[#111a2e]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-200">{project.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded font-medium ${
                        project.is_active
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {project.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>

                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-500" />
                    {formatDate(project.updated_at || project.created_at)}
                  </span>
                </div>

                {/* Target URL */}
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate mb-2">
                  <Globe className="w-3 h-3 text-slate-500 shrink-0" />
                  <span className="truncate">{project.target_url}</span>
                </div>

                {/* Environment stats */}
                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1.5 border-t border-slate-800/50">
                  <div className="flex items-center gap-1.5">
                    <Server className="w-3 h-3 text-cyan-400" />
                    <span>{project.environments_count} Environment(s)</span>
                  </div>
                  {project.active_environment_name && (
                    <span className="text-cyan-400 font-medium truncate max-w-[120px]">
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
