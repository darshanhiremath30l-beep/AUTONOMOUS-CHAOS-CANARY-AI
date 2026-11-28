import { Environment } from './environment';

export interface Project {
  id: string;
  organization_id: string;
  name: string;
  slug: string;
  description?: string | null;
  target_url: string;
  allowed_domains?: string[] | null;
  verification_settings?: {
    api_prefix?: string;
    auth_header?: string;
    auto_sync_check?: boolean;
    [key: string]: any;
  } | null;
  is_active: boolean;
  is_archived: boolean;
  created_at?: string;
  updated_at?: string;
  environments?: Environment[];
}

export interface ProjectCreateRequest {
  name: string;
  slug?: string;
  description?: string;
  target_url?: string;
  allowed_domains?: string[];
  verification_settings?: Record<string, any>;
  initial_environment_name?: string;
  initial_environment_type?: string;
}

export interface ProjectUpdateRequest {
  name?: string;
  slug?: string;
  target_url?: string;
  description?: string;
  allowed_domains?: string[];
  verification_settings?: Record<string, any>;
  is_active?: boolean;
  is_archived?: boolean;
}
