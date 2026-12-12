import { api } from './api';
import {
  BrowserElementScanResponse,
  BrowserRuntimeStatus,
  BrowserSession,
  BrowserSessionCreateRequest,
  ExplorationRun,
  ExplorationRunDetail,
  ExplorationRunRequest,
} from '../types/browser';

export interface BrowserSessionListParams {
  project_id?: string;
  environment_id?: string;
  status?: string;
  limit?: number;
}

export const browserService = {
  async getRuntimeStatus(): Promise<BrowserRuntimeStatus> {
    const res = await api.get<BrowserRuntimeStatus>('/browser/runtime');
    return res.data;
  },

  async createSession(payload: BrowserSessionCreateRequest): Promise<BrowserSession> {
    const res = await api.post<BrowserSession>('/browser/sessions', payload, { timeout: 90000 });
    return res.data;
  },

  async listSessions(params?: BrowserSessionListParams): Promise<BrowserSession[]> {
    const res = await api.get<BrowserSession[]>('/browser/sessions', { params });
    return res.data;
  },

  async getSession(sessionId: string): Promise<BrowserSession> {
    const res = await api.get<BrowserSession>(`/browser/sessions/${sessionId}`);
    return res.data;
  },

  async stopSession(sessionId: string): Promise<BrowserSession> {
    const res = await api.post<BrowserSession>(`/browser/sessions/${sessionId}/stop`);
    return res.data;
  },

  async deleteSession(sessionId: string): Promise<{ status: string; id: string }> {
    const res = await api.delete<{ status: string; id: string }>(`/browser/sessions/${sessionId}`);
    return res.data;
  },

  async detectElements(
    sessionId: string,
    options?: { include_hidden?: boolean; max_elements?: number }
  ): Promise<BrowserElementScanResponse> {
    const res = await api.post<BrowserElementScanResponse>(
      `/browser/sessions/${sessionId}/detect-elements`,
      options || { include_hidden: false, max_elements: 250 },
      { timeout: 60000 }
    );
    return res.data;
  },

  async listElements(
    sessionId: string,
    params?: { category?: string; visible_only?: boolean }
  ): Promise<BrowserElementScanResponse> {
    const res = await api.get<BrowserElementScanResponse>(
      `/browser/sessions/${sessionId}/elements`,
      { params }
    );
    return res.data;
  },

  async exploreSession(
    sessionId: string,
    options?: ExplorationRunRequest
  ): Promise<ExplorationRunDetail> {
    const res = await api.post<ExplorationRunDetail>(
      `/browser/sessions/${sessionId}/explore`,
      options || {},
      { timeout: 180000 }
    );
    return res.data;
  },

  async listExplorations(sessionId: string): Promise<ExplorationRun[]> {
    const res = await api.get<ExplorationRun[]>(
      `/browser/sessions/${sessionId}/explorations`
    );
    return res.data;
  },

  async getExploration(runId: string): Promise<ExplorationRunDetail> {
    const res = await api.get<ExplorationRunDetail>(`/browser/explorations/${runId}`);
    return res.data;
  },
};
