import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Plus,
  Trash2,
  AlertCircle,
  Key,
  Zap,
  WifiOff,
  Play,
  Bug,
  Globe,
  X,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { chatService } from '../../services/chatService';
import { ChatMessageItem } from './ChatMessageItem';
import { ChatInput } from './ChatInput';
import { ChatMessage } from '../../types/chat';

interface GeminiChatProps {
  onClose?: () => void;
  isDrawer?: boolean;
}

export const GeminiChat: React.FC<GeminiChatProps> = ({ onClose, isDrawer = false }) => {
  const {
    conversation,
    setConversation,
    chatStatus,
    attachedContexts,
    clearAttachments,
    executeAgentAction,
    injectChaosFault,
    runTerminalCommand,
    setActiveNav,
    setIsTerminalOpen,
    setActiveTerminalTab,
    isGeminiDrawerOpen,
    setIsGeminiDrawerOpen,
  } = useWorkspace();

  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const abortControllerRef = useRef<{ cancel: () => void } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [conversation?.messages, streamingText]);

  const handleNewConversation = async () => {
    try {
      const newConv = await chatService.createConversation();
      setConversation(newConv);
      setErrorMsg(null);
    } catch (err) {
      console.error('Failed to create new conversation:', err);
    }
  };

  const handleClearMessages = async () => {
    if (!conversation) return;
    try {
      await chatService.clearConversationMessages(conversation.id);
      setConversation({ ...conversation, messages: [] });
      setErrorMsg(null);
    } catch (err) {
      console.error('Failed to clear conversation:', err);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (isStreaming) return;
    setErrorMsg(null);

    let activeConv = conversation;
    if (!activeConv) {
      try {
        activeConv = await chatService.getActiveConversation();
        setConversation(activeConv);
      } catch (err) {
        console.error('Failed to get active conversation:', err);
        setErrorMsg('Unable to connect to AI assistant. Please check backend connection.');
        return;
      }
    }

    setIsStreaming(true);
    setStreamingText('');

    const contextSnapshot = [...attachedContexts];
    clearAttachments();

    // Optimistically append user message to UI
    const optimisticUserMsg: ChatMessage = {
      id: `temp_${Date.now()}`,
      conversation_id: activeConv.id,
      role: 'user',
      content: text,
      context_attachments: contextSnapshot,
      created_at: new Date().toISOString(),
    };

    setConversation((prev) =>
      prev ? { ...prev, messages: [...prev.messages, optimisticUserMsg] } : prev
    );

    let accumulatedText = '';

    const streamHandler = chatService.streamMessage(
      activeConv.id,
      text,
      contextSnapshot,
      (chunk) => {
        accumulatedText += chunk;
        setStreamingText(accumulatedText);
      },
      (fullText, status) => {
        setIsStreaming(false);
        setStreamingText('');
        const trimmed = (fullText || '').trim();
        const isErr = trimmed.startsWith('⚠️') || !trimmed;
        const finalContent = trimmed || '⚠️ No response was received from Gemini Assistant. Please click Retry Request below.';
        const assistantMsg: ChatMessage = {
          id: `msg_${Date.now()}`,
          conversation_id: activeConv.id,
          role: 'assistant',
          content: finalContent,
          status: (status as any) || (isErr ? 'error' : 'completed'),
          is_error: isErr,
          created_at: new Date().toISOString(),
        };
        setConversation((prev) =>
          prev ? { ...prev, messages: [...prev.messages, assistantMsg] } : prev
        );
        abortControllerRef.current = null;
      },
      (err) => {
        setIsStreaming(false);
        setStreamingText('');
        const errorText = err.message || 'Error communicating with Gemini.';
        setErrorMsg(errorText);
        // Append visible error card with retry button
        const assistantErrorMsg: ChatMessage = {
          id: `msg_err_${Date.now()}`,
          conversation_id: activeConv.id,
          role: 'assistant',
          content: `⚠️ **Connection Error:** ${errorText}\n\nPlease check your network and Gemini API key, then click Retry.`,
          status: 'error',
          is_error: true,
          created_at: new Date().toISOString(),
        };
        setConversation((prev) =>
          prev ? { ...prev, messages: [...prev.messages, assistantErrorMsg] } : prev
        );
        abortControllerRef.current = null;
      }
    );

    abortControllerRef.current = streamHandler;
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.cancel();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    if (streamingText && conversation) {
      const partialMsg: ChatMessage = {
        id: `msg_${Date.now()}`,
        conversation_id: conversation.id,
        role: 'assistant',
        content: streamingText.trim() + '\n\n*[Generation interrupted by user]*',
        status: 'incomplete',
        is_error: false,
        created_at: new Date().toISOString(),
      };
      setConversation({ ...conversation, messages: [...conversation.messages, partialMsg] });
    }
    setStreamingText('');
  };

  const handleRegenerate = () => {
    if (!conversation || isStreaming) return;
    setErrorMsg(null);
    setIsStreaming(true);
    setStreamingText('');

    // Remove the last assistant message from conversation list in UI
    setConversation((prev) => {
      if (!prev) return prev;
      const msgs = [...prev.messages];
      if (msgs.length > 0 && msgs[msgs.length - 1].role === 'assistant') {
        msgs.pop();
      }
      return { ...prev, messages: msgs };
    });

    let accumulatedText = '';

    const streamHandler = chatService.regenerateStreamMessage(
      conversation.id,
      (chunk) => {
        accumulatedText += chunk;
        setStreamingText(accumulatedText);
      },
      (fullText, status) => {
        setIsStreaming(false);
        setStreamingText('');
        const isErr = fullText.startsWith('⚠️');
        const assistantMsg: ChatMessage = {
          id: `msg_${Date.now()}`,
          conversation_id: conversation.id,
          role: 'assistant',
          content: fullText,
          status: (status as any) || (isErr ? 'error' : 'completed'),
          is_error: isErr,
          created_at: new Date().toISOString(),
        };
        setConversation((prev) =>
          prev ? { ...prev, messages: [...prev.messages, assistantMsg] } : prev
        );
        abortControllerRef.current = null;
      },
      (err) => {
        setIsStreaming(false);
        setStreamingText('');
        setErrorMsg(err.message || 'Error regenerating response.');
        abortControllerRef.current = null;
      }
    );

    abortControllerRef.current = streamHandler;
  };

  return (
    <div className="flex-1 h-full flex flex-col bg-[#0b0f17] overflow-hidden select-none">
      {/* Header matching screenshot */}
      <div className="p-4 border-b border-slate-800/80 bg-[#0e1420] flex items-center justify-between shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <h2 className="font-semibold text-slate-100 text-sm tracking-tight">
              Gemini Assistant
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Ask questions about your code and testing project.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleNewConversation}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            title="Start new conversation"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={handleClearMessages}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
            title="Clear current messages"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          {(onClose || isDrawer || isGeminiDrawerOpen) && (
            <button
              onClick={() => {
                if (onClose) onClose();
                else setIsGeminiDrawerOpen(false);
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer ml-1"
              title="Close Assistant Drawer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* API Key Missing Alert if not configured */}
      {chatStatus && !chatStatus.is_configured && (
        <div className="mx-4 mt-3 p-3 rounded-xl border border-amber-500/30 bg-amber-950/20 text-xs text-amber-200 flex items-start gap-2.5">
          <Key className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold text-amber-300">Gemini API Key Required:</span> Set{' '}
            <code className="bg-amber-950/60 px-1 py-0.5 rounded text-amber-300">GEMINI_API_KEY</code> in your root{' '}
            <code className="bg-amber-950/60 px-1 py-0.5 rounded text-amber-300">.env</code> to activate live Google Gemini streaming responses.
          </div>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {conversation?.messages && conversation.messages.length > 0 ? (
          conversation.messages.map((msg, idx) => (
            <ChatMessageItem
              key={msg.id}
              message={msg}
              onRegenerate={
                msg.role === 'assistant' && (msg.is_error || msg.status === 'incomplete' || idx === conversation.messages.length - 1)
                  ? handleRegenerate
                  : undefined
              }
            />
          ))
        ) : (
          /* Initial Welcome State matching screenshot example */
          <div className="space-y-3.5">
            <ChatMessageItem
              message={{
                id: 'init_user',
                conversation_id: 'default',
                role: 'user',
                content: 'Explain how this network simulator works.',
                created_at: new Date().toISOString(),
              }}
            />
            <ChatMessageItem
              message={{
                id: 'init_gemini',
                conversation_id: 'default',
                role: 'assistant',
                content:
                  "I'll inspect the selected files and explain the network simulation flow, including its fault injection and recovery logic.",
                created_at: new Date().toISOString(),
              }}
            />
          </div>
        )}

        {/* Live streaming bubble */}
        {isStreaming && (
          <div className="w-full">
            <div className="rounded-xl border border-emerald-500/30 bg-[#121824]/90 p-3.5 shadow-sm">
              <div className="flex items-center gap-1.5 font-semibold text-xs text-emerald-400 mb-2">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                <span>Gemini (thinking...)</span>
              </div>
              <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                {streamingText || 'Generating response...'}
              </p>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl border border-rose-900/60 bg-rose-950/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Feature Direct Actions Bar */}
      <div className="px-4 py-2 border-t border-slate-800/60 bg-[#0a0e16] flex items-center gap-1.5 overflow-x-auto text-[11px] shrink-0">
        <span className="text-slate-500 font-mono text-[10px] uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
          <Zap className="w-3 h-3 text-emerald-400" />
          <span>Actions:</span>
        </span>

        <button
          onClick={() => {
            injectChaosFault('latency');
            const noteMsg: ChatMessage = {
              id: `action_${Date.now()}`,
              conversation_id: conversation?.id || 'default',
              role: 'assistant',
              content: `⚡ **Chaos Fault Injected**: Applied **3.2s high latency network delay** to the target application session. You can observe the live request degradation in **Live Canvas**.\n\n\`\`\`action:fault\ntype: latency\nduration: 3200\n\`\`\``,
              created_at: new Date().toISOString(),
            };
            setConversation((prev) => (prev ? { ...prev, messages: [...prev.messages, noteMsg] } : prev));
          }}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-950/40 hover:bg-amber-900/60 text-amber-300 border border-amber-800/50 whitespace-nowrap cursor-pointer transition-colors"
          title="Inject 3.2s high network latency fault"
        >
          <Zap className="w-3 h-3 text-amber-400" />
          <span>⚡ Latency (3.2s)</span>
        </button>

        <button
          onClick={() => {
            injectChaosFault('offline');
            const noteMsg: ChatMessage = {
              id: `action_${Date.now()}`,
              conversation_id: conversation?.id || 'default',
              role: 'assistant',
              content: `⚡ **Chaos Fault Injected**: Disconnected the target socket (**Offline Mode**). The browser session will now test client-side offline queuing and sync resiliency.\n\n\`\`\`action:fault\ntype: offline\n\`\`\``,
              created_at: new Date().toISOString(),
            };
            setConversation((prev) => (prev ? { ...prev, messages: [...prev.messages, noteMsg] } : prev));
          }}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/50 whitespace-nowrap cursor-pointer transition-colors"
          title="Simulate network disconnection"
        >
          <WifiOff className="w-3 h-3 text-rose-400" />
          <span>⚡ Disconnect</span>
        </button>

        <button
          onClick={() => {
            setActiveNav('ide');
            setIsTerminalOpen(true);
            setActiveTerminalTab('terminal');
            runTerminalCommand('pytest');
          }}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-800/50 whitespace-nowrap cursor-pointer transition-colors"
          title="Run pytest verification test suite"
        >
          <Play className="w-3 h-3 text-emerald-400 fill-emerald-400" />
          <span>🧪 Pytest</span>
        </button>

        <button
          onClick={() => {
            executeAgentAction('start_debugging');
          }}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-purple-950/40 hover:bg-purple-900/60 text-purple-300 border border-purple-800/50 whitespace-nowrap cursor-pointer transition-colors"
          title="Start debugger session"
        >
          <Bug className="w-3 h-3 text-purple-400" />
          <span>🐞 Debugger</span>
        </button>

        <button
          onClick={() => {
            handleSendMessage('Inspect the active testing target URL and recommend automated Playwright test cases and chaos scenarios.');
          }}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-950/40 hover:bg-sky-900/60 text-sky-300 border border-sky-800/50 whitespace-nowrap cursor-pointer transition-colors"
          title="Ask Gemini to inspect target URL"
        >
          <Globe className="w-3 h-3 text-sky-400" />
          <span>🌐 Test Target</span>
        </button>
      </div>

      {/* Bottom Input Area */}
      <div className="p-4 border-t border-slate-800/80 bg-[#0e1420]/80 shrink-0">
        <ChatInput
          onSendMessage={handleSendMessage}
          onStopGeneration={handleStopGeneration}
          isStreaming={isStreaming}
        />
      </div>
    </div>
  );
};
