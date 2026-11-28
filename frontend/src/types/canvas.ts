export type NetworkFaultType = 'offline' | 'latency' | 'timeout' | 'error_500' | 'intermittent';

export interface NetworkEvent {
  id: string;
  timestamp: string;
  type: NetworkFaultType | 'recovery' | 'request' | 'sync_check';
  url?: string;
  status?: number;
  durationMs?: number;
  description: string;
  isFailure?: boolean;
}

export interface CanvasState {
  isConnected: boolean;
  targetUrl: string;
  currentBrowserUrl?: string;
  lastScreenshot?: string;
  activeFault?: NetworkFaultType | null;
  events: NetworkEvent[];
  syncStatus: 'synced' | 'pending' | 'anomaly_detected' | 'idle';
}
