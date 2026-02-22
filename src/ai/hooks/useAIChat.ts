import { useState, useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AIService } from '../services/aiService';
import type { AIMode, AIMessage } from '@/types/domain';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: unknown[];
}

export function useAIChat(mode: AIMode) {
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [budgetExceeded, setBudgetExceeded] = useState(false);

  const sendMessage = useMutation({
    mutationFn: async (text: string) => {
      setMessages(prev => [...prev, { role: 'user', content: text }]);
      return AIService.chat({ message: text, sessionId, mode });
    },
    onSuccess: (data) => {
      setSessionId(data.sessionId);
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: data.message,
          toolCalls: data.toolCalls,
        },
      ]);
    },
    onError: (e: unknown) => {
      const err = e as { response?: { status?: number; data?: { error?: string } } };
      if (err?.response?.status === 402) {
        setBudgetExceeded(true);
        setMessages(prev => [
          ...prev,
          { role: 'assistant', content: '⚠️ Monthly AI budget exceeded. Contact your administrator.' },
        ]);
      } else {
        setMessages(prev => [
          ...prev,
          { role: 'assistant', content: '❌ An error occurred. Please try again.' },
        ]);
      }
    },
  });

  const clearSession = useCallback(() => {
    setSessionId(undefined);
    setMessages([]);
    setBudgetExceeded(false);
  }, []);

  return {
    messages,
    sessionId,
    budgetExceeded,
    send: sendMessage.mutate,
    isLoading: sendMessage.isPending,
    clearSession,
  };
}

export function useAISessions() {
  return useQuery({
    queryKey: ['ai', 'sessions'],
    queryFn: () => AIService.getSessions(),
    staleTime: 30_000,
  });
}
