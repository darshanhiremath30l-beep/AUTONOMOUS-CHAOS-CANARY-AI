import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { BarChart3, Clock, AlertCircle } from 'lucide-react';
import { DashboardExecutionAnalytics, DashboardDateRange } from '../../types/dashboard';
import { useWorkspace } from '../../context/WorkspaceContext';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ExecutionAnalyticsChartProps {
  analytics?: DashboardExecutionAnalytics;
  dateRange: DashboardDateRange;
  isLoading: boolean;
}

export const ExecutionAnalyticsChart: React.FC<ExecutionAnalyticsChartProps> = ({
  analytics,
  dateRange,
  isLoading,
}) => {
  const { theme } = useWorkspace();
  const isLight = theme === 'light';

  const hasRecords =
    analytics?.is_available &&
    analytics.labels &&
    analytics.labels.length > 0 &&
    analytics.executions &&
    analytics.executions.length > 0;

  const chartData = {
    labels: analytics?.labels || [],
    datasets: [
      {
        label: 'Total Executions',
        data: analytics?.executions || [],
        borderColor: isLight ? '#0284C7' : '#5BC0DE',
        backgroundColor: isLight ? 'rgba(2, 132, 199, 0.12)' : 'rgba(91, 192, 222, 0.14)',
        tension: 0.35,
        fill: true,
      },
      {
        label: 'Passed',
        data: analytics?.passed || [],
        borderColor: isLight ? '#1C2541' : '#F4D6B0',
        backgroundColor: isLight ? 'rgba(28, 37, 65, 0.10)' : 'rgba(244, 214, 176, 0.12)',
        tension: 0.35,
        fill: true,
      },
      {
        label: 'Failed',
        data: analytics?.failed || [],
        borderColor: '#D97706',
        backgroundColor: 'rgba(217, 119, 6, 0.14)',
        tension: 0.35,
        fill: true,
      },
    ],
  };

  const chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: isLight ? '#1C2541' : '#F4D6B0',
          font: { size: 11 },
          usePointStyle: true,
          boxWidth: 6,
        },
      },
      tooltip: {
        backgroundColor: isLight ? '#FFFFFF' : '#1C2541',
        borderColor: isLight ? '#CBD5E1' : '#3A506B',
        borderWidth: 1,
        titleColor: isLight ? '#0B132B' : '#F4D6B0',
        bodyColor: isLight ? '#334155' : '#e2e8f0',
        padding: 10,
      },
    },
    scales: {
      x: {
        grid: { color: isLight ? 'rgba(58, 80, 107, 0.14)' : 'rgba(58, 80, 107, 0.35)' },
        ticks: { color: isLight ? '#475569' : '#94a3b8', font: { size: 10 } },
      },
      y: {
        grid: { color: isLight ? 'rgba(58, 80, 107, 0.14)' : 'rgba(58, 80, 107, 0.35)' },
        ticks: { color: isLight ? '#475569' : '#94a3b8', font: { size: 10 }, precision: 0 },
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="p-5 rounded-2xl fn-surface-card flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-[#3A506B]/60 mb-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-[#5BC0DE]" />
          <h2 className="text-sm font-semibold text-slate-100">Test Execution Analytics</h2>
        </div>
        <span className="text-[11px] text-[#F4D6B0]/80 capitalize px-2.5 py-0.5 rounded-full bg-[#0B132B]/70 border border-[#3A506B]/60">
          Range: {dateRange}
        </span>
      </div>

      <div className="flex-1 min-h-[220px] flex items-center justify-center">
        {isLoading ? (
          <div className="flex flex-col items-center gap-2 text-slate-400 animate-pulse">
            <BarChart3 className="w-8 h-8 text-[#5BC0DE]" />
            <span className="text-xs">Loading execution metrics...</span>
          </div>
        ) : hasRecords ? (
          <div className="w-full h-full min-h-[220px]">
            <Line data={chartData} options={chartOptions} />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-6 text-center max-w-md">
            <div className="p-3 rounded-2xl bg-[#0B132B]/80 border border-[#3A506B]/70 mb-3">
              <Clock className="w-6 h-6 text-[#D97706]" />
            </div>
            <h3 className="text-xs font-semibold text-[#F4D6B0] mb-1">
              Awaiting Autonomous Test Engine
            </h3>
            <p className="text-[11px] text-slate-300 leading-relaxed mb-3">
              {analytics?.status_message ||
                'Historical test execution timelines and pass/fail distributions will populate once the Phase 3 autonomous testing engine runs verification workflows.'}
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-[#5BC0DE] bg-[#0B132B]/80 px-3 py-1 rounded-full border border-[#3A506B]/70">
              <AlertCircle className="w-3 h-3 text-[#5BC0DE]" />
              <span>Zero mock data policy: No synthetic charts displayed</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
