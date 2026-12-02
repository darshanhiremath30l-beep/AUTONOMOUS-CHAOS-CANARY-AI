import React from 'react';
import { ShieldCheck, Network, Layers, GitBranch, Clock } from 'lucide-react';
import { DashboardCoverageOverview } from '../../types/dashboard';

interface CoverageOverviewSectionProps {
  coverage?: DashboardCoverageOverview;
  isLoading: boolean;
}

export const CoverageOverviewSection: React.FC<CoverageOverviewSectionProps> = ({
  coverage,
  isLoading,
}) => {
  const isAvailable = coverage?.is_available && coverage.workflow_coverage_pct !== null;

  return (
    <div className="p-5 rounded-xl border border-slate-800 bg-[#0c111c] flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-teal-400" />
          <h2 className="text-sm font-semibold text-slate-200">Verification & Coverage Matrix</h2>
        </div>
        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-800 text-teal-300">
          Phase 3 Readiness
        </span>
      </div>

      {/* Coverage Cards */}
      {isLoading ? (
        <div className="animate-pulse space-y-3">
          <div className="h-16 bg-slate-800/50 rounded-lg" />
          <div className="h-16 bg-slate-800/50 rounded-lg" />
          <div className="h-16 bg-slate-800/50 rounded-lg" />
        </div>
      ) : isAvailable ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-lg bg-[#0f172a]/70 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
                Workflow Coverage
              </span>
              <span className="text-xs font-bold text-slate-200">
                {coverage?.workflow_coverage_pct}%
              </span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-400 h-full rounded-full"
                style={{ width: `${coverage?.workflow_coverage_pct || 0}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#0f172a]/70 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5 text-cyan-400" />
                Network Coverage
              </span>
              <span className="text-xs font-bold text-slate-200">
                {coverage?.network_coverage_pct}%
              </span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-cyan-400 h-full rounded-full"
                style={{ width: `${coverage?.network_coverage_pct || 0}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#0f172a]/70 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-purple-400" />
                Sync Scenarios
              </span>
              <span className="text-xs font-bold text-slate-200">
                {coverage?.synchronization_coverage_pct}%
              </span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-purple-400 h-full rounded-full"
                style={{ width: `${coverage?.synchronization_coverage_pct || 0}%` }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-6 text-center">
          <div className="p-3 rounded-full bg-slate-800/60 border border-slate-700/50 mb-3 text-slate-400">
            <Clock className="w-6 h-6 text-teal-400/80" />
          </div>
          <h3 className="text-xs font-semibold text-slate-200 mb-1">
            Coverage Tracking Scheduled for Phase 3
          </h3>
          <p className="text-[11px] text-slate-400 leading-relaxed max-w-md mb-3">
            {coverage?.status_message ||
              'Autonomous path exploration, state machine traversal, and fault tolerance verification metrics will calculate dynamically during Phase 3 verification runs.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full mt-2 text-left">
            <div className="p-2.5 rounded-lg bg-[#0f172a]/60 border border-slate-800/80">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300 mb-1">
                <GitBranch className="w-3 h-3 text-emerald-400" />
                <span>Workflow Paths</span>
              </div>
              <p className="text-[10px] text-slate-500">Autonomous multi-step user journey verification</p>
            </div>
            <div className="p-2.5 rounded-lg bg-[#0f172a]/60 border border-slate-800/80">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300 mb-1">
                <Network className="w-3 h-3 text-cyan-400" />
                <span>Network Conditions</span>
              </div>
              <p className="text-[10px] text-slate-500">Chaos jitter, offline transitions, and throttling</p>
            </div>
            <div className="p-2.5 rounded-lg bg-[#0f172a]/60 border border-slate-800/80">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300 mb-1">
                <Layers className="w-3 h-3 text-purple-400" />
                <span>Sync Resilience</span>
              </div>
              <p className="text-[10px] text-slate-500">Race conditions and concurrent state mutations</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
