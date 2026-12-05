import { api } from './api';
import {
  BrowserRuntimeStatus,
  BrowserSession,
  BrowserSessionCreateRequest,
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
    const res = await api.post<BrowserSession>('/browser/sessions', payload);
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
};
