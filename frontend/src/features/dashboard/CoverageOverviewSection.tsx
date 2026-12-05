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
    <div className="p-5 rounded-2xl fn-surface-card flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-[#3A506B]/60 mb-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#5BC0DE]" />
          <h2 className="text-sm font-semibold text-slate-100">Verification & Coverage Matrix</h2>
        </div>
        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#0B132B]/70 border border-[#3A506B]/60 text-[#5BC0DE]">
          Phase 3 Readiness
        </span>
      </div>

      {isLoading ? (
        <div className="animate-pulse space-y-3">
          <div className="h-16 bg-[#3A506B]/40 rounded-xl" />
          <div className="h-16 bg-[#3A506B]/40 rounded-xl" />
          <div className="h-16 bg-[#3A506B]/40 rounded-xl" />
        </div>
      ) : isAvailable ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-[#0B132B]/70 border border-[#3A506B]/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#F4D6B0] flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-[#5BC0DE]" />
                Workflow Coverage
              </span>
              <span className="text-xs font-bold text-slate-100">
                {coverage?.workflow_coverage_pct}%
              </span>
            </div>
            <div className="w-full bg-[#1C2541] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-[#5BC0DE] h-full rounded-full"
                style={{ width: `${coverage?.workflow_coverage_pct || 0}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#0B132B]/70 border border-[#3A506B]/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#F4D6B0] flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5 text-[#D97706]" />
                Network Coverage
              </span>
              <span className="text-xs font-bold text-slate-100">
                {coverage?.network_coverage_pct}%
              </span>
            </div>
            <div className="w-full bg-[#1C2541] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-[#D97706] h-full rounded-full"
                style={{ width: `${coverage?.network_coverage_pct || 0}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[#0B132B]/70 border border-[#3A506B]/70">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#F4D6B0] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#F4D6B0]" />
                Sync Scenarios
              </span>
              <span className="text-xs font-bold text-slate-100">
                {coverage?.synchronization_coverage_pct}%
              </span>
            </div>
            <div className="w-full bg-[#1C2541] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-[#F4D6B0] h-full rounded-full"
                style={{ width: `${coverage?.synchronization_coverage_pct || 0}%` }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-6 text-center">
          <div className="p-3 rounded-2xl bg-[#0B132B]/80 border border-[#3A506B]/70 mb-3">
            <Clock className="w-6 h-6 text-[#5BC0DE]" />
          </div>
          <h3 className="text-xs font-semibold text-[#F4D6B0] mb-1">
            Coverage Tracking Scheduled for Phase 3
          </h3>
          <p className="text-[11px] text-slate-300 leading-relaxed max-w-md mb-4">
            {coverage?.status_message ||
              'Autonomous path exploration, state machine traversal, and fault tolerance verification metrics will calculate dynamically during Phase 3 verification runs.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full text-left">
            <div className="p-3 rounded-xl bg-[#0B132B]/65 border border-[#3A506B]/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F4D6B0] mb-1">
                <GitBranch className="w-3 h-3 text-[#5BC0DE]" />
                <span>Workflow Paths</span>
              </div>
              <p className="text-[10px] text-slate-400">Autonomous multi-step user journey verification</p>
            </div>
            <div className="p-3 rounded-xl bg-[#0B132B]/65 border border-[#3A506B]/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F4D6B0] mb-1">
                <Network className="w-3 h-3 text-[#D97706]" />
                <span>Network Conditions</span>
              </div>
              <p className="text-[10px] text-slate-400">Chaos jitter, offline transitions, and throttling</p>
            </div>
            <div className="p-3 rounded-xl bg-[#0B132B]/65 border border-[#3A506B]/60">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F4D6B0] mb-1">
                <Layers className="w-3 h-3 text-[#5BC0DE]" />
                <span>Sync Resilience</span>
              </div>
              <p className="text-[10px] text-slate-400">Race conditions and concurrent state mutations</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
