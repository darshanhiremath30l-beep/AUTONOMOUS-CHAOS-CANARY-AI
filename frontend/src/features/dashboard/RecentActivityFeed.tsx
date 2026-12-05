import React from 'react';
import {
  History,
  FolderPlus,
  Edit3,
  Server,
  Bot,
  Clock,
  Sparkles,
} from 'lucide-react';
import { DashboardActivityItem } from '../../types/dashboard';

interface RecentActivityFeedProps {
  activities: DashboardActivityItem[];
  isLoading: boolean;
}

export const RecentActivityFeed: React.FC<RecentActivityFeedProps> = ({
  activities,
  isLoading,
}) => {
  const getEventIcon = (type: string) => {
    switch (type) {
      case 'project_created':
        return <FolderPlus className="w-3.5 h-3.5 text-[#5BC0DE]" />;
      case 'project_updated':
        return <Edit3 className="w-3.5 h-3.5 text-[#F4D6B0]" />;
      case 'environment_created':
      case 'environment_updated':
        return <Server className="w-3.5 h-3.5 text-[#5BC0DE]" />;
      case 'ai_chat':
        return <Bot className="w-3.5 h-3.5 text-[#D97706]" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-[#F4D6B0]" />;
    }
  };

  const formatTimestamp = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="p-5 rounded-2xl fn-surface-card flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-[#3A506B]/60 mb-4">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-[#5BC0DE]" />
          <h2 className="text-sm font-semibold text-slate-100">Recent System Activity</h2>
        </div>
        <span className="text-[11px] font-medium text-[#F4D6B0]/80">
          PostgreSQL Audit Feed
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[360px] pr-1">
        {isLoading ? (
          <div className="animate-pulse space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 bg-[#3A506B]/40 rounded-xl" />
            ))}
          </div>
        ) : activities.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400">
            <Clock className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-xs">No recent events recorded in selected timeframe.</p>
          </div>
        ) : (
          activities.map((act) => (
            <div
              key={act.id}
              className="flex items-start gap-3 p-3 rounded-xl bg-[#0B132B]/60 border border-[#3A506B]/55 hover:border-[#5BC0DE]/45 transition-colors"
            >
              <div className="p-1.5 rounded-lg bg-[#1C2541] border border-[#3A506B]/60 shrink-0 mt-0.5">
                {getEventIcon(act.event_type)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-100 truncate">
                    {act.title}
                  </h4>
                  <span className="text-[10px] text-[#F4D6B0]/70 shrink-0">
                    {formatTimestamp(act.timestamp)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-1">
                  {act.description}
                </p>
                {act.project_name && (
                  <span className="inline-block mt-1.5 text-[9px] font-medium px-2 py-0.5 rounded-full bg-[#3A506B]/50 text-[#5BC0DE] border border-[#3A506B]">
                    {act.project_name}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
