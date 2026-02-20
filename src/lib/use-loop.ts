'use client';

import { useState, useCallback, useRef } from 'react';
import type {
  LoopState,
  LoopSSEEvent,
  InputMode,
} from '@/types/loop';

const initialState: LoopState = {
  phase: 'idle',
  currentPass: 0,
  maxPasses: 5,
  passes: [],
  currentCode: '',
  initialCode: '',
  error: null,
};

export function useLoop() {
  const [state, setState] = useState<LoopState>(initialState);
  const [isRunning, setIsRunning] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const startLoop = useCallback(async (
    mode: InputMode,
    input: string,
    language: string,
    maxPasses = 5,
  ) => {
    setState({
      phase: mode === 'generate' ? 'generating' : 'verifying',
      currentPass: 0,
      maxPasses,
      passes: [],
      currentCode: mode === 'verify' ? input : '',
      initialCode: mode === 'verify' ? input : '',
      error: null,
    });
    setIsRunning(true);

    const abort = new AbortController();
    abortRef.current = abort;

    try {
      const body = mode === 'verify'
        ? { mode, code: input, language, maxPasses }
        : { mode, task: input, language, maxPasses };

      const response = await fetch('/api/iterate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: abort.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`Request failed: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') continue;

          try {
            const event: LoopSSEEvent = JSON.parse(data);
            handleEvent(event, setState);
          } catch {
            // Skip malformed events
          }
        }
      }
    } catch (error: unknown) {
      if (error instanceof Error && error.name !== 'AbortError') {
        setState(prev => ({
          ...prev,
          phase: 'complete',
          error: error.message,
        }));
      }
    } finally {
      setIsRunning(false);
    }
  }, []);

  const stopLoop = useCallback(() => {
    abortRef.current?.abort();
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setState(initialState);
  }, []);

  return { state, isRunning, startLoop, stopLoop, reset };
}

function handleEvent(
  event: LoopSSEEvent,
  setState: React.Dispatch<React.SetStateAction<LoopState>>
) {
  switch (event.type) {
    case 'generation_start':
      setState(prev => ({ ...prev, phase: 'generating' }));
      break;

    case 'generation_done':
      setState(prev => ({
        ...prev,
        currentCode: event.code,
        initialCode: event.code,
      }));
      break;

    case 'pass_start':
      setState(prev => ({
        ...prev,
        phase: 'verifying',
        currentPass: event.pass,
        currentCode: event.code,
      }));
      break;

    case 'pass_complete':
      setState(prev => ({
        ...prev,
        passes: [...prev.passes, event.result],
      }));
      break;

    case 'fix_start':
      setState(prev => ({ ...prev, phase: 'fixing' }));
      break;

    case 'fix_complete':
      setState(prev => ({
        ...prev,
        currentCode: event.newCode,
      }));
      break;

    case 'done':
      setState(prev => ({
        ...prev,
        phase: 'complete',
        currentCode: event.finalCode,
      }));
      break;

    case 'error':
      setState(prev => ({
        ...prev,
        phase: 'complete',
        error: event.message,
      }));
      break;
  }
}
