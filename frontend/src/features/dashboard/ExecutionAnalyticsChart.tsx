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

// Register required Chart.js controllers and components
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
        borderColor: '#38bdf8',
        backgroundColor: 'rgba(56, 189, 248, 0.1)',
        tension: 0.3,
        fill: true,
      },
      {
        label: 'Passed',
        data: analytics?.passed || [],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.3,
        fill: true,
      },
      {
        label: 'Failed',
        data: analytics?.failed || [],
        borderColor: '#f43f5e',
        backgroundColor: 'rgba(244, 63, 94, 0.1)',
        tension: 0.3,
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
          color: '#94a3b8',
          font: { size: 11 },
          usePointStyle: true,
          boxWidth: 6,
        },
      },
      tooltip: {
        backgroundColor: '#0f172a',
        borderColor: '#334155',
        borderWidth: 1,
        titleColor: '#f1f5f9',
        bodyColor: '#cbd5e1',
        padding: 10,
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
        ticks: { color: '#64748b', font: { size: 10 } },
      },
      y: {
        grid: { color: 'rgba(51, 65, 85, 0.3)' },
        ticks: { color: '#64748b', font: { size: 10 }, precision: 0 },
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="p-5 rounded-xl border border-slate-800 bg-[#0c111c] flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-slate-200">Test Execution Analytics</h2>
        </div>
        <span className="text-[11px] text-slate-400 capitalize">Range: {dateRange}</span>
      </div>

      {/* Chart Canvas or Empty State */}
      <div className="flex-1 min-h-[220px] flex items-center justify-center">
        {isLoading ? (
          <div className="flex flex-col items-center gap-2 text-slate-500 animate-pulse">
            <BarChart3 className="w-8 h-8" />
            <span className="text-xs">Loading execution metrics...</span>
          </div>
        ) : hasRecords ? (
          <div className="w-full h-full min-h-[220px]">
            <Line data={chartData} options={chartOptions} />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-6 text-center max-w-md">
            <div className="p-3 rounded-full bg-slate-800/60 border border-slate-700/50 mb-3 text-slate-400">
              <Clock className="w-6 h-6 text-amber-400/80" />
            </div>
            <h3 className="text-xs font-semibold text-slate-200 mb-1">
              Awaiting Autonomous Test Engine
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
              {analytics?.status_message ||
                'Historical test execution timelines and pass/fail distributions will populate once the Phase 3 autonomous testing engine runs verification workflows.'}
            </p>
            <div className="flex items-center gap-1.5 text-[10px] text-slate-500 bg-slate-900/80 px-2.5 py-1 rounded border border-slate-800">
              <AlertCircle className="w-3 h-3 text-emerald-400" />
              <span>Zero mock data policy: No synthetic charts displayed</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
