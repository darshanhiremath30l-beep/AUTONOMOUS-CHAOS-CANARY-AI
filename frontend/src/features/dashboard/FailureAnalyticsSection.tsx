import React from 'react';
import { AlertTriangle, ShieldAlert, CheckCircle } from 'lucide-react';
import { DashboardFailureAnalytics } from '../../types/dashboard';

interface FailureAnalyticsSectionProps {
  analytics?: DashboardFailureAnalytics;
  isLoading: boolean;
}

export const FailureAnalyticsSection: React.FC<FailureAnalyticsSectionProps> = ({
  analytics,
  isLoading,
}) => {
  const hasFailures = analytics?.is_available && (analytics.total_failures || 0) > 0;

  return (
    <div className="p-5 rounded-xl border border-slate-800 bg-[#0c111c] flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          <h2 className="text-sm font-semibold text-slate-200">Failure & Defect Analytics</h2>
        </div>
        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-800 text-slate-300">
          {hasFailures ? `${analytics?.total_failures} Total Issues` : 'Phase 3 Telemetry'}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col justify-center">
        {isLoading ? (
          <div className="animate-pulse space-y-3">
            <div className="h-10 bg-slate-800/60 rounded-lg" />
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 bg-slate-800/40 rounded-lg" />
              ))}
            </div>
          </div>
        ) : hasFailures ? (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
              <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-900/50">
                <span className="text-[10px] text-rose-300 uppercase tracking-wide font-medium">Critical</span>
                <p className="text-xl font-bold text-rose-400 mt-1">{analytics?.critical || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-orange-950/30 border border-orange-900/50">
                <span className="text-[10px] text-orange-300 uppercase tracking-wide font-medium">High</span>
                <p className="text-xl font-bold text-orange-400 mt-1">{analytics?.high || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-900/50">
                <span className="text-[10px] text-amber-300 uppercase tracking-wide font-medium">Medium</span>
                <p className="text-xl font-bold text-amber-400 mt-1">{analytics?.medium || 0}</p>
              </div>
              <div className="p-3 rounded-lg bg-blue-950/30 border border-blue-900/50">
                <span className="text-[10px] text-blue-300 uppercase tracking-wide font-medium">Low</span>
                <p className="text-xl font-bold text-blue-400 mt-1">{analytics?.low || 0}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-6 text-center">
            <div className="p-3 rounded-full bg-slate-800/60 border border-slate-700/50 mb-3 text-slate-400">
              <ShieldAlert className="w-6 h-6 text-slate-400" />
            </div>
            <h3 className="text-xs font-semibold text-slate-200 mb-1">
              No Failure Anomalies Recorded
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed max-w-sm mb-3">
              {analytics?.status_message ||
                'Failure triage, severity classification, and defect trends will record automatically when tests fail during Phase 3 verification.'}
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 bg-emerald-950/30 px-2.5 py-1 rounded border border-emerald-800/30">
              <CheckCircle className="w-3 h-3" />
              <span>Workspace & Environments Baseline Intact</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
