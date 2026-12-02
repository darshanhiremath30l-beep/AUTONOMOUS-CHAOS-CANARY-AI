import { api } from './api';
import {
  DashboardOverviewResponse,
  DashboardActivityPageResponse,
  DashboardDateRange,
} from '../types/dashboard';

export interface DashboardOverviewParams {
  project_id?: string;
  environment_id?: string;
  date_range?: DashboardDateRange;
}

export interface DashboardActivityParams {
  project_id?: string;
  date_range?: DashboardDateRange;
  page?: number;
  page_size?: number;
}

export const dashboardService = {
  async getOverview(params?: DashboardOverviewParams): Promise<DashboardOverviewResponse> {
    const res = await api.get<DashboardOverviewResponse>('/dashboard/overview', { params });
    return res.data;
  },

  async getActivity(params?: DashboardActivityParams): Promise<DashboardActivityPageResponse> {
    const res = await api.get<DashboardActivityPageResponse>('/dashboard/activity', { params });
    return res.data;
  },
};
