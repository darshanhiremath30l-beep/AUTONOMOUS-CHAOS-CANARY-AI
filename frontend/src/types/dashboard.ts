export type DashboardDateRange = 'today' | '7d' | '30d' | 'all';

export interface StatCardItem {
  key: string;
  title: string;
  value: number | string;
  formatted_value: string;
  status: 'available' | 'awaiting_engine' | 'empty';
  description: string;
  trend?: string | null;
  target_route?: string | null;
}

export interface DashboardStatsResponse {
  total_projects: StatCardItem;
  total_executions: StatCardItem;
  passed_tests: StatCardItem;
  failed_tests: StatCardItem;
  detected_bugs: StatCardItem;
  test_coverage: StatCardItem;
  total_environments: StatCardItem;
  ai_conversations: StatCardItem;
}

export interface DashboardProjectItem {
  id: string;
  name: string;
  slug: string;
  target_url: string;
  environments_count: number;
  active_environment_name?: string | null;
  is_active: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface DashboardEnvironmentItem {
  id: string;
  project_id: string;
  name: string;
  environment_type: string;
  target_url: string;
  is_active: boolean;
  allowed_domains: string[];
  created_at: string;
  updated_at: string;
}

export interface DashboardActivityItem {
  id: string;
  event_type: 'project_created' | 'project_updated' | 'environment_created' | 'environment_updated' | 'ai_chat' | string;
  title: string;
  description: string;
  timestamp: string;
  project_id?: string | null;
  project_name?: string | null;
}

export interface DashboardExecutionAnalytics {
  is_available: boolean;
  status_message: string;
  labels: string[];
  executions: number[];
  passed: number[];
  failed: number[];
}

export interface DashboardFailureAnalytics {
  is_available: boolean;
  status_message: string;
  total_failures: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  trends: Array<Record<string, unknown>>;
}

export interface DashboardCoverageOverview {
  is_available: boolean;
  status_message: string;
  workflow_coverage_pct?: number | null;
  network_coverage_pct?: number | null;
  synchronization_coverage_pct?: number | null;
  tested_scenarios: number;
  uncovered_scenarios: number;
}

export interface DashboardAIInsightItem {
  id: string;
  category: 'security' | 'configuration' | 'activity' | 'testing' | string;
  type: 'info' | 'warning' | 'success' | 'recommendation';
  title: string;
  description: string;
}

export interface DashboardOverviewResponse {
  project_id?: string | null;
  environment_id?: string | null;
  date_range: DashboardDateRange;
  stats: DashboardStatsResponse;
  projects: DashboardProjectItem[];
  environments: DashboardEnvironmentItem[];
  recent_activities: DashboardActivityItem[];
  execution_analytics: DashboardExecutionAnalytics;
  failure_analytics: DashboardFailureAnalytics;
  coverage_overview: DashboardCoverageOverview;
  ai_insights: DashboardAIInsightItem[];
  generated_at: string;
}

export interface DashboardActivityPageResponse {
  items: DashboardActivityItem[];
  total_count: number;
  page: number;
  page_size: number;
  total_pages: number;
}
