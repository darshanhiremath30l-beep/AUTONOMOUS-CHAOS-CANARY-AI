import { api } from './api';
import { Project, ProjectCreateRequest, ProjectUpdateRequest } from '../types/project';

export interface ProjectListParams {
  include_archived?: boolean;
  search?: string;
}

export const projectService = {
  async getAll(params?: ProjectListParams): Promise<Project[]> {
    const res = await api.get<Project[]>('/projects', { params });
    return res.data;
  },

  async getActive(): Promise<Project> {
    const res = await api.get<Project>('/projects/active');
    return res.data;
  },

  async getById(id: string): Promise<Project> {
    const res = await api.get<Project>(`/projects/${id}`);
    return res.data;
  },

  async create(data: ProjectCreateRequest): Promise<Project> {
    const res = await api.post<Project>('/projects', data);
    return res.data;
  },

  async update(id: string, data: ProjectUpdateRequest): Promise<Project> {
    const res = await api.patch<Project>(`/projects/${id}`, data);
    return res.data;
  },

  async delete(id: string): Promise<{ status: string; id: string }> {
    const res = await api.delete<{ status: string; id: string }>(`/projects/${id}`);
    return res.data;
  },

  async activate(id: string): Promise<Project> {
    const res = await api.post<Project>(`/projects/${id}/activate`);
    return res.data;
  },

  async archive(id: string): Promise<Project> {
    const res = await api.post<Project>(`/projects/${id}/archive`);
    return res.data;
  },

  async restore(id: string): Promise<Project> {
    const res = await api.post<Project>(`/projects/${id}/restore`);
    return res.data;
  },
};
