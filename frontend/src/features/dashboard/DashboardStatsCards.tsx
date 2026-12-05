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
            className="p-4 rounded-2xl fn-surface-card animate-pulse flex flex-col justify-between h-32"
          >
            <div className="flex items-center justify-between">
              <div className="w-24 h-4 bg-[#3A506B]/60 rounded-full" />
              <div className="w-8 h-8 bg-[#3A506B]/50 rounded-xl" />
            </div>
            <div>
              <div className="w-16 h-7 bg-[#3A506B]/60 rounded mb-2" />
              <div className="w-32 h-3 bg-[#3A506B]/40 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-6 rounded-2xl border border-[#D97706]/40 bg-[#1C2541]/80 text-[#F4D6B0] text-xs">
        <p className="font-semibold">Failed to load overview statistics.</p>
        <p className="mt-1 text-slate-300">{error || 'Unable to connect to dashboard service.'}</p>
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
    },
    onClick?: () => void
  ) => {
    const isAwaiting = item.status === 'awaiting_engine';

    return (
      <div
        key={item.key}
        onClick={onClick}
        className={`p-4 rounded-2xl fn-surface-card transition-all duration-200 flex flex-col justify-between ${
          colorClasses.border
        } ${
          onClick
            ? 'cursor-pointer hover:border-[#5BC0DE]/70 hover:-translate-y-0.5 hover:shadow-[#5BC0DE]/10 group'
            : ''
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-medium text-[#F4D6B0]/80 group-hover:text-[#F4D6B0] transition-colors">
            {item.title}
          </span>
          <div className={`p-2 rounded-xl border border-[#3A506B]/50 ${colorClasses.iconBg}`}>
            {icon}
          </div>
        </div>

        <div>
          <div className="flex items-baseline gap-2 mb-1.5">
            <span className={`text-2xl font-bold tracking-tight ${colorClasses.valueColor}`}>
              {item.formatted_value}
            </span>
            {isAwaiting && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#D97706]/15 text-[#F4D6B0] border border-[#D97706]/40 flex items-center gap-1">
                <Clock className="w-2.5 h-2.5 text-[#D97706]" />
                Phase 3
              </span>
            )}
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[11px] text-slate-400 line-clamp-1" title={item.description}>
              {item.description}
            </p>
            {onClick && (
              <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#5BC0DE] transition-colors shrink-0 ml-1" />
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {renderCard(
        stats.total_projects,
        <FolderKanban className="w-4 h-4 text-[#5BC0DE]" />,
        {
          border: 'hover:border-[#5BC0DE]/60',
          iconBg: 'bg-[#0B132B]/80 text-[#5BC0DE]',
          valueColor: 'text-slate-100',
        },
        () => setActiveNav('projects')
      )}

      {renderCard(
        stats.total_environments,
        <Server className="w-4 h-4 text-[#F4D6B0]" />,
        {
          border: 'hover:border-[#F4D6B0]/50',
          iconBg: 'bg-[#0B132B]/80 text-[#F4D6B0]',
          valueColor: 'text-slate-100',
        },
        () => setActiveNav('projects')
      )}

      {renderCard(
        stats.ai_conversations,
        <Bot className="w-4 h-4 text-[#D97706]" />,
        {
          border: 'hover:border-[#D97706]/60',
          iconBg: 'bg-[#0B132B]/80 text-[#D97706]',
          valueColor: 'text-slate-100',
        },
        () => setActiveNav('ide')
      )}

      {renderCard(
        stats.total_executions,
        <PlayCircle className="w-4 h-4 text-[#5BC0DE]" />,
        {
          border: '',
          iconBg: 'bg-[#0B132B]/60 text-[#5BC0DE]/80',
          valueColor: 'text-[#F4D6B0]/70',
        }
      )}

      {renderCard(
        stats.passed_tests,
        <CheckCircle2 className="w-4 h-4 text-[#5BC0DE]" />,
        {
          border: '',
          iconBg: 'bg-[#0B132B]/60 text-[#5BC0DE]/80',
          valueColor: 'text-[#F4D6B0]/70',
        }
      )}

      {renderCard(
        stats.failed_tests,
        <XCircle className="w-4 h-4 text-[#D97706]" />,
        {
          border: '',
          iconBg: 'bg-[#0B132B]/60 text-[#D97706]/90',
          valueColor: 'text-[#F4D6B0]/70',
        }
      )}

      {renderCard(
        stats.detected_bugs,
        <Bug className="w-4 h-4 text-[#D97706]" />,
        {
          border: '',
          iconBg: 'bg-[#0B132B]/60 text-[#D97706]/90',
          valueColor: 'text-[#F4D6B0]/70',
        }
      )}

      {renderCard(
        stats.test_coverage,
        <ShieldCheck className="w-4 h-4 text-[#F4D6B0]" />,
        {
          border: '',
          iconBg: 'bg-[#0B132B]/60 text-[#F4D6B0]/85',
          valueColor: 'text-[#F4D6B0]/70',
        }
      )}
    </div>
  );
};
