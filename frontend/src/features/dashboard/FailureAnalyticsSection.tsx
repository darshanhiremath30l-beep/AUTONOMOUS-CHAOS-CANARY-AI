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
    <div className="p-5 rounded-2xl fn-surface-card flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-[#3A506B]/60 mb-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-[#D97706]" />
          <h2 className="text-sm font-semibold text-slate-100">Failure & Defect Analytics</h2>
        </div>
        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#0B132B]/70 border border-[#3A506B]/60 text-[#F4D6B0]">
          {hasFailures ? `${analytics?.total_failures} Total Issues` : 'Phase 3 Telemetry'}
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-center">
        {isLoading ? (
          <div className="animate-pulse space-y-3">
            <div className="h-10 bg-[#3A506B]/40 rounded-xl" />
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 bg-[#3A506B]/30 rounded-xl" />
              ))}
            </div>
          </div>
        ) : hasFailures ? (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
              <div className="p-3 rounded-xl bg-[#D97706]/20 border border-[#D97706]/50">
                <span className="text-[10px] text-[#F4D6B0] uppercase tracking-wide font-medium">Critical</span>
                <p className="text-xl font-bold text-[#D97706] mt-1">{analytics?.critical || 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#D97706]/10 border border-[#D97706]/30">
                <span className="text-[10px] text-[#F4D6B0] uppercase tracking-wide font-medium">High</span>
                <p className="text-xl font-bold text-[#F4D6B0] mt-1">{analytics?.high || 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#3A506B]/40 border border-[#3A506B]">
                <span className="text-[10px] text-[#5BC0DE] uppercase tracking-wide font-medium">Medium</span>
                <p className="text-xl font-bold text-[#5BC0DE] mt-1">{analytics?.medium || 0}</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0B132B]/70 border border-[#3A506B]/60">
                <span className="text-[10px] text-slate-300 uppercase tracking-wide font-medium">Low</span>
                <p className="text-xl font-bold text-slate-200 mt-1">{analytics?.low || 0}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-6 text-center">
            <div className="p-3 rounded-2xl bg-[#0B132B]/80 border border-[#3A506B]/70 mb-3">
              <ShieldAlert className="w-6 h-6 text-[#F4D6B0]" />
            </div>
            <h3 className="text-xs font-semibold text-[#F4D6B0] mb-1">
              No Failure Anomalies Recorded
            </h3>
            <p className="text-[11px] text-slate-300 leading-relaxed max-w-sm mb-3">
              {analytics?.status_message ||
                'Failure triage, severity classification, and defect trends will record automatically when tests fail during Phase 3 verification.'}
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-[#5BC0DE] bg-[#0B132B]/80 px-3 py-1 rounded-full border border-[#5BC0DE]/35">
              <CheckCircle className="w-3 h-3" />
              <span>Workspace & Environments Baseline Intact</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
