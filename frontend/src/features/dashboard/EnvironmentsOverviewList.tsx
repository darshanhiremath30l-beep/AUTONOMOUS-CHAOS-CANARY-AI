import React from 'react';
import { Server, Globe, Shield, CheckCircle2, Circle } from 'lucide-react';
import { DashboardEnvironmentItem } from '../../types/dashboard';

interface EnvironmentsOverviewListProps {
  environments: DashboardEnvironmentItem[];
  selectedEnvironmentId?: string;
  onSelectEnvironment: (id: string | undefined) => void;
  isLoading: boolean;
}

export const EnvironmentsOverviewList: React.FC<EnvironmentsOverviewListProps> = ({
  environments,
  selectedEnvironmentId,
  onSelectEnvironment,
  isLoading,
}) => {
  return (
    <div className="p-5 rounded-xl border border-slate-800 bg-[#0c111c] flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-cyan-400" />
          <h2 className="text-sm font-semibold text-slate-200">Target Environments</h2>
        </div>
        <span className="text-[11px] font-medium text-slate-400">
          {environments.length} Configured
        </span>
      </div>

      {/* Environments List */}
      <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[320px] pr-1">
        {isLoading ? (
          <div className="animate-pulse space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 bg-slate-800/50 rounded-lg" />
            ))}
          </div>
        ) : environments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-slate-500">
            <Server className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-xs">No environments in current scope.</p>
          </div>
        ) : (
          environments.map((env) => {
            const isSelected = selectedEnvironmentId === env.id;
            return (
              <div
                key={env.id}
                onClick={() => onSelectEnvironment(isSelected ? undefined : env.id)}
                className={`p-3 rounded-lg border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-950/20 border-cyan-500/50 ring-1 ring-cyan-500/30'
                    : 'bg-[#0f172a]/60 border-slate-800/80 hover:border-slate-700 hover:bg-[#111a2e]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-200">{env.name}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded font-medium bg-slate-800 text-cyan-300 capitalize">
                      {env.environment_type}
                    </span>
                  </div>

                  {env.is_active ? (
                    <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/30">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      Active
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] text-slate-500">
                      <Circle className="w-2 h-2" />
                      Inactive
                    </span>
                  )}
                </div>

                {/* Target URL */}
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate mb-2">
                  <Globe className="w-3 h-3 text-slate-500 shrink-0" />
                  <span className="truncate">{env.target_url}</span>
                </div>

                {/* SSRF Allowed Domains Whitelist */}
                <div className="flex items-center gap-1 text-[10px] text-slate-400 pt-1.5 border-t border-slate-800/50">
                  <Shield className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span>
                    SSRF Whitelist:{' '}
                    {env.allowed_domains && env.allowed_domains.length > 0
                      ? env.allowed_domains.join(', ')
                      : 'None specified (defaults to target origin)'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
