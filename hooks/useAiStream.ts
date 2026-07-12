import { useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from './api';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function useAiStream() {
  const [response, setResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const ask = useCallback(async (messages: ChatMessage[]) => {
    setIsLoading(true);
    setResponse('');

    try {
      const token = await AsyncStorage.getItem('auth_token');
      
      const res = await fetch(`${API_BASE_URL}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ messages })
      });

      if (!res.ok) {
        throw new Error(`API error: ${res.statusText}`);
      }

      // Read stream chunks
      const reader = res.body?.getReader();
      if (!reader) {
        // Fallback for environments where getReader is not supported
        const text = await res.text();
        // Parse data: {...} blocks if it's SSE format
        const lines = text.split('\n').filter(l => l.startsWith('data: '));
        let fullText = '';
        for (const line of lines) {
          const data = line.slice(6);
          if (data === '[DONE]') break;
          try {
            const parsed = JSON.parse(data);
            fullText += parsed.text || '';
          } catch (e) {}
        }
        setResponse(fullText);
        setIsLoading(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;

        const lines = buffer.split('\n');
        // Save the last line if it's incomplete
        buffer = lines.pop() || '';

        for (const line of lines) {
          const cleanLine = line.trim();
          if (cleanLine.startsWith('data: ')) {
            const data = cleanLine.slice(6);
            if (data === '[DONE]') {
              break;
            }
            try {
              const parsed = JSON.parse(data);
              if (parsed.text) {
                setResponse(prev => prev + parsed.text);
              }
            } catch (e) {
              // Ignore parse errors on partial frames
            }
          }
        }
      }

      // Flush remainder
      if (buffer.startsWith('data: ')) {
        const data = buffer.slice(6);
        if (data !== '[DONE]') {
          try {
            const parsed = JSON.parse(data);
            if (parsed.text) {
              setResponse(prev => prev + parsed.text);
            }
          } catch (e) {}
        }
      }

    } catch (error) {
      console.error('Error in useAiStream:', error);
      setResponse(prev => prev + '\n[Error: Connection interrupted. Please check server status]');
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { response, isLoading, ask, setResponse };
}
