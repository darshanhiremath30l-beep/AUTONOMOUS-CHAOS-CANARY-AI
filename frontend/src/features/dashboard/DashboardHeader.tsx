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
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#3A506B]/60">
      <div>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-2xl bg-[#1C2541] border border-[#5BC0DE]/40 text-[#5BC0DE] shadow-md shadow-[#5BC0DE]/10">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-100 flex items-center gap-2.5">
              <span>FaultNova Intelligence Dashboard</span>
              <span className="text-[10px] uppercase font-semibold px-2.5 py-0.5 rounded-full bg-[#D97706]/20 text-[#F4D6B0] border border-[#D97706]/50">
                PostgreSQL Live
              </span>
            </h1>
            <p className="text-xs text-[#F4D6B0]/75 mt-0.5">
              Autonomous verification telemetry, live project health, and environment intelligence.
            </p>
          </div>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5 bg-[#1C2541]/90 border border-[#3A506B]/70 rounded-full px-3 py-1.5 text-xs text-slate-200 shadow-sm">
          <FolderKanban className="w-3.5 h-3.5 text-[#5BC0DE]" />
          <select
            value={selectedProjectId || ''}
            onChange={(e) => onSelectProject(e.target.value ? e.target.value : undefined)}
            className="bg-transparent text-slate-100 outline-none text-xs cursor-pointer font-medium"
            title="Filter by Project"
          >
            <option value="" className="bg-[#1C2541] text-slate-200">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id} className="bg-[#1C2541] text-slate-100">
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 bg-[#1C2541]/90 border border-[#3A506B]/70 rounded-full px-3 py-1.5 text-xs text-slate-200 shadow-sm">
          <Server className="w-3.5 h-3.5 text-[#F4D6B0]" />
          <select
            value={selectedEnvironmentId || ''}
            onChange={(e) => onSelectEnvironment(e.target.value ? e.target.value : undefined)}
            className="bg-transparent text-slate-100 outline-none text-xs cursor-pointer font-medium"
            title="Filter by Environment"
          >
            <option value="" className="bg-[#1C2541] text-slate-200">All Environments</option>
            {environments.map((e) => (
              <option key={e.id} value={e.id} className="bg-[#1C2541] text-slate-100">
                {e.name} ({e.environment_type})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 bg-[#1C2541]/90 border border-[#3A506B]/70 rounded-full px-3 py-1.5 text-xs text-slate-200 shadow-sm">
          <Calendar className="w-3.5 h-3.5 text-[#D97706]" />
          <select
            value={dateRange}
            onChange={(e) => onSelectDateRange(e.target.value as DashboardDateRange)}
            className="bg-transparent text-slate-100 outline-none text-xs cursor-pointer font-medium"
            title="Filter by Date Range"
          >
            <option value="today" className="bg-[#1C2541] text-slate-100">Today</option>
            <option value="7d" className="bg-[#1C2541] text-slate-100">Last 7 Days</option>
            <option value="30d" className="bg-[#1C2541] text-slate-100">Last 30 Days</option>
            <option value="all" className="bg-[#1C2541] text-slate-100">All Time</option>
          </select>
        </div>

        <button
          onClick={onRefresh}
          disabled={isLoading}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#5BC0DE]/20 to-[#3A506B]/60 hover:from-[#5BC0DE]/30 hover:to-[#3A506B] text-[#5BC0DE] hover:text-[#F4D6B0] border border-[#5BC0DE]/50 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 shadow-sm"
          title="Refresh Dashboard Data"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>
    </div>
  );
};
