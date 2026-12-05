import React, { useState, useEffect, useCallback } from 'react';
import {
  Monitor,
  Play,
  Square,
  RefreshCw,
  Globe,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  Layers,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { browserService } from '../../services/browserService';
import {
  BrowserRuntimeStatus,
  BrowserSession,
  BrowserSessionStatus,
} from '../../types/browser';

interface LiveCanvasProps {
  isFullWidth?: boolean;
}

const VIEWPORT_PRESETS = [
  { label: 'Desktop (1280×720)', width: 1280, height: 720 },
  { label: 'Laptop (1440×900)', width: 1440, height: 900 },
  { label: 'Full HD (1920×1080)', width: 1920, height: 1080 },
  { label: 'Mobile (390×844)', width: 390, height: 844 },
];

export const LiveCanvas: React.FC<LiveCanvasProps> = ({ isFullWidth = false }) => {
  const { activeProject, activeEnvironment, setIsSettingsOpen } = useWorkspace();

  const defaultTargetUrl = (activeEnvironment?.target_url || activeProject?.target_url || '').trim();
  const [targetUrlInput, setTargetUrlInput] = useState<string>(defaultTargetUrl);
  const [headless, setHeadless] = useState<boolean>(true);
  const [viewportIdx, setViewportIdx] = useState<number>(0);

  const [runtimeStatus, setRuntimeStatus] = useState<BrowserRuntimeStatus | null>(null);
  const [sessions, setSessions] = useState<BrowserSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLaunching, setIsLaunching] = useState<boolean>(false);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sync default target URL when project/environment switches
  useEffect(() => {
    setTargetUrlInput(defaultTargetUrl);
  }, [defaultTargetUrl, activeProject?.id, activeEnvironment?.id]);

  const fetchBrowserState = useCallback(async () => {
    setIsLoading(true);
    try {
      const [rt, list] = await Promise.all([
        browserService.getRuntimeStatus(),
        browserService.listSessions({
          project_id: activeProject?.id,
          environment_id: activeEnvironment?.id,
          limit: 25,
        }),
      ]);
      setRuntimeStatus(rt);
      setSessions(list);
      setSelectedSessionId((prev) => {
        if (prev && list.some((s) => s.id === prev)) return prev;
        const firstActive = list.find((s) => s.status === 'active');
        return firstActive?.id || list[0]?.id || null;
      });
    } catch (err: any) {
      const detail = err.response?.data?.message || err.response?.data?.detail || err.message || 'Failed to load browser runtime state.';
      setErrorMsg(detail);
    } finally {
      setIsLoading(false);
    }
  }, [activeProject?.id, activeEnvironment?.id]);

  useEffect(() => {
    fetchBrowserState();
  }, [fetchBrowserState]);

  const handleLaunchSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) {
      setErrorMsg('Select or create a project before launching a browser session.');
      return;
    }

    setErrorMsg(null);
    setIsLaunching(true);
    const vp = VIEWPORT_PRESETS[viewportIdx] || VIEWPORT_PRESETS[0];

    try {
      const created = await browserService.createSession({
        project_id: activeProject.id,
        environment_id: activeEnvironment?.id || null,
        target_url: targetUrlInput.trim() || undefined,
        headless,
        viewport_width: vp.width,
        viewport_height: vp.height,
        timeout_ms: runtimeStatus?.default_timeout_ms || 30000,
      });
      setSelectedSessionId(created.id);
      await fetchBrowserState();
    } catch (err: any) {
      const detail =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.message ||
        'Unable to start browser session.';
      setErrorMsg(detail);
      // Still refresh sessions so any persisted failed/timeout attempt is visible
      await fetchBrowserState();
    } finally {
      setIsLaunching(false);
    }
  };

  const handleStopSession = async (sessionId: string) => {
    setErrorMsg(null);
    setBusySessionId(sessionId);
    try {
      await browserService.stopSession(sessionId);
      await fetchBrowserState();
    } catch (err: any) {
      const detail = err.response?.data?.message || err.response?.data?.detail || err.message || 'Failed to stop session.';
      setErrorMsg(detail);
    } finally {
      setBusySessionId(null);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    setErrorMsg(null);
    setBusySessionId(sessionId);
    try {
      await browserService.deleteSession(sessionId);
      if (selectedSessionId === sessionId) setSelectedSessionId(null);
      await fetchBrowserState();
    } catch (err: any) {
      const detail = err.response?.data?.message || err.response?.data?.detail || err.message || 'Failed to delete session.';
      setErrorMsg(detail);
    } finally {
      setBusySessionId(null);
    }
  };

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) || null;

  const getStatusBadge = (status: BrowserSessionStatus) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#5BC0DE]/15 text-[#5BC0DE] border border-[#5BC0DE]/45">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5BC0DE] animate-pulse" />
            ACTIVE
          </span>
        );
      case 'stopped':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#3A506B]/50 text-slate-300 border border-[#3A506B]">
            <CheckCircle2 className="w-3 h-3 text-slate-400" />
            STOPPED
          </span>
        );
      case 'timeout':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#D97706]/20 text-[#F4D6B0] border border-[#D97706]/50">
            <Clock className="w-3 h-3 text-[#D97706]" />
            TIMEOUT
          </span>
        );
      case 'crashed':
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-rose-950/50 text-rose-300 border border-rose-500/40">
            <XCircle className="w-3 h-3 text-rose-400" />
            {status.toUpperCase()}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#1C2541] text-[#F4D6B0] border border-[#3A506B]">
            <Loader2 className="w-3 h-3 animate-spin" />
            {status.toUpperCase()}
          </span>
        );
    }
  };

  const formatTime = (iso?: string | null) => {
    if (!iso) return '--';
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className={`${isFullWidth ? 'flex-1' : 'w-[45%]'} h-full flex flex-col fn-ambient-bg overflow-hidden select-none transition-all`}>
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-[#3A506B]/60 bg-[#1C2541]/90 backdrop-blur-md flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-xl bg-[#0B132B]/80 border border-[#5BC0DE]/40 text-[#5BC0DE]">
            <Monitor className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-semibold text-slate-100 text-sm tracking-tight flex items-center gap-2">
              <span>Playwright Browser Runtime</span>
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-[#D97706]/20 text-[#F4D6B0] border border-[#D97706]/40">
                Phase 3.1
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Isolated Chromium session control with SSRF & domain boundary enforcement
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {runtimeStatus && (
            <div
              className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border ${
                runtimeStatus.status === 'ready'
                  ? 'bg-[#0B132B]/70 border-[#5BC0DE]/45 text-[#5BC0DE]'
                  : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
              }`}
              title={runtimeStatus.message}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  runtimeStatus.status === 'ready' ? 'bg-[#5BC0DE] animate-pulse' : 'bg-rose-400'
                }`}
              />
              <span>
                Chromium {runtimeStatus.status === 'ready' ? 'Ready' : 'Unavailable'} ·{' '}
                {runtimeStatus.active_sessions_count}/{runtimeStatus.max_concurrent_sessions} Active
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={fetchBrowserState}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1C2541] hover:bg-[#3A506B] border border-[#3A506B] text-[#F4D6B0] hover:text-[#5BC0DE] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh sessions & runtime status"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Error Banner */}
        {errorMsg && (
          <div className="p-3.5 rounded-2xl border border-[#D97706]/50 bg-[#1C2541]/95 text-[#F4D6B0] flex items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Launch Session Form */}
        <form onSubmit={handleLaunchSession} className="p-5 rounded-2xl fn-surface-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#3A506B]/60">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#5BC0DE]" />
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F4D6B0]">
                Start Isolated Browser Session
              </h3>
            </div>
            {activeProject && (
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span>Project: <strong className="text-[#F4D6B0]">{activeProject.name}</strong></span>
                {activeEnvironment && (
                  <span className="px-2 py-0.5 rounded-full bg-[#3A506B]/50 text-[#5BC0DE] text-[10px] font-mono uppercase">
                    {activeEnvironment.name}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
            {/* Target URL */}
            <div className="lg:col-span-6 space-y-1.5">
              <label className="text-[11px] font-medium text-slate-300 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#5BC0DE]" />
                  Target URL (SSRF Protected)
                </span>
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="text-[10px] text-[#5BC0DE] hover:underline cursor-pointer"
                >
                  Allowed Domains
                </button>
              </label>
              <input
                type="text"
                value={targetUrlInput}
                onChange={(e) => setTargetUrlInput(e.target.value)}
                placeholder="http://localhost:3000"
                className="w-full px-3.5 py-2 rounded-xl bg-[#0B132B]/80 border border-[#3A506B] text-slate-100 text-xs font-mono focus:outline-none focus:border-[#5BC0DE]"
              />
            </div>

            {/* Viewport */}
            <div className="lg:col-span-3 space-y-1.5">
              <label className="text-[11px] font-medium text-slate-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#F4D6B0]" />
                Viewport
              </label>
              <select
                value={viewportIdx}
                onChange={(e) => setViewportIdx(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#0B132B]/80 border border-[#3A506B] text-slate-100 text-xs focus:outline-none focus:border-[#5BC0DE] cursor-pointer"
              >
                {VIEWPORT_PRESETS.map((vp, idx) => (
                  <option key={vp.label} value={idx} className="bg-[#1C2541] text-slate-100">
                    {vp.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Execution Mode + Launch */}
            <div className="lg:col-span-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHeadless((prev) => !prev)}
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B132B]/80 hover:bg-[#3A506B]/60 border border-[#3A506B] text-xs font-medium text-[#F4D6B0] transition-colors cursor-pointer shrink-0"
                title={headless ? 'Running Headless (click for Headed window)' : 'Running Headed (click for Headless)'}
              >
                {headless ? <EyeOff className="w-3.5 h-3.5 text-[#5BC0DE]" /> : <Eye className="w-3.5 h-3.5 text-[#D97706]" />}
                <span>{headless ? 'Headless' : 'Headed'}</span>
              </button>

              <button
                type="submit"
                disabled={isLaunching || !activeProject || runtimeStatus?.status === 'unavailable'}
                className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#D97706] to-[#b86205] hover:from-[#e6820e] hover:to-[#D97706] text-white text-xs font-semibold disabled:opacity-45 transition-all cursor-pointer shadow-md"
              >
                {isLaunching ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Launching...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Launch Session</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Session Details + History Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Selected Session Inspector */}
          <div className="lg:col-span-5 p-5 rounded-2xl fn-surface-card flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#3A506B]/60">
              <h3 className="text-sm font-semibold text-slate-100">Session Inspector</h3>
              {selectedSession && getStatusBadge(selectedSession.status)}
            </div>

            {selectedSession ? (
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-[#0B132B]/70 border border-[#3A506B]/60 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Session ID</span>
                    <span className="font-mono text-[#5BC0DE]">{selectedSession.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Runtime Connected</span>
                    <span className={selectedSession.is_runtime_alive ? 'text-[#5BC0DE] font-semibold' : 'text-slate-400'}>
                      {selectedSession.is_runtime_alive ? 'Yes (Chromium Live)' : 'No (Closed)'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Mode & Viewport</span>
                    <span className="text-[#F4D6B0]">
                      {selectedSession.headless ? 'Headless' : 'Headed'} · {selectedSession.viewport_width}×{selectedSession.viewport_height}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-400 shrink-0">Page Title</span>
                    <span className="text-slate-200 truncate">{selectedSession.page_title || '--'}</span>
                  </div>
                  <div className="space-y-0.5 pt-1 border-t border-[#3A506B]/40">
                    <span className="text-slate-400 text-[10px] uppercase">Target URL</span>
                    <p className="font-mono text-[11px] text-slate-200 break-all">{selectedSession.target_url}</p>
                  </div>
                  {selectedSession.final_url && (
                    <div className="space-y-0.5">
                      <span className="text-slate-400 text-[10px] uppercase">Resolved URL</span>
                      <p className="font-mono text-[11px] text-[#5BC0DE] break-all">{selectedSession.final_url}</p>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-[#3A506B]/40 text-[11px]">
                    <span className="text-slate-400">Started</span>
                    <span className="text-slate-300">{formatTime(selectedSession.started_at || selectedSession.created_at)}</span>
                  </div>
                  {selectedSession.stopped_at && (
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">Stopped</span>
                      <span className="text-slate-300">{formatTime(selectedSession.stopped_at)}</span>
                    </div>
                  )}
                </div>

                {selectedSession.error_message && (
                  <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/40 text-rose-200 text-[11px]">
                    {selectedSession.error_message}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  {selectedSession.status === 'active' || selectedSession.is_runtime_alive ? (
                    <button
                      type="button"
                      onClick={() => handleStopSession(selectedSession.id)}
                      disabled={busySessionId === selectedSession.id}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>{busySessionId === selectedSession.id ? 'Stopping...' : 'Stop Session'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleDeleteSession(selectedSession.id)}
                      disabled={busySessionId === selectedSession.id}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#3A506B]/60 hover:bg-rose-900/60 text-slate-200 hover:text-rose-200 text-xs font-medium cursor-pointer transition-colors disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Record</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-10 flex flex-col items-center justify-center text-center text-slate-400">
                <Monitor className="w-9 h-9 mb-2.5 opacity-40 text-[#5BC0DE]" />
                <p className="text-xs font-medium text-[#F4D6B0]">No Browser Session Selected</p>
                <p className="text-[11px] text-slate-400 mt-1 max-w-xs">
                  Launch a Playwright Chromium session above or select a session from the history panel.
                </p>
              </div>
            )}
          </div>

          {/* Persisted Browser Sessions Table */}
          <div className="lg:col-span-7 p-5 rounded-2xl fn-surface-card flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#3A506B]/60 mb-3">
              <h3 className="text-sm font-semibold text-slate-100">Browser Sessions (PostgreSQL)</h3>
              <span className="text-[11px] text-[#5BC0DE] font-mono">{sessions.length} recorded</span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 max-h-[340px] pr-1">
              {isLoading && sessions.length === 0 ? (
                <div className="animate-pulse space-y-2">
                  {Array.from({ length: 3 }).map((_, idx) => (
                    <div key={idx} className="h-14 bg-[#3A506B]/30 rounded-xl" />
                  ))}
                </div>
              ) : sessions.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  No browser sessions recorded for the current project/environment scope yet.
                </div>
              ) : (
                sessions.map((s) => {
                  const isSelected = selectedSessionId === s.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => setSelectedSessionId(s.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-[#0B132B]/90 border-[#5BC0DE]/70 ring-1 ring-[#5BC0DE]/30'
                          : 'bg-[#0B132B]/55 border-[#3A506B]/60 hover:border-[#5BC0DE]/45'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {getStatusBadge(s.status)}
                          <span className="font-mono text-[11px] text-[#F4D6B0] truncate">
                            {s.page_title || s.id}
                          </span>
                          <span className="text-[10px] text-slate-400 px-1.5 py-0.2 rounded bg-[#1C2541] border border-[#3A506B]/50">
                            {s.headless ? 'Headless' : 'Headed'}
                          </span>
                        </div>
                        <p className="font-mono text-[11px] text-slate-400 truncate">{s.target_url}</p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {(s.status === 'active' || s.is_runtime_alive) ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStopSession(s.id);
                            }}
                            disabled={busySessionId === s.id}
                            className="p-1.5 rounded-lg bg-[#D97706]/20 hover:bg-[#D97706] text-[#F4D6B0] hover:text-white border border-[#D97706]/40 transition-colors cursor-pointer"
                            title="Stop browser session"
                          >
                            <Square className="w-3.5 h-3.5 fill-current" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteSession(s.id);
                            }}
                            disabled={busySessionId === s.id}
                            className="p-1.5 rounded-lg hover:bg-rose-900/50 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
                            title="Delete session record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
