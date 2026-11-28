import React, { useState } from 'react';
import {
  FolderKanban,
  Plus,
  Search,
  Globe,
  Layers,
  Settings,
  Archive,
  RotateCcw,
  Trash2,
  Check,
  ExternalLink,
  Shield,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Project } from '../../types/project';

export const ProjectsView: React.FC = () => {
  const {
    projectsList,
    activeProject,
    isProjectLoading,
    selectProject,
    archiveProject,
    restoreProject,
    deleteProject,
    setIsSettingsOpen,
    setIsCreateProjectOpen,
    setIsEnvironmentManagerOpen,
    setEnvironmentManagerProjectId,
  } = useWorkspace();

  const [searchQuery, setSearchQuery] = useState('');
  const [tabFilter, setTabFilter] = useState<'active' | 'archived'>('active');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);

  // Filter projects by active/archived tab and search query
  const filteredProjects = projectsList.filter((p) => {
    const matchesTab = tabFilter === 'active' ? !p.is_archived : p.is_archived;
    if (!matchesTab) return false;
    if (!searchQuery.trim()) return true;
    const term = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(term) ||
      p.slug.toLowerCase().includes(term) ||
      (p.description && p.description.toLowerCase().includes(term)) ||
      p.target_url.toLowerCase().includes(term)
    );
  });

  const handleSelect = async (projectId: string) => {
    setActionError(null);
    setBusyProjectId(projectId);
    try {
      await selectProject(projectId);
    } catch (err: any) {
      setActionError(err.message || 'Failed to activate project');
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleArchive = async (projectId: string) => {
    setActionError(null);
    setBusyProjectId(projectId);
    try {
      await archiveProject(projectId);
    } catch (err: any) {
      setActionError(err.message || 'Failed to archive project');
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleRestore = async (projectId: string) => {
    setActionError(null);
    setBusyProjectId(projectId);
    try {
      await restoreProject(projectId);
    } catch (err: any) {
      setActionError(err.message || 'Failed to restore project');
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleDelete = async (project: Project) => {
    if (!window.confirm(`Are you sure you want to permanently delete project "${project.name}" and its environments?`)) {
      return;
    }
    setActionError(null);
    setBusyProjectId(project.id);
    try {
      await deleteProject(project.id);
    } catch (err: any) {
      setActionError(err.message || 'Failed to delete project');
    } finally {
      setBusyProjectId(null);
    }
  };

  const openEnvironments = (projectId: string) => {
    setEnvironmentManagerProjectId(projectId);
    setIsEnvironmentManagerOpen(true);
  };

  return (
    <div className="flex-1 flex flex-col bg-[#0b0f17] text-slate-100 overflow-y-auto">
      {/* Top Banner / Navigation header */}
      <div className="px-8 py-6 border-b border-slate-800/80 bg-[#090d16]/60 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <FolderKanban className="w-4 h-4" />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-slate-100">Projects & Environments</h2>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl">
              Manage your testing suites, target applications, and isolated multi-environment stages (Dev, Test, Staging, Prod).
            </p>
          </div>

          <button
            onClick={() => setIsCreateProjectOpen(true)}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-2 transition-all shadow-md shadow-emerald-950/40 cursor-pointer self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            New Project
          </button>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-7xl w-full mx-auto p-8 space-y-6">
        {/* Error notification */}
        {actionError && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Filters and search */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 self-start">
            <button
              onClick={() => setTabFilter('active')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tabFilter === 'active'
                  ? 'bg-slate-800 text-emerald-400 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Active Projects
            </button>
            <button
              onClick={() => setTabFilter('archived')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                tabFilter === 'archived'
                  ? 'bg-slate-800 text-amber-400 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Archived
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects or URLs..."
              className="w-full bg-slate-900/90 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500/80 transition-colors"
            />
          </div>
        </div>

        {/* Content list */}
        {isProjectLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
            <span className="text-xs">Loading projects...</span>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="py-16 text-center border border-dashed border-slate-800/80 rounded-2xl bg-slate-900/20">
            <FolderKanban className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-300 mb-1">
              {tabFilter === 'active' ? 'No active projects found' : 'No archived projects'}
            </h3>
            <p className="text-xs text-slate-500 mb-4 max-w-sm mx-auto">
              {searchQuery
                ? 'No projects match your search query.'
                : 'Get started by creating a new testing project for your web application.'}
            </p>
            {tabFilter === 'active' && !searchQuery && (
              <button
                onClick={() => setIsCreateProjectOpen(true)}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Create Project
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProjects.map((project) => {
              const isSelected = activeProject?.id === project.id;
              const isBusy = busyProjectId === project.id;

              return (
                <div
                  key={project.id}
                  className={`rounded-xl border p-5 flex flex-col justify-between transition-all relative ${
                    isSelected
                      ? 'bg-[#0f172a]/90 border-emerald-500/50 shadow-lg shadow-emerald-950/20 ring-1 ring-emerald-500/30'
                      : 'bg-slate-900/40 border-slate-800/90 hover:border-slate-700/80 hover:bg-slate-900/70'
                  }`}
                >
                  {/* Top Bar inside Card */}
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-slate-100 text-sm">{project.name}</h3>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                              Active
                            </span>
                          )}
                          {project.is_archived && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                              Archived
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] font-mono text-slate-500">{project.slug}</p>
                      </div>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-slate-400 line-clamp-2 min-h-[32px]">
                      {project.description || 'No description provided.'}
                    </p>

                    {/* Target URL */}
                    <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="flex items-center gap-1 text-slate-400">
                          <Globe className="w-3 h-3 text-emerald-400" /> Target URL:
                        </span>
                        <a
                          href={project.target_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-400 hover:text-emerald-300 font-mono flex items-center gap-1 truncate max-w-[170px]"
                        >
                          {project.target_url}
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      </div>

                      {project.allowed_domains && project.allowed_domains.length > 0 && (
                        <div className="flex items-center gap-1 text-[10px] text-slate-500 truncate">
                          <Shield className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                          <span>Allowed: {project.allowed_domains.join(', ')}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="pt-4 mt-4 border-t border-slate-800/80 flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      {!isSelected && !project.is_archived && (
                        <button
                          onClick={() => handleSelect(project.id)}
                          disabled={isBusy}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600/30 text-slate-300 hover:text-emerald-400 border border-slate-700/60 text-xs font-medium flex items-center gap-1 transition-colors"
                          title="Activate this project"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          Activate
                        </button>
                      )}

                      <button
                        onClick={() => openEnvironments(project.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1 transition-colors border border-slate-700/40"
                        title="Manage Environments"
                      >
                        <Layers className="w-3.5 h-3.5 text-blue-400" />
                        Envs
                      </button>

                      <button
                        onClick={() => setIsSettingsOpen(true)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                        title="Project Settings"
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {project.is_archived ? (
                        <button
                          onClick={() => handleRestore(project.id)}
                          disabled={isBusy}
                          className="p-1.5 rounded-lg text-amber-400 hover:text-amber-300 hover:bg-slate-800 transition-colors"
                          title="Restore project"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          onClick={() => handleArchive(project.id)}
                          disabled={isBusy}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors"
                          title="Archive project"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={() => handleDelete(project)}
                        disabled={isBusy}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                        title="Delete project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
