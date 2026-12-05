import React from 'react';
import {
  Sparkles,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Info,
  Lightbulb,
} from 'lucide-react';
import { DashboardAIInsightItem } from '../../types/dashboard';

interface AIInsightsSectionProps {
  insights: DashboardAIInsightItem[];
  isLoading: boolean;
}

export const AIInsightsSection: React.FC<AIInsightsSectionProps> = ({
  insights,
  isLoading,
}) => {
  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-[#D97706]" />;
      case 'recommendation':
        return <Lightbulb className="w-4 h-4 text-[#F4D6B0]" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-[#5BC0DE]" />;
      case 'security':
        return <ShieldAlert className="w-4 h-4 text-[#D97706]" />;
      default:
        return <Info className="w-4 h-4 text-[#5BC0DE]" />;
    }
  };

  const getInsightBadgeStyle = (type: string) => {
    switch (type) {
      case 'warning':
        return 'bg-[#D97706]/20 text-[#F4D6B0] border-[#D97706]/50';
      case 'recommendation':
        return 'bg-[#F4D6B0]/15 text-[#F4D6B0] border-[#F4D6B0]/40';
      case 'success':
        return 'bg-[#5BC0DE]/15 text-[#5BC0DE] border-[#5BC0DE]/45';
      case 'security':
        return 'bg-[#D97706]/20 text-[#D97706] border-[#D97706]/50';
      default:
        return 'bg-[#3A506B]/60 text-[#5BC0DE] border-[#3A506B]';
    }
  };

  return (
    <div className="p-5 rounded-2xl fn-surface-card flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-[#3A506B]/60 mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#D97706]" />
          <h2 className="text-sm font-semibold text-slate-100">Gemini Autonomous Insights</h2>
        </div>
        <span className="text-[11px] font-medium text-[#F4D6B0]/80">
          Evidence-Derived Analysis
        </span>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 max-h-[360px] pr-1">
        {isLoading ? (
          <div className="animate-pulse space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 bg-[#3A506B]/40 rounded-xl" />
            ))}
          </div>
        ) : insights.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-slate-400">
            <Sparkles className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-xs">No insights generated for current scope.</p>
          </div>
        ) : (
          insights.map((insight) => (
            <div
              key={insight.id}
              className="p-3.5 rounded-xl bg-[#0B132B]/65 border border-[#3A506B]/60 hover:border-[#5BC0DE]/50 transition-colors"
            >
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 shrink-0">{getInsightIcon(insight.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-xs font-semibold text-[#F4D6B0]">
                      {insight.title}
                    </h4>
                    <span
                      className={`text-[9px] uppercase font-semibold px-2 py-0.5 rounded-full border ${getInsightBadgeStyle(
                        insight.type
                      )}`}
                    >
                      {insight.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {insight.description}
                  </p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
