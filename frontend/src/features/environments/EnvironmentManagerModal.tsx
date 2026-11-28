import React, { useState, useEffect } from 'react';
import {
  X,
  Layers,
  Plus,
  Check,
  Edit2,
  Trash2,
  Globe,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Environment, EnvironmentCreateRequest, EnvironmentUpdateRequest } from '../../types/environment';
import { EnvironmentModal } from './EnvironmentModal';

export const EnvironmentManagerModal: React.FC = () => {
  const {
    isEnvironmentManagerOpen,
    setIsEnvironmentManagerOpen,
    environmentManagerProjectId,
    projectsList,
    activeProject,
    environments: contextEnvs,
    refreshEnvironments,
    createEnvironment,
    updateEnvironment,
    deleteEnvironment,
    activateEnvironment,
  } = useWorkspace();

  const [projectEnvs, setProjectEnvs] = useState<Environment[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Edit / Create modal state
  const [isEnvFormOpen, setIsEnvFormOpen] = useState(false);
  const [editingEnv, setEditingEnv] = useState<Environment | null>(null);

  const targetProjectId = environmentManagerProjectId || activeProject?.id;
  const targetProject = projectsList.find((p) => p.id === targetProjectId) || activeProject;

  const loadData = async () => {
    if (!targetProjectId) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const list = await refreshEnvironments(targetProjectId);
      setProjectEnvs(list);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to load environments');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isEnvironmentManagerOpen && targetProjectId) {
      loadData();
    }
  }, [isEnvironmentManagerOpen, targetProjectId]);

  // Keep synced if context environments update for active project
  useEffect(() => {
    if (targetProjectId === activeProject?.id && contextEnvs.length > 0) {
      setProjectEnvs(contextEnvs);
    }
  }, [contextEnvs, targetProjectId, activeProject?.id]);

  if (!isEnvironmentManagerOpen || !targetProjectId) return null;

  const handleActivate = async (envId: string) => {
    try {
      await activateEnvironment(targetProjectId, envId);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to activate environment');
    }
  };

  const handleDelete = async (envId: string, envName: string) => {
    if (!window.confirm(`Are you sure you want to delete environment "${envName}"?`)) {
      return;
    }
    try {
      await deleteEnvironment(targetProjectId, envId);
      await loadData();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to delete environment');
    }
  };

  const handleSaveEnv = async (data: EnvironmentCreateRequest | EnvironmentUpdateRequest) => {
    if (editingEnv) {
      await updateEnvironment(targetProjectId, editingEnv.id, data);
    } else {
      await createEnvironment(targetProjectId, data as EnvironmentCreateRequest);
    }
    await loadData();
  };

  const getTypeBadgeClass = (type: string) => {
    switch (type.toLowerCase()) {
      case 'development':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'testing':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'staging':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'production':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      default:
        return 'bg-slate-700/50 text-slate-300 border-slate-600/30';
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-[#0f172a] border border-slate-800 rounded-xl max-w-2xl w-full shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#090d16]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-100 text-sm">
                  Environments for {targetProject?.name || 'Project'}
                </h3>
                <p className="text-xs text-slate-400">
                  Manage targets for testing, chaos injection and Live Canvas preview
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsEnvironmentManagerOpen(false)}
              className="text-slate-400 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-800/60 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">
                Configured Environments ({projectEnvs.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditingEnv(null);
                  setIsEnvFormOpen(true);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Environment
              </button>
            </div>

            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                <span className="text-xs">Loading environments...</span>
              </div>
            ) : projectEnvs.length === 0 ? (
              <div className="py-10 text-center border border-dashed border-slate-800 rounded-xl bg-slate-900/30">
                <Layers className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                <p className="text-xs text-slate-400 mb-3">No environments configured yet for this project.</p>
                <button
                  onClick={() => {
                    setEditingEnv(null);
                    setIsEnvFormOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Initial Environment
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {projectEnvs.map((env) => (
                  <div
                    key={env.id}
                    className={`p-4 rounded-xl border transition-all ${
                      env.is_active
                        ? 'bg-emerald-950/20 border-emerald-500/40 shadow-sm'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium text-slate-100 text-sm">{env.name}</h4>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium border uppercase tracking-wider ${getTypeBadgeClass(
                              env.environment_type
                            )}`}
                          >
                            {env.environment_type}
                          </span>
                          {env.is_active && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                              Active Target
                            </span>
                          )}
                        </div>

                        {env.description && (
                          <p className="text-xs text-slate-400">{env.description}</p>
                        )}

                        <div className="flex items-center gap-2 pt-1">
                          <Globe className="w-3.5 h-3.5 text-slate-500" />
                          <a
                            href={env.target_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                          >
                            {env.target_url}
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {!env.is_active && (
                          <button
                            onClick={() => handleActivate(env.id)}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-emerald-400 text-xs font-medium flex items-center gap-1 transition-colors border border-slate-700/60"
                            title="Set as active environment for testing"
                          >
                            <Check className="w-3 h-3" />
                            Activate
                          </button>
                        )}
                        <button
                          onClick={() => {
                            setEditingEnv(env);
                            setIsEnvFormOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                          title="Edit environment"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(env.id, env.name)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                          title="Delete environment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-3 border-t border-slate-800 bg-[#090d16] flex justify-end">
            <button
              onClick={() => setIsEnvironmentManagerOpen(false)}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>

      {/* Nested Environment Create/Edit Modal */}
      <EnvironmentModal
        isOpen={isEnvFormOpen}
        onClose={() => {
          setIsEnvFormOpen(false);
          setEditingEnv(null);
        }}
        projectId={targetProjectId}
        environmentToEdit={editingEnv}
        onSave={handleSaveEnv}
      />
    </>
  );
};
