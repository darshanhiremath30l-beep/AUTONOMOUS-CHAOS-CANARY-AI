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
  ScanSearch,
  MousePointerClick,
  Link2,
  FileText,
  FormInput,
  Menu,
  Sparkles,
  Search,
  Copy,
  Check,
  Lock,
  Compass,
  ShieldAlert,
  Navigation,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { browserService } from '../../services/browserService';
import {
  BrowserElementScanResponse,
  BrowserRuntimeStatus,
  BrowserSession,
  BrowserSessionStatus,
  ExplorationRun,
  ExplorationRunDetail,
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

const CATEGORY_META: Record<string, { label: string; badgeClass: string }> = {
  button: {
    label: 'Buttons',
    badgeClass: 'bg-[#5BC0DE]/15 text-[#5BC0DE] border-[#5BC0DE]/40',
  },
  link: {
    label: 'Links',
    badgeClass: 'bg-[#F4D6B0]/15 text-[#F4D6B0] border-[#F4D6B0]/40',
  },
  form: {
    label: 'Forms',
    badgeClass: 'bg-[#D97706]/20 text-[#F4D6B0] border-[#D97706]/50',
  },
  input: {
    label: 'Inputs',
    badgeClass: 'bg-[#5BC0DE]/20 text-[#5BC0DE] border-[#5BC0DE]/50',
  },
  menu: {
    label: 'Menus',
    badgeClass: 'bg-[#3A506B]/60 text-[#F4D6B0] border-[#3A506B]',
  },
  other_interactive: {
    label: 'Interactive',
    badgeClass: 'bg-[#3A506B]/40 text-slate-300 border-[#3A506B]',
  },
};

export const LiveCanvas: React.FC<LiveCanvasProps> = ({ isFullWidth = false }) => {
  const { activeProject, activeEnvironment, setIsSettingsOpen } = useWorkspace();

  const defaultTargetUrl = (activeEnvironment?.target_url || activeProject?.target_url || '').trim();
  const [targetUrlInput, setTargetUrlInput] = useState<string>(defaultTargetUrl);
  const [headless, setHeadless] = useState<boolean>(true);
  const [viewportIdx, setViewportIdx] = useState<number>(0);

  const [runtimeStatus, setRuntimeStatus] = useState<BrowserRuntimeStatus | null>(null);
  const [sessions, setSessions] = useState<BrowserSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  // Feature 3.2: Intelligent Element Detection state
  const [elementScan, setElementScan] = useState<BrowserElementScanResponse | null>(null);
  const [isScanningElements, setIsScanningElements] = useState<boolean>(false);
  const [isLoadingElements, setIsLoadingElements] = useState<boolean>(false);
  const [includeHiddenScan, setIncludeHiddenScan] = useState<boolean>(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [elementSearch, setElementSearch] = useState<string>('');
  const [copiedElemId, setCopiedElemId] = useState<string | null>(null);

  // Feature 3.3: Autonomous Exploration state
  const [explorations, setExplorations] = useState<ExplorationRun[]>([]);
  const [selectedExploration, setSelectedExploration] = useState<ExplorationRunDetail | null>(null);
  const [isExploring, setIsExploring] = useState<boolean>(false);
  const [maxPages, setMaxPages] = useState<number>(5);
  const [maxDepth, setMaxDepth] = useState<number>(2);
  const [maxInteractions, setMaxInteractions] = useState<number>(6);
  const [safeMode, setSafeMode] = useState<boolean>(true);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLaunching, setIsLaunching] = useState<boolean>(false);
  const [busySessionId, setBusySessionId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  const fetchSessionElements = useCallback(async (sessionId: string) => {
    setIsLoadingElements(true);
    try {
      const scan = await browserService.listElements(sessionId);
      setElementScan(scan);
    } catch {
      setElementScan(null);
    } finally {
      setIsLoadingElements(false);
    }
  }, []);

  const fetchSessionExplorations = useCallback(async (sessionId: string) => {
    try {
      const runs = await browserService.listExplorations(sessionId);
      setExplorations(runs);
      if (runs.length > 0) {
        const detail = await browserService.getExploration(runs[0].id);
        setSelectedExploration(detail);
      } else {
        setSelectedExploration(null);
      }
    } catch {
      setExplorations([]);
      setSelectedExploration(null);
    }
  }, []);

  useEffect(() => {
    fetchBrowserState();
  }, [fetchBrowserState]);

  useEffect(() => {
    const hasInitializing = sessions.some((s) => s.status === 'initializing');
    if (!hasInitializing) return;
    const timer = setTimeout(() => {
      fetchBrowserState();
    }, 2500);
    return () => clearTimeout(timer);
  }, [sessions, fetchBrowserState]);

  useEffect(() => {
    if (selectedSessionId) {
      fetchSessionElements(selectedSessionId);
      fetchSessionExplorations(selectedSessionId);
    } else {
      setElementScan(null);
      setExplorations([]);
      setSelectedExploration(null);
    }
  }, [selectedSessionId, fetchSessionElements, fetchSessionExplorations]);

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
      await fetchBrowserState();
    } finally {
      setIsLaunching(false);
    }
  };

  const handleDetectElements = async (sessionId: string) => {
    setErrorMsg(null);
    setIsScanningElements(true);
    try {
      const res = await browserService.detectElements(sessionId, {
        include_hidden: includeHiddenScan,
        max_elements: 250,
      });
      setElementScan(res);
      setCategoryFilter('all');
    } catch (err: any) {
      const detail =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.message ||
        'Failed to inspect interactive elements.';
      setErrorMsg(detail);
    } finally {
      setIsScanningElements(false);
    }
  };

  const handleStartExploration = async (sessionId: string) => {
    setErrorMsg(null);
    setIsExploring(true);
    try {
      const runDetail = await browserService.exploreSession(sessionId, {
        max_pages: maxPages,
        max_depth: maxDepth,
        max_interactions_per_page: maxInteractions,
        safe_mode: safeMode,
      });
      setSelectedExploration(runDetail);
      await Promise.all([
        fetchSessionExplorations(sessionId),
        fetchSessionElements(sessionId),
        fetchBrowserState(),
      ]);
    } catch (err: any) {
      const detail =
        err.response?.data?.message ||
        err.response?.data?.detail ||
        err.message ||
        'Autonomous exploration failed.';
      setErrorMsg(detail);
    } finally {
      setIsExploring(false);
    }
  };

  const handleSelectExplorationRun = async (runId: string) => {
    try {
      const detail = await browserService.getExploration(runId);
      setSelectedExploration(detail);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load exploration run details.');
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
      if (selectedSessionId === sessionId) {
        setSelectedSessionId(null);
        setElementScan(null);
      }
      await fetchBrowserState();
    } catch (err: any) {
      const detail = err.response?.data?.message || err.response?.data?.detail || err.message || 'Failed to delete session.';
      setErrorMsg(detail);
    } finally {
      setBusySessionId(null);
    }
  };

  const handleCopySelector = (id: string, selector: string) => {
    navigator.clipboard?.writeText(selector).catch(() => {});
    setCopiedElemId(id);
    setTimeout(() => setCopiedElemId(null), 1500);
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

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'button':
        return <MousePointerClick className="w-3.5 h-3.5 text-[#5BC0DE]" />;
      case 'link':
        return <Link2 className="w-3.5 h-3.5 text-[#F4D6B0]" />;
      case 'form':
        return <FileText className="w-3.5 h-3.5 text-[#D97706]" />;
      case 'input':
        return <FormInput className="w-3.5 h-3.5 text-[#5BC0DE]" />;
      case 'menu':
        return <Menu className="w-3.5 h-3.5 text-[#F4D6B0]" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-slate-300" />;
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

  const filteredElements = (elementScan?.elements || []).filter((el) => {
    if (categoryFilter !== 'all' && el.category !== categoryFilter) return false;
    if (!elementSearch.trim()) return true;
    const q = elementSearch.toLowerCase();
    return (
      (el.label || '').toLowerCase().includes(q) ||
      el.selector.toLowerCase().includes(q) ||
      el.tag_name.toLowerCase().includes(q) ||
      (el.role || '').toLowerCase().includes(q) ||
      (el.element_type || '').toLowerCase().includes(q)
    );
  });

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
              <span>Playwright Autonomous Testing Canvas</span>
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-[#D97706]/20 text-[#F4D6B0] border border-[#D97706]/40">
                Phase 3.3
              </span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Browser sessions, interactive element detection & safe autonomous exploration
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

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {(selectedSession.status === 'active' || selectedSession.is_runtime_alive) && (
                    <button
                      type="button"
                      onClick={() => handleDetectElements(selectedSession.id)}
                      disabled={isScanningElements}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#5BC0DE]/15 hover:bg-[#5BC0DE]/25 border border-[#5BC0DE]/50 text-[#5BC0DE] hover:text-[#F4D6B0] text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {isScanningElements ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Scanning DOM...</span>
                        </>
                      ) : (
                        <>
                          <ScanSearch className="w-3.5 h-3.5" />
                          <span>Detect Elements</span>
                        </>
                      )}
                    </button>
                  )}

                  {selectedSession.status === 'active' || selectedSession.is_runtime_alive ? (
                    <button
                      type="button"
                      onClick={() => handleStopSession(selectedSession.id)}
                      disabled={busySessionId === selectedSession.id}
                      className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#D97706] hover:bg-[#e6820e] text-white text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>{busySessionId === selectedSession.id ? 'Stopping...' : 'Stop'}</span>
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

            <div className="flex-1 overflow-y-auto space-y-2 max-h-[300px] pr-1">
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

        {/* Feature 3.2: Intelligent Element Detection Results Panel */}
        {selectedSession && (
          <div className="p-5 rounded-2xl fn-surface-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#3A506B]/60">
              <div className="flex items-center gap-2.5">
                <ScanSearch className="w-4 h-4 text-[#5BC0DE]" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Detected Interactive Elements
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {elementScan
                      ? `Scanned ${elementScan.summary.total} element(s) on ${elementScan.page_url}`
                      : 'Run DOM detection on an active browser session to map interactive controls'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer px-2.5 py-1 rounded-full bg-[#0B132B]/70 border border-[#3A506B]/60">
                  <input
                    type="checkbox"
                    checked={includeHiddenScan}
                    onChange={(e) => setIncludeHiddenScan(e.target.checked)}
                    className="rounded border-[#3A506B] text-[#5BC0DE]"
                  />
                  <span>Include hidden</span>
                </label>

                {(selectedSession.status === 'active' || selectedSession.is_runtime_alive) && (
                  <button
                    type="button"
                    onClick={() => handleDetectElements(selectedSession.id)}
                    disabled={isScanningElements}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#5BC0DE]/15 hover:bg-[#5BC0DE]/25 border border-[#5BC0DE]/50 text-[#5BC0DE] hover:text-[#F4D6B0] text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {isScanningElements ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Scanning...</span>
                      </>
                    ) : (
                      <>
                        <ScanSearch className="w-3.5 h-3.5" />
                        <span>{elementScan && elementScan.summary.total > 0 ? 'Rescan Page' : 'Scan Interactive Elements'}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Category Summary Filter Pills & Search */}
            {elementScan && elementScan.summary.total > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                      categoryFilter === 'all'
                        ? 'bg-[#5BC0DE]/20 text-[#5BC0DE] border-[#5BC0DE]/60'
                        : 'bg-[#0B132B]/60 text-slate-300 border-[#3A506B]/60 hover:border-[#5BC0DE]/40'
                    }`}
                  >
                    All ({elementScan.summary.total})
                  </button>
                  {Object.entries(CATEGORY_META).map(([catKey, meta]) => {
                    const count = elementScan.summary.by_category[catKey] || 0;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => setCategoryFilter(catKey)}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                          categoryFilter === catKey
                            ? 'bg-[#5BC0DE]/20 text-[#5BC0DE] border-[#5BC0DE]/60'
                            : 'bg-[#0B132B]/60 text-slate-300 border-[#3A506B]/60 hover:border-[#5BC0DE]/40'
                        }`}
                      >
                        {getCategoryIcon(catKey)}
                        <span>
                          {meta.label} ({count})
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative min-w-[220px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={elementSearch}
                    onChange={(e) => setElementSearch(e.target.value)}
                    placeholder="Filter by label, selector, tag..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-full bg-[#0B132B]/70 border border-[#3A506B]/70 text-xs text-slate-100 focus:outline-none focus:border-[#5BC0DE]"
                  />
                </div>
              </div>
            )}

            {/* Elements List */}
            {isLoadingElements || isScanningElements ? (
              <div className="animate-pulse space-y-2 py-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-14 bg-[#3A506B]/30 rounded-xl" />
                ))}
              </div>
            ) : !elementScan || elementScan.summary.total === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                <ScanSearch className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#5BC0DE]" />
                <p className="font-medium text-[#F4D6B0]">No Interactive Elements Recorded Yet</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {selectedSession.status === 'active' || selectedSession.is_runtime_alive
                    ? 'Click "Scan Interactive Elements" to inspect buttons, links, forms, inputs, and menus.'
                    : 'This session has already closed without a saved DOM scan.'}
                </p>
              </div>
            ) : filteredElements.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs">
                No detected elements match the current category or search filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                {filteredElements.map((el) => {
                  const meta = CATEGORY_META[el.category] || CATEGORY_META.other_interactive;
                  const isSensitive = Boolean(el.attributes?.is_sensitive);
                  return (
                    <div
                      key={el.id}
                      className="p-3 rounded-xl bg-[#0B132B]/65 border border-[#3A506B]/60 hover:border-[#5BC0DE]/50 transition-colors flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="p-1.5 rounded-lg bg-[#1C2541] border border-[#3A506B]/60 shrink-0">
                            {getCategoryIcon(el.category)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-semibold text-[#F4D6B0] truncate max-w-[200px]">
                                {el.label || `<${el.tag_name}>`}
                              </span>
                              <span className={`text-[9px] uppercase font-semibold px-1.5 py-0.2 rounded-full border ${meta.badgeClass}`}>
                                {el.category}
                              </span>
                              {isSensitive && (
                                <span className="inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.2 rounded-full bg-[#D97706]/20 text-[#F4D6B0] border border-[#D97706]/40" title="Sensitive input masked">
                                  <Lock className="w-2.5 h-2.5" />
                                  sensitive
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono flex items-center gap-2 mt-0.5">
                              <span>&lt;{el.tag_name}{el.element_type ? ` type=${el.element_type}` : ''}&gt;</span>
                              {el.role && <span>role={el.role}</span>}
                              {el.is_required && <span className="text-[#D97706]">required</span>}
                            </div>
                          </div>
                        </div>

                        <span className="text-[10px] font-mono text-[#5BC0DE] shrink-0">
                          {Math.round(el.confidence_score * 100)}%
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#1C2541]/80 border border-[#3A506B]/50">
                        <code className="text-[10px] font-mono text-slate-200 truncate" title={el.selector}>
                          {el.selector}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopySelector(el.id, el.selector)}
                          className="text-slate-400 hover:text-[#5BC0DE] transition-colors cursor-pointer shrink-0"
                          title="Copy CSS selector"
                        >
                          {copiedElemId === el.id ? (
                            <Check className="w-3 h-3 text-[#5BC0DE]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>
                          {el.is_visible ? 'Visible' : 'Hidden'} · {el.is_enabled ? 'Enabled' : 'Disabled'}
                        </span>
                        {el.bounding_box && (
                          <span className="font-mono">
                            {el.bounding_box.width}×{el.bounding_box.height} @ ({el.bounding_box.x},{el.bounding_box.y})
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Feature 3.3: Autonomous Website Exploration Panel */}
        {selectedSession && (
          <div className="p-5 rounded-2xl fn-surface-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#3A506B]/60">
              <div className="flex items-center gap-2.5">
                <Compass className="w-4 h-4 text-[#D97706]" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Autonomous Website Exploration
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Bounded BFS page crawling and non-destructive element interaction within allowed domains
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {explorations.length > 0 && (
                  <select
                    value={selectedExploration?.id || ''}
                    onChange={(e) => e.target.value && handleSelectExplorationRun(e.target.value)}
                    className="px-3 py-1.5 rounded-full bg-[#0B132B]/80 border border-[#3A506B] text-xs text-slate-100 cursor-pointer"
                    title="Select Exploration Run"
                  >
                    {explorations.map((r) => (
                      <option key={r.id} value={r.id} className="bg-[#1C2541] text-slate-100">
                        {r.id} · {r.status} ({r.pages_visited}p / {r.interactions_executed}i)
                      </option>
                    ))}
                  </select>
                )}

                {(selectedSession.status === 'active' || selectedSession.is_runtime_alive) && (
                  <button
                    type="button"
                    onClick={() => handleStartExploration(selectedSession.id)}
                    disabled={isExploring}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#D97706] to-[#b86205] hover:from-[#e6820e] hover:to-[#D97706] text-white text-xs font-semibold cursor-pointer transition-all disabled:opacity-50 shadow-sm"
                  >
                    {isExploring ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Exploring Pages...</span>
                      </>
                    ) : (
                      <>
                        <Compass className="w-3.5 h-3.5" />
                        <span>Start Autonomous Exploration</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Exploration Bounds Controls */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-[#0B132B]/70 border border-[#3A506B]/60">
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Max Pages</label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={maxPages}
                  onChange={(e) => setMaxPages(Math.max(1, Math.min(25, Number(e.target.value) || 1)))}
                  className="w-full bg-transparent text-slate-100 font-mono text-xs outline-none"
                />
              </div>
              <div className="p-2.5 rounded-xl bg-[#0B132B]/70 border border-[#3A506B]/60">
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Max Depth</label>
                <input
                  type="number"
                  min={0}
                  max={5}
                  value={maxDepth}
                  onChange={(e) => setMaxDepth(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                  className="w-full bg-transparent text-slate-100 font-mono text-xs outline-none"
                />
              </div>
              <div className="p-2.5 rounded-xl bg-[#0B132B]/70 border border-[#3A506B]/60">
                <label className="block text-[10px] text-slate-400 uppercase mb-1">Interactions / Page</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={maxInteractions}
                  onChange={(e) => setMaxInteractions(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
                  className="w-full bg-transparent text-slate-100 font-mono text-xs outline-none"
                />
              </div>
              <label className="p-2.5 rounded-xl bg-[#0B132B]/70 border border-[#3A506B]/60 flex items-center justify-between cursor-pointer">
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase">Safe Mode</span>
                  <span className="text-[11px] text-[#5BC0DE] font-medium">
                    {safeMode ? 'Destructive Guard ON' : 'Guard Relaxed'}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={safeMode}
                  onChange={(e) => setSafeMode(e.target.checked)}
                  className="rounded border-[#3A506B] text-[#5BC0DE]"
                />
              </label>
            </div>

            {isExploring ? (
              <div className="py-10 flex flex-col items-center justify-center text-center text-slate-300 space-y-2">
                <Loader2 className="w-7 h-7 animate-spin text-[#D97706]" />
                <p className="text-xs font-medium text-[#F4D6B0]">
                  Exploring internal pages and safely testing interactive controls...
                </p>
              </div>
            ) : selectedExploration ? (
              <div className="space-y-4">
                {/* Summary KPI Row */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-[#0B132B]/65 border border-[#3A506B]/60">
                    <span className="text-[10px] text-slate-400 uppercase">Pages Visited</span>
                    <p className="text-lg font-bold text-[#5BC0DE] mt-0.5">{selectedExploration.pages_visited}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B132B]/65 border border-[#3A506B]/60">
                    <span className="text-[10px] text-slate-400 uppercase">Elements Found</span>
                    <p className="text-lg font-bold text-[#F4D6B0] mt-0.5">{selectedExploration.elements_discovered}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B132B]/65 border border-[#3A506B]/60">
                    <span className="text-[10px] text-slate-400 uppercase">Safe Actions</span>
                    <p className="text-lg font-bold text-[#5BC0DE] mt-0.5">{selectedExploration.interactions_executed}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B132B]/65 border border-[#3A506B]/60">
                    <span className="text-[10px] text-slate-400 uppercase">Guarded / Blocked</span>
                    <p className="text-lg font-bold text-[#D97706] mt-0.5">{selectedExploration.interactions_skipped}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0B132B]/65 border border-[#3A506B]/60">
                    <span className="text-[10px] text-slate-400 uppercase">Runtime Errors</span>
                    <p className="text-lg font-bold text-slate-100 mt-0.5">{selectedExploration.errors_detected}</p>
                  </div>
                </div>

                {/* Step Audit Trail */}
                <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                  {selectedExploration.steps.map((step) => {
                    const isBlocked = step.outcome.startsWith('blocked');
                    const isFailed = step.outcome === 'failed';
                    return (
                      <div
                        key={step.id}
                        className="p-2.5 rounded-xl bg-[#0B132B]/60 border border-[#3A506B]/55 flex items-center justify-between gap-3 text-[11px]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="font-mono text-[10px] text-slate-500 w-5 text-right shrink-0">
                            #{step.step_order}
                          </span>
                          {isBlocked ? (
                            <ShieldAlert className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                          ) : isFailed ? (
                            <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                          ) : step.action_type === 'navigate' ? (
                            <Navigation className="w-3.5 h-3.5 text-[#5BC0DE] shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#5BC0DE] shrink-0" />
                          )}
                          <span className="px-2 py-0.2 rounded-full text-[9px] uppercase font-semibold bg-[#1C2541] border border-[#3A506B]/70 text-[#F4D6B0] shrink-0">
                            {step.action_type}
                          </span>
                          <span className="truncate text-slate-200 font-medium">
                            {step.target_label || step.page_url}
                          </span>
                          {step.details?.reason && (
                            <span className="text-[10px] text-[#D97706] truncate hidden md:inline">
                              · {step.details.reason}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0 font-mono text-[10px]">
                          {step.http_status && (
                            <span className="text-[#5BC0DE]">{step.http_status}</span>
                          )}
                          <span
                            className={`px-2 py-0.2 rounded-full border ${
                              isBlocked
                                ? 'bg-[#D97706]/15 text-[#F4D6B0] border-[#D97706]/40'
                                : isFailed
                                ? 'bg-rose-950/40 text-rose-300 border-rose-500/40'
                                : 'bg-[#5BC0DE]/10 text-[#5BC0DE] border-[#5BC0DE]/35'
                            }`}
                          >
                            {step.outcome}
                          </span>
                          <span className="text-slate-400 w-12 text-right">{step.duration_ms}ms</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs">
                <Compass className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#D97706]" />
                <p className="font-medium text-[#F4D6B0]">No Exploration Run Recorded Yet</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Launch an active session and click "Start Autonomous Exploration" to crawl pages safely.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
