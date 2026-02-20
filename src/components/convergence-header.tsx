'use client';

import { useState, useEffect } from 'react';
import { ProgressRing } from './progress-ring';
import type { LoopState } from '@/types/loop';

interface ConvergenceHeaderProps {
  state: LoopState;
}

export function ConvergenceHeader({ state }: ConvergenceHeaderProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (state.phase !== 'generating') {
      setElapsedMs(0);
      return;
    }
    const start = Date.now();
    const interval = setInterval(() => setElapsedMs(Date.now() - start), 100);
    return () => clearInterval(interval);
  }, [state.phase]);

  if (state.phase === 'idle') return null;

  const latestPass = state.passes[state.passes.length - 1];
  const score = latestPass?.score ?? 0;
  const passed = latestPass?.passed ?? 0;
  const total = latestPass?.total ?? 0;

  const phaseLabel = {
    generating: 'Generating code...',
    verifying: `Verifying pass ${state.currentPass}...`,
    fixing: 'Fixing failed claims...',
    complete: score === 100 ? 'Converged' : `Completed (${state.passes.length} passes)`,
  }[state.phase] || '';

  return (
    <div className="flex items-center gap-4 px-4 py-3 bg-slate-900/60 border-b border-slate-800/50 backdrop-blur-sm">
      <ProgressRing score={score} size={40} strokeWidth={3} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-white">
          {phaseLabel}
        </div>
        {state.phase === 'generating' ? (
          <div className="text-xs text-amber-400/60 tabular-nums font-mono">
            Elapsed: {Math.floor(elapsedMs / 1000)}s
          </div>
        ) : total > 0 ? (
          <div className="text-xs text-slate-400">
            Pass {state.passes.length} of {state.maxPasses} &middot; {passed}/{total} claims &middot; {score}% verified
          </div>
        ) : null}
      </div>
    </div>
  );
}
