export type BrowserSessionStatus =
  | 'initializing'
  | 'active'
  | 'stopping'
  | 'stopped'
  | 'failed'
  | 'timeout'
  | 'crashed';

export type DetectedElementCategory =
  | 'button'
  | 'link'
  | 'form'
  | 'input'
  | 'menu'
  | 'other_interactive';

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

export interface ElementBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectedElement {
  id: string;
  session_id: string;
  project_id: string;
  page_url: string;
  category: DetectedElementCategory | string;
  tag_name: string;
  element_type?: string | null;
  role?: string | null;
  label?: string | null;
  selector: string;
  xpath?: string | null;
  is_visible: boolean;
  is_enabled: boolean;
  is_required: boolean;
  bounding_box?: ElementBoundingBox | null;
  attributes?: Record<string, any> | null;
  confidence_score: number;
  created_at: string;
  updated_at: string;
}

export interface ElementDetectionSummary {
  total: number;
  visible_count: number;
  hidden_count: number;
  by_category: Record<string, number>;
}

export interface BrowserElementScanResponse {
  session_id: string;
  page_url: string;
  page_title?: string | null;
  summary: ElementDetectionSummary;
  elements: DetectedElement[];
  scanned_at: string;
}

export interface ExplorationRunRequest {
  start_url?: string;
  max_pages?: number;
  max_depth?: number;
  max_interactions_per_page?: number;
  safe_mode?: boolean;
}

export interface ExplorationStep {
  id: string;
  run_id: string;
  step_order: number;
  depth: number;
  action_type: 'navigate' | 'scan' | 'click' | 'input_probe' | 'blocked' | 'error' | string;
  page_url: string;
  target_selector?: string | null;
  target_label?: string | null;
  outcome: 'success' | 'blocked_safety' | 'blocked_ssrf' | 'skipped' | 'failed' | string;
  http_status?: number | null;
  resulting_url?: string | null;
  page_title?: string | null;
  duration_ms: number;
  details?: Record<string, any> | null;
  created_at: string;
}

export interface ExplorationRun {
  id: string;
  session_id: string;
  project_id: string;
  start_url: string;
  status: 'running' | 'completed' | 'failed' | 'stopped' | string;
  max_pages: number;
  max_depth: number;
  max_interactions_per_page: number;
  safe_mode: boolean;
  pages_visited: number;
  elements_discovered: number;
  interactions_executed: number;
  interactions_skipped: number;
  errors_detected: number;
  visited_urls: string[];
  summary?: Record<string, any> | null;
  error_message?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExplorationRunDetail extends ExplorationRun {
  steps: ExplorationStep[];
}
