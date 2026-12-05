export type BrowserSessionStatus =
  | 'initializing'
  | 'active'
  | 'stopping'
  | 'stopped'
  | 'failed'
  | 'timeout'
  | 'crashed';

export interface BrowserSession {
  id: string;
  project_id: string;
  environment_id?: string | null;
  target_url: string;
  final_url?: string | null;
  page_title?: string | null;
  browser_type: string;
  headless: boolean;
  status: BrowserSessionStatus;
  viewport_width: number;
  viewport_height: number;
  timeout_ms: number;
  error_message?: string | null;
  is_runtime_alive: boolean;
  started_at?: string | null;
  stopped_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface BrowserSessionCreateRequest {
  project_id: string;
  environment_id?: string | null;
  target_url?: string;
  headless?: boolean;
  viewport_width?: number;
  viewport_height?: number;
  timeout_ms?: number;
}

export interface BrowserRuntimeStatus {
  playwright_installed: boolean;
  chromium_available: boolean;
  browser_type: string;
  active_sessions_count: number;
  max_concurrent_sessions: number;
  default_timeout_ms: number;
  supports_headless: boolean;
  supports_headed: boolean;
  status: 'ready' | 'unavailable';
  message: string;
}
