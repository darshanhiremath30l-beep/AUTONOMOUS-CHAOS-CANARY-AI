import React, { useState, useEffect, useCallback } from 'react';
import { dashboardService } from '../../services/dashboardService';
import { DashboardOverviewResponse, DashboardDateRange } from '../../types/dashboard';
import { DashboardHeader } from './DashboardHeader';
import { DashboardStatsCards } from './DashboardStatsCards';
import { ExecutionAnalyticsChart } from './ExecutionAnalyticsChart';
import { FailureAnalyticsSection } from './FailureAnalyticsSection';
import { ProjectsOverviewList } from './ProjectsOverviewList';
import { EnvironmentsOverviewList } from './EnvironmentsOverviewList';
import { RecentActivityFeed } from './RecentActivityFeed';
import { CoverageOverviewSection } from './CoverageOverviewSection';
import { AIInsightsSection } from './AIInsightsSection';
import { AlertCircle, RefreshCw } from 'lucide-react';

export const DashboardView: React.FC = () => {
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(undefined);
  const [selectedEnvironmentId, setSelectedEnvironmentId] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<DashboardDateRange>('all');
  const [dashboardData, setDashboardData] = useState<DashboardOverviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await dashboardService.getOverview({
        project_id: selectedProjectId,
        environment_id: selectedEnvironmentId,
        date_range: dateRange,
      });
      setDashboardData(data);
    } catch (err: any) {
      console.error('Error fetching dashboard overview:', err);
      const msg = err.response?.data?.detail || err.message || 'Failed to load dashboard data';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [selectedProjectId, selectedEnvironmentId, dateRange]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleSelectProject = (projectId: string | undefined) => {
    setSelectedProjectId(projectId);
    setSelectedEnvironmentId(undefined);
  };

  const handleSelectEnvironment = (envId: string | undefined) => {
    setSelectedEnvironmentId(envId);
  };

  return (
    <div className="flex-1 h-full overflow-y-auto fn-ambient-bg text-slate-100 p-6 space-y-6">
      <DashboardHeader
        projects={dashboardData?.projects || []}
        environments={dashboardData?.environments || []}
        selectedProjectId={selectedProjectId}
        selectedEnvironmentId={selectedEnvironmentId}
        dateRange={dateRange}
        onSelectProject={handleSelectProject}
        onSelectEnvironment={handleSelectEnvironment}
        onSelectDateRange={setDateRange}
        onRefresh={fetchDashboardData}
        isLoading={isLoading}
      />

      {error && (
        <div className="p-4 rounded-2xl border border-[#D97706]/50 bg-[#1C2541]/90 text-[#F4D6B0] flex items-center justify-between shadow-lg">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#D97706] shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[#F4D6B0]">Dashboard Telemetry Error</p>
              <p className="text-[11px] text-slate-300 mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={fetchDashboardData}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D97706] hover:bg-[#b86205] text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <DashboardStatsCards
        stats={dashboardData?.stats}
        isLoading={isLoading && !dashboardData}
        error={error}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ExecutionAnalyticsChart
            analytics={dashboardData?.execution_analytics}
            dateRange={dateRange}
            isLoading={isLoading && !dashboardData}
          />
        </div>
        <div>
          <FailureAnalyticsSection
            analytics={dashboardData?.failure_analytics}
            isLoading={isLoading && !dashboardData}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div>
          <ProjectsOverviewList
            projects={dashboardData?.projects || []}
            selectedProjectId={selectedProjectId}
            onSelectProject={handleSelectProject}
            isLoading={isLoading && !dashboardData}
          />
        </div>
        <div>
          <EnvironmentsOverviewList
            environments={dashboardData?.environments || []}
            selectedEnvironmentId={selectedEnvironmentId}
            onSelectEnvironment={handleSelectEnvironment}
            isLoading={isLoading && !dashboardData}
          />
        </div>
        <div>
          <RecentActivityFeed
            activities={dashboardData?.recent_activities || []}
            isLoading={isLoading && !dashboardData}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-6">
        <div>
          <CoverageOverviewSection
            coverage={dashboardData?.coverage_overview}
            isLoading={isLoading && !dashboardData}
          />
        </div>
        <div>
          <AIInsightsSection
            insights={dashboardData?.ai_insights || []}
            isLoading={isLoading && !dashboardData}
          />
        </div>
      </div>
    </div>
  );
};
