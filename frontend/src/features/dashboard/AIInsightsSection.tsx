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
        return <AlertTriangle className="w-4 h-4 text-amber-400" />;
      case 'recommendation':
        return <Lightbulb className="w-4 h-4 text-cyan-400" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'security':
        return <ShieldAlert className="w-4 h-4 text-rose-400" />;
      default:
        return <Info className="w-4 h-4 text-blue-400" />;
    }
  };

  const getInsightBadgeStyle = (type: string) => {
    switch (type) {
      case 'warning':
        return 'bg-amber-500/10 text-amber-300 border-amber-500/30';
      case 'recommendation':
        return 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30';
      case 'success':
        return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30';
      case 'security':
        return 'bg-rose-500/10 text-rose-300 border-rose-500/30';
      default:
        return 'bg-blue-500/10 text-blue-300 border-blue-500/30';
    }
  };

  return (
    <div className="p-5 rounded-xl border border-slate-800 bg-[#0c111c] flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <h2 className="text-sm font-semibold text-slate-200">Gemini Autonomous Insights</h2>
        </div>
        <span className="text-[11px] font-medium text-slate-400">
          Evidence-Derived Analysis
        </span>
      </div>

      {/* Insights List */}
      <div className="flex-1 overflow-y-auto space-y-3 max-h-[360px] pr-1">
        {isLoading ? (
          <div className="animate-pulse space-y-2.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 bg-slate-800/50 rounded-lg" />
            ))}
          </div>
        ) : insights.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-slate-500">
            <Sparkles className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-xs">No insights generated for current scope.</p>
          </div>
        ) : (
          insights.map((insight) => (
            <div
              key={insight.id}
              className="p-3.5 rounded-lg bg-[#0f172a]/60 border border-slate-800/80 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 shrink-0">{getInsightIcon(insight.type)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-xs font-semibold text-slate-200">
                      {insight.title}
                    </h4>
                    <span
                      className={`text-[9px] uppercase font-semibold px-1.5 py-0.2 rounded border ${getInsightBadgeStyle(
                        insight.type
                      )}`}
                    >
                      {insight.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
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
