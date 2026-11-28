import React from 'react';
import { Network, WifiOff, Clock, AlertTriangle, ShieldCheck, Settings } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

export const NetworkSimulatorView: React.FC = () => {
  const { activeProject, setIsSettingsOpen } = useWorkspace();

  const faultProfiles = [
    {
      title: 'High Latency Emulation',
      description: 'Inject artificial round-trip network delays (1000ms – 10000ms) on targeted API routes.',
      icon: Clock,
      status: 'Ready in Live Canvas',
    },
    {
      title: 'Total Disconnection (Offline)',
      description: 'Simulates dropped TCP sockets and sudden loss of client-side internet access.',
      icon: WifiOff,
      status: 'Ready in Live Canvas',
    },
    {
      title: 'HTTP 5xx Server Outages',
      description: 'Intercepts matching target endpoints and returns simulated gateway timeouts.',
      icon: AlertTriangle,
      status: 'Scheduled Phase 7',
    },
    {
      title: 'Intermittent Jitter & Recovery',
      description: 'Cycles connection state repeatedly to test offline queuing and automatic re-sync.',
      icon: ShieldCheck,
      status: 'Scheduled Phase 7',
    },
  ];

  return (
    <div className="flex-1 h-full flex flex-col bg-[#0b0f17] p-6 overflow-y-auto select-none">
      {/* Header */}
      <div className="pb-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-950/60 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Network className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-100 tracking-tight">
              Network Failure Simulator
            </h2>
            <p className="text-xs text-slate-400">
              Controlled chaos engineering & fault profile scheduler (Phase 7 Engine)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-slate-400" />
            <span>Target Settings</span>
          </button>
        </div>
      </div>

      {/* Target Notice */}
      <div className="my-5 p-4 rounded-xl border border-slate-800 bg-[#0e1420] flex items-center justify-between text-xs">
        <div>
          <span className="text-slate-400">Authorized Testing Target: </span>
          <span className="font-mono text-emerald-400 font-semibold">
            {activeProject?.target_url || 'http://localhost:3000'}
          </span>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Fault injection operates exclusively within isolated Playwright Chromium sessions.
          </div>
        </div>
        <div className="px-2.5 py-1 rounded-full bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono">
          SSRF Guard Active
        </div>
      </div>

      {/* Fault Profile Matrix */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Supported Fault Profiles
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {faultProfiles.map((p, idx) => {
            const Icon = p.icon;
            return (
              <div
                key={idx}
                className="p-4 rounded-xl border border-slate-800/80 bg-[#0d121c] flex flex-col justify-between hover:border-slate-700 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-slate-200 font-medium text-xs mb-1.5">
                    <Icon className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{p.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    {p.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] font-mono">
                  <span className="text-slate-500">Status</span>
                  <span className="text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/20">
                    {p.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Note */}
      <div className="mt-6 p-4 rounded-xl border border-slate-800/60 bg-[#090d16] text-xs text-slate-400">
        <span className="font-semibold text-slate-300">Phase 7 Notice: </span>
        Full configurable duration scheduling and multi-fault profiles will execute in worker Playwright jobs. Quick testing triggers are active in the Live Canvas on the right.
      </div>
    </div>
  );
};
