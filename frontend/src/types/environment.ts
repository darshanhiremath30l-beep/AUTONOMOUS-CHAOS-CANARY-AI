export type EnvironmentType = 'development' | 'testing' | 'staging' | 'production' | string;

export interface Environment {
  id: string;
  project_id: string;
  name: string;
  environment_type: EnvironmentType;
  description?: string | null;
  target_url: string;
  allowed_domains?: string[] | null;
  verification_settings?: Record<string, any> | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface EnvironmentCreateRequest {
  name: string;
  environment_type?: EnvironmentType;
  description?: string;
  target_url?: string;
  allowed_domains?: string[];
  verification_settings?: Record<string, any>;
  is_active?: boolean;
}

export interface EnvironmentUpdateRequest {
  name?: string;
  environment_type?: EnvironmentType;
  description?: string;
  target_url?: string;
  allowed_domains?: string[];
  verification_settings?: Record<string, any>;
  is_active?: boolean;
}
