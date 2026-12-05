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
    <div className="p-5 rounded-2xl fn-surface-card flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-[#3A506B]/60 mb-4">
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-[#F4D6B0]" />
          <h2 className="text-sm font-semibold text-slate-100">Target Environments</h2>
        </div>
        <span className="text-[11px] font-medium text-[#5BC0DE]">
          {environments.length} Configured
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[320px] pr-1">
        {isLoading ? (
          <div className="animate-pulse space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 bg-[#3A506B]/40 rounded-xl" />
            ))}
          </div>
        ) : environments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400">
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
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#0B132B]/90 border-[#5BC0DE]/70 ring-1 ring-[#5BC0DE]/30'
                    : 'bg-[#0B132B]/55 border-[#3A506B]/60 hover:border-[#5BC0DE]/45 hover:bg-[#1C2541]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#F4D6B0]">{env.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-[#3A506B]/60 text-[#5BC0DE] capitalize">
                      {env.environment_type}
                    </span>
                  </div>

                  {env.is_active ? (
                    <span className="flex items-center gap-1 text-[10px] font-medium text-[#5BC0DE] bg-[#5BC0DE]/15 px-2 py-0.5 rounded-full border border-[#5BC0DE]/40">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      Active
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] text-slate-400">
                      <Circle className="w-2 h-2" />
                      Inactive
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-300 truncate mb-2">
                  <Globe className="w-3 h-3 text-[#5BC0DE] shrink-0" />
                  <span className="truncate">{env.target_url}</span>
                </div>

                <div className="flex items-center gap-1 text-[10px] text-slate-400 pt-1.5 border-t border-[#3A506B]/45">
                  <Shield className="w-3 h-3 text-[#D97706] shrink-0" />
                  <span className="truncate">
                    SSRF Whitelist:{' '}
                    {env.allowed_domains && env.allowed_domains.length > 0
                      ? env.allowed_domains.join(', ')
                      : 'Defaults to target origin'}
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
