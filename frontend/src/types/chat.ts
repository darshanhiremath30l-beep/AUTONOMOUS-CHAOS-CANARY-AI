export interface ContextAttachment {
  fileName: string;
  path: string;
  content: string;
  language?: string;
  type?: 'file' | 'selection';
  startLine?: number;
  endLine?: number;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  context_attachments?: ContextAttachment[];
  is_error?: boolean;
  status?: 'completed' | 'incomplete' | 'error';
  created_at: string;
}

export interface ChatConversation {
  id: string;
  project_id: string;
  title: string;
  model: string;
  created_at: string;
  updated_at: string;
  messages: ChatMessage[];
}

export interface ChatStatus {
  is_configured: boolean;
  provider: string;
  model: string;
  supported_models: string[];
  message: string;
}
