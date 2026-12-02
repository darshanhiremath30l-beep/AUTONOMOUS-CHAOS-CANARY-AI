import React from 'react';
import { RefreshCw, FolderKanban, Server, Calendar, Activity } from 'lucide-react';
import { DashboardProjectItem, DashboardEnvironmentItem, DashboardDateRange } from '../../types/dashboard';

interface DashboardHeaderProps {
  projects: DashboardProjectItem[];
  environments: DashboardEnvironmentItem[];
  selectedProjectId?: string;
  selectedEnvironmentId?: string;
  dateRange: DashboardDateRange;
  onSelectProject: (projectId: string | undefined) => void;
  onSelectEnvironment: (environmentId: string | undefined) => void;
  onSelectDateRange: (range: DashboardDateRange) => void;
  onRefresh: () => void;
  isLoading: boolean;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  projects,
  environments,
  selectedProjectId,
  selectedEnvironmentId,
  dateRange,
  onSelectProject,
  onSelectEnvironment,
  onSelectDateRange,
  onRefresh,
  isLoading,
}) => {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
      {/* Title & Description */}
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              FaultNova Intelligence Dashboard
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                Phase 2
              </span>
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Autonomous verification telemetry, live project health, and environment intelligence.
            </p>
          </div>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Project Selector */}
        <div className="flex items-center gap-1.5 bg-[#0f172a] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
          <FolderKanban className="w-3.5 h-3.5 text-emerald-400" />
          <select
            value={selectedProjectId || ''}
            onChange={(e) => onSelectProject(e.target.value ? e.target.value : undefined)}
            className="bg-transparent text-slate-200 outline-none text-xs cursor-pointer font-medium"
            title="Filter by Project"
          >
            <option value="" className="bg-[#0f172a] text-slate-300">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#0f172a] text-slate-200">
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {/* Environment Selector */}
        <div className="flex items-center gap-1.5 bg-[#0f172a] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
          <Server className="w-3.5 h-3.5 text-cyan-400" />
          <select
            value={selectedEnvironmentId || ''}
            onChange={(e) => onSelectEnvironment(e.target.value ? e.target.value : undefined)}
            className="bg-transparent text-slate-200 outline-none text-xs cursor-pointer font-medium"
            title="Filter by Environment"
          >
            <option value="" className="bg-[#0f172a] text-slate-300">All Environments</option>
            {environments.map((e) => (
              <option key={e.id} value={e.id} className="bg-[#0f172a] text-slate-200">
                {e.name} ({e.environment_type})
              </option>
            ))}
          </select>
        </div>

        {/* Date Range Filter */}
        <div className="flex items-center gap-1.5 bg-[#0f172a] border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-300">
          <Calendar className="w-3.5 h-3.5 text-purple-400" />
          <select
            value={dateRange}
            onChange={(e) => onSelectDateRange(e.target.value as DashboardDateRange)}
            className="bg-transparent text-slate-200 outline-none text-xs cursor-pointer font-medium"
            title="Filter by Date Range"
          >
            <option value="today" className="bg-[#0f172a] text-slate-200">Today</option>
            <option value="7d" className="bg-[#0f172a] text-slate-200">Last 7 Days</option>
            <option value="30d" className="bg-[#0f172a] text-slate-200">Last 30 Days</option>
            <option value="all" className="bg-[#0f172a] text-slate-200">All Time</option>
          </select>
        </div>

        {/* Refresh Button */}
        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-400 border border-emerald-500/40 text-xs font-medium transition-all cursor-pointer disabled:opacity-50"
          title="Refresh Dashboard Data"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>
    </div>
  );
};
