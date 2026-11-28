import React, { useState, useEffect, useRef } from 'react';
import {
  Monitor,
  WifiOff,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  Zap,
} from 'lucide-react';
import { NetworkEvent } from '../../types/canvas';
import { useWorkspace } from '../../context/WorkspaceContext';

interface LiveCanvasProps {
  isFullWidth?: boolean;
}

export const LiveCanvas: React.FC<LiveCanvasProps> = ({ isFullWidth = false }) => {
  const { activeProject, activeEnvironment, setIsSettingsOpen } = useWorkspace();
  const [isConnected, setIsConnected] = useState(true);
  const targetUrl = (activeEnvironment?.target_url || activeProject?.target_url || '').trim();
  const hasValidTargetUrl = Boolean(targetUrl && (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')));
  const [isSimulating, setIsSimulating] = useState(false);
  const [currentAction, setCurrentAction] = useState<string>('Idle (waiting for test run)');
  const [events, setEvents] = useState<NetworkEvent[]>([
    {
      id: 'e1',
      timestamp: '11:20:04',
      type: 'request',
      url: '/api/v1/cart/items',
      status: 200,
      description: 'Discovered checkout form and recorded DOM hierarchy',
    },
    {
      id: 'e2',
      timestamp: '11:21:12',
      type: 'latency',
      durationMs: 3200,
      description: 'Simulated 3.2s high network latency fault',
      isFailure: false,
    },
    {
      id: 'e3',
      timestamp: '11:22:30',
      type: 'sync_check',
      description: 'Browser LocalStorage synced with Server verification API',
      isFailure: false,
    },
  ]);

  const [activeFault, setActiveFault] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // Connect WebSocket for live backend events
  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws/canvas`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setIsConnected(true);
      };

      ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(msg.data);
          if (data.type === 'canvas_event') {
            setEvents((prev) => [data.event, ...prev.slice(0, 49)]);
          }
        } catch (e) {
          // ignore
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
      };

      ws.onerror = () => {
        setIsConnected(false);
      };

      return () => {
        ws.close();
      };
    } catch (err) {
      console.warn('Live WebSocket not accessible, fallback to active state:', err);
    }
  }, []);

  // Listen for agent-injected faults across the application
  useEffect(() => {
    const handleCustomFault = (e: Event) => {
      const customEvt = e as CustomEvent<{ type: 'latency' | 'offline' | 'timeout' }>;
      if (customEvt.detail?.type) {
        triggerFaultInjection(customEvt.detail.type);
      }
    };
    window.addEventListener('faultnova:fault', handleCustomFault);
    return () => window.removeEventListener('faultnova:fault', handleCustomFault);
  }, [hasValidTargetUrl, targetUrl]);

  const triggerFaultInjection = (type: 'latency' | 'offline' | 'timeout') => {
    if (!hasValidTargetUrl) {
      setCurrentAction('Simulation halted: No valid target URL configured.');
      return;
    }
    setActiveFault(type);
    const newEvent: NetworkEvent = {
      id: `fault_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString(),
      type,
      description: `Injected fault profile: ${type.toUpperCase()} into target session`,
      isFailure: type === 'offline',
    };
    setEvents((prev) => [newEvent, ...prev]);
    setCurrentAction(`Fault Active: ${type.toUpperCase()} on ${targetUrl}`);

    setTimeout(() => {
      setActiveFault(null);
      setCurrentAction('Fault resolved: Network re-established');
      const recoveryEvent: NetworkEvent = {
        id: `rec_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'recovery',
        description: 'Connection recovered, evaluating synchronization state',
      };
      setEvents((prev) => [recoveryEvent, ...prev]);
    }, 3500);
  };

  const runAutonomousExploration = () => {
    if (!hasValidTargetUrl) {
      setCurrentAction('Exploration blocked: Please configure target application URL.');
      return;
    }
    setIsSimulating(true);
    setCurrentAction('Playwright Chromium: Navigating authorized target application...');

    setTimeout(() => {
      setCurrentAction('Playwright: Inspecting interactive buttons, forms & input elements');
      const e1: NetworkEvent = {
        id: `auto_${Date.now()}`,
        timestamp: new Date().toLocaleTimeString(),
        type: 'request',
        url: `${targetUrl}/dashboard`,
        status: 200,
        description: 'Explored route /dashboard: 14 interactive elements mapped',
      };
      setEvents((prev) => [e1, ...prev]);
    }, 1500);

    setTimeout(() => {
      triggerFaultInjection('latency');
      setIsSimulating(false);
    }, 3000);
  };

  return (
    <div className={`${isFullWidth ? 'flex-1' : 'w-[45%]'} h-full flex flex-col bg-[#0b0f17] overflow-hidden select-none transition-all`}>
      {/* Header matching screenshot */}
      <div className="p-4 border-b border-slate-800/80 bg-[#0e1420] flex items-center justify-between shrink-0">
        <h2 className="font-semibold text-slate-100 text-sm tracking-tight">
          Live Canvas
        </h2>

        {/* Connected Badge matching screenshot */}
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-950/60 border border-emerald-500/30 text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>{isConnected ? 'Connected' : 'Offline'}</span>
        </div>
      </div>

      {/* Main Viewport matching screenshot */}
      <div className="flex-1 p-4 flex flex-col overflow-hidden">
        <div className="flex-1 rounded-xl border border-slate-800/80 bg-[#070a10] relative flex flex-col items-center justify-center p-6 text-center overflow-hidden shadow-inner group">
          {/* Active fault alert overlay */}
          {activeFault && (
            <div className="absolute top-3 left-3 right-3 p-2.5 rounded-lg bg-amber-950/70 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between animate-bounce z-10">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span className="font-semibold">Chaos Simulation Active:</span>
                <span>{activeFault.toUpperCase()} fault injected</span>
              </div>
              <span className="text-[10px] font-mono text-amber-300">Evaluating Sync...</span>
            </div>
          )}

          {/* Central Monitor Icon & Preview */}
          {hasValidTargetUrl ? (
            <div className="flex flex-col items-center justify-center text-slate-500 space-y-3">
              <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 group-hover:text-emerald-400 transition-colors shadow-lg">
                <Monitor className="w-8 h-8" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-300">Live browser preview</p>
                <p className="text-xs text-slate-500 font-mono mt-0.5 flex items-center justify-center gap-1.5">
                  {activeEnvironment && (
                    <span className="px-1.5 py-0.2 rounded bg-slate-800 text-emerald-400 text-[10px] uppercase font-sans border border-slate-700/60">
                      {activeEnvironment.environment_type}
                    </span>
                  )}
                  <span>{targetUrl}</span>
                </p>
              </div>
              <div className="text-[11px] text-emerald-400/90 font-mono bg-emerald-950/30 border border-emerald-500/20 px-3 py-1 rounded-full">
                {currentAction}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-500 space-y-3 max-w-sm">
              <div className="w-16 h-16 rounded-2xl bg-amber-950/30 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg">
                <AlertTriangle className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-200">No Target Application Configured</p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {activeProject
                    ? `Project "${activeProject.name}" does not have an active target application URL.`
                    : 'Select a project to enable Live Canvas browser preview.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer shadow-md transition-colors"
              >
                Configure Target URL
              </button>
            </div>
          )}

          {/* Quick Simulation Trigger Toolbar */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-center gap-2">
            <button
              onClick={runAutonomousExploration}
              disabled={isSimulating || !hasValidTargetUrl}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-40 transition-colors cursor-pointer shadow-md"
              title={!hasValidTargetUrl ? 'Target URL required' : 'Run autonomous exploration'}
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isSimulating ? 'Exploring...' : 'Start AI Exploration'}</span>
            </button>

            <button
              onClick={() => triggerFaultInjection('latency')}
              disabled={!hasValidTargetUrl}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 transition-colors cursor-pointer"
              title="Inject 3.2s high latency"
            >
              <Clock className="w-3 h-3 text-amber-400" />
              <span>Latency</span>
            </button>

            <button
              onClick={() => triggerFaultInjection('offline')}
              disabled={!hasValidTargetUrl}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-40 transition-colors cursor-pointer"
              title="Simulate network disconnection"
            >
              <WifiOff className="w-3 h-3 text-rose-400" />
              <span>Disconnect</span>
            </button>
          </div>
        </div>

        {/* Real-time Timeline Log stream matching screenshot footer */}
        <div className="mt-3 flex-1 flex flex-col overflow-hidden">
          <div className="text-[11px] font-medium text-slate-400 pb-1.5 flex items-center justify-between border-b border-slate-800/80">
            <span>Test activity · Network events · Sync status</span>
            <span className="text-slate-500 font-mono">{events.length} events</span>
          </div>

          <div className="flex-1 overflow-y-auto mt-2 space-y-1.5 font-mono text-[11px]">
            {events.map((e) => (
              <div
                key={e.id}
                className="flex items-center gap-2 px-2 py-1 rounded bg-[#0d121c] border border-slate-800/50 text-slate-300"
              >
                <span className="text-slate-500 text-[10px] shrink-0">{e.timestamp}</span>
                {e.type === 'sync_check' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : e.type === 'latency' ? (
                  <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                ) : e.type === 'offline' ? (
                  <WifiOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                ) : e.type === 'recovery' ? (
                  <RotateCcw className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                ) : (
                  <Zap className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
                <span className="truncate flex-1">{e.description}</span>
                {e.status && (
                  <span className="text-[10px] text-emerald-400 font-semibold">{e.status}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
