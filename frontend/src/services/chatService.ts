import { api } from './api';
import {
  ChatConversation,
  ChatMessage,
  ChatStatus,
  ContextAttachment,
} from '../types/chat';

export const chatService = {
  async getStatus(): Promise<ChatStatus> {
    const res = await api.get<ChatStatus>('/ai/status');
    return res.data;
  },

  async getActiveConversation(): Promise<ChatConversation> {
    const res = await api.get<ChatConversation>('/ai/conversations/active');
    return res.data;
  },

  async createConversation(title?: string): Promise<ChatConversation> {
    const res = await api.post<ChatConversation>('/ai/conversations', {
      title: title || 'New Gemini Conversation',
    });
    return res.data;
  },

  async getConversation(id: string): Promise<ChatConversation> {
    const res = await api.get<ChatConversation>(`/ai/conversations/${id}`);
    return res.data;
  },

  async clearConversationMessages(id: string): Promise<void> {
    await api.delete(`/ai/conversations/${id}/messages`);
  },

  async executeAction(actionType: string, payload: Record<string, any> = {}): Promise<any> {
    const res = await api.post('/ai/action', {
      action_type: actionType,
      payload,
    });
    return res.data;
  },

  async deleteConversation(id: string): Promise<void> {
    await api.delete(`/ai/conversations/${id}`);
  },

  async sendMessageSync(
    conversationId: string,
    content: string,
    attachments: ContextAttachment[] = []
  ): Promise<ChatMessage> {
    const res = await api.post<ChatMessage>(
      `/ai/conversations/${conversationId}/messages`,
      {
        content,
        context_attachments: attachments,
      }
    );
    return res.data;
  },

  streamMessage(
    conversationId: string,
    content: string,
    attachments: ContextAttachment[],
    onChunk: (chunk: string) => void,
    onComplete: (fullText: string, status?: string) => void,
    onError: (err: any) => void
  ): { cancel: () => void } {
    const controller = new AbortController();

    fetch(`/api/v1/ai/conversations/${conversationId}/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        content,
        context_attachments: attachments,
      }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
        }
        const reader = response.body?.getReader();
        if (!reader) throw new Error('ReadableStream not supported.');

        const decoder = new TextDecoder();
        let fullText = '';
        let buffer = '';
        let streamStatus = 'completed';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data: ')) {
              try {
                const eventData = JSON.parse(trimmed.slice(6));
                if (eventData.type === 'chunk' && eventData.text) {
                  fullText += eventData.text;
                  onChunk(eventData.text);
                } else if (eventData.type === 'stream_end') {
                  streamStatus = eventData.status || 'completed';
                  onComplete(eventData.full_text || fullText, streamStatus);
                  return;
                } else if (eventData.type === 'error') {
                  onError(new Error(eventData.message || 'Stream error'));
                  return;
                }
              } catch (e: any) {
                if (e.message && e.message !== 'Unexpected end of JSON input') {
                  // Real parse or API error
                }
              }
            }
          }
        }
        onComplete(fullText, streamStatus);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          onError(err);
        }
      });

    return {
      cancel: () => {
        controller.abort();
      },
    };
  },

  regenerateStreamMessage(
    conversationId: string,
    onChunk: (chunk: string) => void,
    onComplete: (fullText: string, status?: string) => void,
    onError: (err: any) => void
  ): { cancel: () => void } {
    const controller = new AbortController();

    fetch(`/api/v1/ai/conversations/${conversationId}/regenerate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
        }
        const reader = response.body?.getReader();
        if (!reader) throw new Error('ReadableStream not supported.');

        const decoder = new TextDecoder();
        let fullText = '';
        let buffer = '';
        let streamStatus = 'completed';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (trimmed.startsWith('data: ')) {
              try {
                const eventData = JSON.parse(trimmed.slice(6));
                if (eventData.type === 'chunk' && eventData.text) {
                  fullText += eventData.text;
                  onChunk(eventData.text);
                } else if (eventData.type === 'stream_end') {
                  streamStatus = eventData.status || 'completed';
                  onComplete(eventData.full_text || fullText, streamStatus);
                  return;
                } else if (eventData.type === 'error') {
                  onError(new Error(eventData.message || 'Stream error'));
                  return;
                }
              } catch (e: any) {
                // Ignore partial JSON
              }
            }
          }
        }
        onComplete(fullText, streamStatus);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          onError(err);
        }
      });

    return {
      cancel: () => {
        controller.abort();
      },
    };
  },
};
