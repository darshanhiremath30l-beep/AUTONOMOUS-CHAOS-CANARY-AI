import { api } from './api';
import { Environment, EnvironmentCreateRequest, EnvironmentUpdateRequest } from '../types/environment';

export const environmentService = {
  async getByProjectId(projectId: string): Promise<Environment[]> {
    const res = await api.get<Environment[]>(`/projects/${projectId}/environments`);
    return res.data;
  },

  async getById(projectId: string, environmentId: string): Promise<Environment> {
    const res = await api.get<Environment>(`/projects/${projectId}/environments/${environmentId}`);
    return res.data;
  },

  async create(projectId: string, data: EnvironmentCreateRequest): Promise<Environment> {
    const res = await api.post<Environment>(`/projects/${projectId}/environments`, data);
    return res.data;
  },

  async update(projectId: string, environmentId: string, data: EnvironmentUpdateRequest): Promise<Environment> {
    const res = await api.patch<Environment>(`/projects/${projectId}/environments/${environmentId}`, data);
    return res.data;
  },

  async delete(projectId: string, environmentId: string): Promise<{ status: string; id: string }> {
    const res = await api.delete<{ status: string; id: string }>(`/projects/${projectId}/environments/${environmentId}`);
    return res.data;
  },

  async activate(projectId: string, environmentId: string): Promise<Environment> {
    const res = await api.post<Environment>(`/projects/${projectId}/environments/${environmentId}/activate`);
    return res.data;
  },
};
