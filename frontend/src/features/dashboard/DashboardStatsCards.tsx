import React from 'react';
import {
  FolderKanban,
  PlayCircle,
  CheckCircle2,
  XCircle,
  Bug,
  ShieldCheck,
  Server,
  Bot,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { DashboardStatsResponse, StatCardItem } from '../../types/dashboard';
import { useWorkspace } from '../../context/WorkspaceContext';

interface DashboardStatsCardsProps {
  stats?: DashboardStatsResponse;
  isLoading: boolean;
  error?: string | null;
}

export const DashboardStatsCards: React.FC<DashboardStatsCardsProps> = ({
  stats,
  isLoading,
  error,
}) => {
  const { setActiveNav } = useWorkspace();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="p-4 rounded-xl border border-slate-800 bg-[#0f172a]/60 animate-pulse flex flex-col justify-between h-32"
          >
            <div className="flex items-center justify-between">
              <div className="w-24 h-4 bg-slate-700/50 rounded" />
              <div className="w-8 h-8 bg-slate-700/40 rounded-lg" />
            </div>
            <div>
              <div className="w-16 h-7 bg-slate-700/60 rounded mb-2" />
              <div className="w-32 h-3 bg-slate-700/40 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 rounded-xl border border-rose-500/30 bg-rose-950/20 text-rose-300 text-xs">
        <p className="font-semibold text-rose-200">Failed to load overview statistics.</p>
        <p className="mt-1 text-slate-400">{error || 'Unable to connect to dashboard service.'}</p>
      </div>
    );
  }

  const renderCard = (
    item: StatCardItem,
    icon: React.ReactNode,
    colorClasses: {
      border: string;
      iconBg: string;
      valueColor: string;
      badge?: string;
    },
    onClick?: () => void
  ) => {
    const isAwaiting = item.status === 'awaiting_engine';

    return (
      <div
        key={item.key}
        onClick={onClick}
        className={`p-4 rounded-xl border bg-[#0e1420]/80 transition-all duration-200 flex flex-col justify-between ${
          colorClasses.border
        } ${
          onClick
            ? 'cursor-pointer hover:border-emerald-500/50 hover:bg-[#111a2e]/90 hover:shadow-lg hover:shadow-emerald-950/20 group'
            : ''
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-slate-400 group-hover:text-slate-200 transition-colors">
            {item.title}
          </span>
          <div className={`p-2 rounded-lg ${colorClasses.iconBg}`}>
            {icon}
          </div>
        </div>

        <div>
          <div className="flex items-baseline gap-2 mb-1.5">
            <span className={`text-2xl font-bold tracking-tight ${colorClasses.valueColor}`}>
              {item.formatted_value}
            </span>
            {isAwaiting && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                <Clock className="w-2.5 h-2.5" />
                Phase 3
              </span>
            )}
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[11px] text-slate-400 line-clamp-1" title={item.description}>
              {item.description}
            </p>
            {onClick && (
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 transition-colors shrink-0 ml-1" />
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Total Projects */}
      {renderCard(
        stats.total_projects,
        <FolderKanban className="w-4 h-4 text-emerald-400" />,
        {
          border: 'border-emerald-900/40 hover:border-emerald-500/50',
          iconBg: 'bg-emerald-500/10 text-emerald-400',
          valueColor: 'text-slate-100',
        },
        () => setActiveNav('projects')
      )}

      {/* 2. Total Environments */}
      {renderCard(
        stats.total_environments,
        <Server className="w-4 h-4 text-cyan-400" />,
        {
          border: 'border-cyan-900/40 hover:border-cyan-500/50',
          iconBg: 'bg-cyan-500/10 text-cyan-400',
          valueColor: 'text-slate-100',
        },
        () => setActiveNav('projects')
      )}

      {/* 3. AI Conversations / Assistant Sessions */}
      {renderCard(
        stats.ai_conversations,
        <Bot className="w-4 h-4 text-purple-400" />,
        {
          border: 'border-purple-900/40 hover:border-purple-500/50',
          iconBg: 'bg-purple-500/10 text-purple-400',
          valueColor: 'text-slate-100',
        },
        () => setActiveNav('ide')
      )}

      {/* 4. Total Executions (Phase 3) */}
      {renderCard(
        stats.total_executions,
        <PlayCircle className="w-4 h-4 text-blue-400" />,
        {
          border: 'border-slate-800',
          iconBg: 'bg-blue-500/10 text-blue-400',
          valueColor: 'text-slate-400',
        }
      )}

      {/* 5. Passed Tests (Phase 3) */}
      {renderCard(
        stats.passed_tests,
        <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
        {
          border: 'border-slate-800',
          iconBg: 'bg-emerald-500/10 text-emerald-400',
          valueColor: 'text-slate-400',
        }
      )}

      {/* 6. Failed Tests (Phase 3) */}
      {renderCard(
        stats.failed_tests,
        <XCircle className="w-4 h-4 text-rose-400" />,
        {
          border: 'border-slate-800',
          iconBg: 'bg-rose-500/10 text-rose-400',
          valueColor: 'text-slate-400',
        }
      )}

      {/* 7. Detected Bugs (Phase 3) */}
      {renderCard(
        stats.detected_bugs,
        <Bug className="w-4 h-4 text-amber-400" />,
        {
          border: 'border-slate-800',
          iconBg: 'bg-amber-500/10 text-amber-400',
          valueColor: 'text-slate-400',
        }
      )}

      {/* 8. Test Coverage (Phase 3) */}
      {renderCard(
        stats.test_coverage,
        <ShieldCheck className="w-4 h-4 text-teal-400" />,
        {
          border: 'border-slate-800',
          iconBg: 'bg-teal-500/10 text-teal-400',
          valueColor: 'text-slate-400',
        }
      )}
    </div>
  );
};
