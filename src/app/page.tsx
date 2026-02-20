'use client';

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Square, RotateCcw, Code2, Sparkles, ChevronDown, Shield, Clock } from 'lucide-react';
import { useLoop } from '@/lib/use-loop';
import { CodeEditor } from '@/components/code-editor';
import { PassCard } from '@/components/pass-card';
import { ConvergenceHeader } from '@/components/convergence-header';
import type { InputMode } from '@/types/loop';

const SAMPLE_CODE = `function mergeSort(arr: number[]): number[] {
  if (arr.length <= 1) return arr;
  const mid = Math.floor(arr.length / 2);
  const left = mergeSort(arr.slice(0, mid));
  const right = mergeSort(arr.slice(mid));
  return merge(left, right);
}

function merge(a: number[], b: number[]): number[] {
  const result: number[] = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] < b[j]) result.push(a[i++]);
    else result.push(b[j++]);
  }
  return result;
}`;

const SAMPLE_TASK = 'Write a rate limiter using a sliding window algorithm with configurable window size and max requests.';

export default function Home() {
  const { state, isRunning, startLoop, stopLoop, reset } = useLoop();
  const [mode, setMode] = useState<InputMode>('verify');
  const [code, setCode] = useState(SAMPLE_CODE);
  const [task, setTask] = useState(SAMPLE_TASK);
  const [language, setLanguage] = useState('typescript');
  const [maxPasses, setMaxPasses] = useState(5);
  const timelineEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest pass card
  useEffect(() => {
    if (state.passes.length > 0) {
      timelineEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [state.passes.length]);

  const handleRun = () => {
    const input = mode === 'verify' ? code : task;
    if (!input.trim()) return;
    startLoop(mode, input, language, maxPasses);
  };

  const handleReset = () => {
    reset();
    setCode(SAMPLE_CODE);
    setTask(SAMPLE_TASK);
  };

  const isIdle = state.phase === 'idle';
  const isComplete = state.phase === 'complete';
  const latestPass = state.passes[state.passes.length - 1];
  const finalScore = latestPass?.score ?? 0;
  const totalDuration = state.passes.reduce((sum, p) => sum + p.durationMs, 0);

  return (
    <div className="min-h-screen bg-grid noise relative">
      {/* Header bar */}
      <header className="sticky top-0 z-50 border-b border-slate-800/50 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-teal-400" />
            <h1 className="font-display text-lg font-semibold tracking-tight text-white">
              Assay Loop
            </h1>
            <span className="text-xs text-slate-500 hidden sm:inline">
              Verification convergence visualizer
            </span>
          </div>
          <a
            href="https://tryassay.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-slate-500 hover:text-teal-400 transition-colors"
          >
            tryassay.ai
          </a>
        </div>
        <ConvergenceHeader state={state} />
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 relative z-10">
        {/* Input section */}
        <AnimatePresence mode="wait">
          {(isIdle || isComplete) && (
            <motion.div
              key="input-section"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.3 }}
            >
              {/* Tab bar */}
              <div className="flex items-center gap-1 mb-4 bg-slate-900/60 rounded-lg p-1 w-fit">
                <button
                  onClick={() => setMode('verify')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                    mode === 'verify'
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Code2 className="w-4 h-4" />
                  Verify Code
                </button>
                <button
                  onClick={() => setMode('generate')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                    mode === 'generate'
                      ? 'bg-slate-800 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  Generate from Task
                </button>
              </div>

              {/* Code editor or task textarea */}
              {mode === 'verify' ? (
                <CodeEditor
                  value={code}
                  onChange={setCode}
                  language={language}
                  height="320px"
                />
              ) : (
                <textarea
                  value={task}
                  onChange={e => setTask(e.target.value)}
                  placeholder="Describe the code you want to generate..."
                  className="w-full h-40 bg-slate-900/80 border border-slate-700/50 rounded-lg px-4 py-3 text-sm text-slate-200 placeholder-slate-500 resize-none focus:outline-none focus:border-teal-500/50 focus:ring-1 focus:ring-teal-500/20 font-mono"
                />
              )}

              {/* Controls row */}
              <div className="flex items-center gap-3 mt-4">
                {/* Language selector */}
                <div className="relative">
                  <select
                    value={language}
                    onChange={e => setLanguage(e.target.value)}
                    className="appearance-none bg-slate-900/80 border border-slate-700/50 rounded-lg px-3 py-2.5 pr-8 text-sm text-slate-300 focus:outline-none focus:border-teal-500/50 cursor-pointer"
                  >
                    <option value="typescript">TypeScript</option>
                    <option value="python">Python</option>
                    <option value="javascript">JavaScript</option>
                    <option value="go">Go</option>
                    <option value="rust">Rust</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {/* Max passes selector */}
                <div className="relative">
                  <select
                    value={maxPasses}
                    onChange={e => setMaxPasses(Number(e.target.value))}
                    className="appearance-none bg-slate-900/80 border border-slate-700/50 rounded-lg px-3 py-2.5 pr-8 text-sm text-slate-300 focus:outline-none focus:border-teal-500/50 cursor-pointer"
                  >
                    <option value={3}>Max 3 passes</option>
                    <option value={5}>Max 5 passes</option>
                    <option value={7}>Max 7 passes</option>
                    <option value={10}>Max 10 passes</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {/* Spacer */}
                <div className="flex-1" />

                {/* Run button */}
                <button
                  onClick={handleRun}
                  disabled={isRunning}
                  className="flex items-center gap-2 px-6 py-2.5 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-all shadow-lg shadow-teal-600/20 hover:shadow-teal-500/30"
                >
                  <Play className="w-4 h-4" />
                  Run Loop
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Running state: show current code read-only */}
        {isRunning && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">
                Current Code
              </span>
              <button
                onClick={stopLoop}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-400 hover:text-red-300 border border-red-500/20 hover:border-red-500/40 rounded-md transition-all"
              >
                <Square className="w-3 h-3" />
                Stop
              </button>
            </div>
            <CodeEditor
              value={state.currentCode}
              language={language}
              readOnly
              height="200px"
            />
          </motion.div>
        )}

        {/* Iteration Timeline */}
        {state.passes.length > 0 && (
          <div className="mt-8">
            <h2 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-4">
              Iteration Timeline
            </h2>

            <div className="relative">
              {/* Vertical connector line */}
              {state.passes.length > 1 && (
                <div
                  className="absolute left-6 top-0 bottom-0 w-px border-l border-dashed border-slate-700/50"
                  style={{ top: '2.5rem', bottom: '2.5rem' }}
                />
              )}

              <div className="space-y-4 relative">
                {state.passes.map((passResult, index) => {
                  const isLatest = index === state.passes.length - 1;
                  const isFixing = isLatest && state.phase === 'fixing';

                  return (
                    <div key={passResult.pass} className="relative pl-0">
                      <PassCard
                        result={passResult}
                        isLatest={isLatest}
                        isFixing={isFixing}
                      />
                    </div>
                  );
                })}

                {/* Active phase indicators */}
                {isRunning && state.phase === 'verifying' && state.passes.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-teal-500/20 bg-slate-900/60 p-5 animate-pulse-teal"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-teal-400 animate-dot-pulse" />
                      <span className="text-sm text-teal-400">
                        Verifying pass {state.currentPass}...
                      </span>
                    </div>
                  </motion.div>
                )}

                {isRunning && state.phase === 'generating' && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-amber-500/20 bg-slate-900/60 p-5 animate-pulse-amber"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-amber-400 animate-dot-pulse" />
                      <span className="text-sm text-amber-400">
                        Generating code from task description...
                      </span>
                    </div>
                  </motion.div>
                )}
              </div>

              <div ref={timelineEndRef} />
            </div>
          </div>
        )}

        {/* Generating indicator when no passes yet */}
        {isRunning && state.phase === 'generating' && state.passes.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 rounded-xl border border-amber-500/20 bg-slate-900/60 p-5 animate-pulse-amber"
          >
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-amber-400 animate-dot-pulse" />
              <span className="text-sm text-amber-400">
                Generating code from task description...
              </span>
            </div>
          </motion.div>
        )}

        {/* Verifying indicator before first pass completes */}
        {isRunning && state.phase === 'verifying' && state.passes.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 rounded-xl border border-teal-500/20 bg-slate-900/60 p-5 animate-pulse-teal"
          >
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-teal-400 animate-dot-pulse" />
              <span className="text-sm text-teal-400">
                Extracting and verifying claims (pass {state.currentPass})...
              </span>
            </div>
          </motion.div>
        )}

        {/* Completion summary */}
        <AnimatePresence>
          {isComplete && !state.error && (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-8"
            >
              <div className={`rounded-xl border p-6 ${
                finalScore === 100
                  ? 'border-emerald-500/30 bg-emerald-950/20 glow-green'
                  : 'border-slate-700/50 bg-slate-900/60'
              }`}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {finalScore === 100 ? 'Converged' : 'Loop Complete'}
                  </h3>
                  <span className={`text-2xl font-mono font-bold ${
                    finalScore === 100 ? 'text-emerald-400' : finalScore >= 70 ? 'text-amber-400' : 'text-red-400'
                  }`}>
                    {finalScore}%
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-4 mb-5">
                  <div className="text-center">
                    <div className="text-2xl font-mono font-bold text-white">
                      {state.passes.length}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Passes</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-mono font-bold text-white">
                      {latestPass?.passed ?? 0}/{latestPass?.total ?? 0}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Claims Passed</div>
                  </div>
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Clock className="w-4 h-4 text-slate-500" />
                      <span className="text-2xl font-mono font-bold text-white">
                        {(totalDuration / 1000).toFixed(1)}s
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Total Time</div>
                  </div>
                </div>

                {/* Score trajectory */}
                {state.passes.length > 1 && (
                  <div className="mb-5">
                    <div className="text-xs text-slate-500 mb-2">Score trajectory</div>
                    <div className="flex items-end gap-1 h-12">
                      {state.passes.map((p, i) => (
                        <motion.div
                          key={i}
                          initial={{ height: 0 }}
                          animate={{ height: `${p.score}%` }}
                          transition={{ duration: 0.5, delay: i * 0.1 }}
                          className={`flex-1 rounded-sm ${
                            p.score === 100 ? 'bg-emerald-500' : p.score >= 70 ? 'bg-amber-500' : 'bg-red-500'
                          }`}
                          title={`Pass ${p.pass}: ${p.score}%`}
                        />
                      ))}
                    </div>
                    <div className="flex gap-1 mt-1">
                      {state.passes.map((p, i) => (
                        <div key={i} className="flex-1 text-center text-[10px] text-slate-600 font-mono">
                          {p.score}%
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Final code viewer */}
                <div className="mb-4">
                  <div className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-2">
                    Final Code
                  </div>
                  <CodeEditor
                    value={state.currentCode}
                    language={language}
                    readOnly
                    height="240px"
                  />
                </div>

                {/* Reset button */}
                <button
                  onClick={handleReset}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-slate-400 hover:text-white border border-slate-700/50 hover:border-slate-600 rounded-lg transition-all mx-auto"
                >
                  <RotateCcw className="w-4 h-4" />
                  Start Over
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error state */}
        <AnimatePresence>
          {isComplete && state.error && (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-8 rounded-xl border border-red-500/30 bg-red-950/20 p-6 glow-red"
            >
              <h3 className="font-display text-lg font-semibold text-red-400 mb-2">
                Loop Error
              </h3>
              <p className="text-sm text-slate-300 font-mono mb-4">
                {state.error}
              </p>
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2 text-sm text-slate-400 hover:text-white border border-slate-700/50 hover:border-slate-600 rounded-lg transition-all"
              >
                <RotateCcw className="w-4 h-4" />
                Try Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Empty state */}
        {isIdle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-12 text-center"
          >
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Paste code or describe a task. Assay extracts every implicit claim,
              verifies each one, fixes failures, and re-verifies until convergence.
            </p>
          </motion.div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/50 mt-auto relative z-10">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between text-xs text-slate-600">
          <span>Assay &mdash; AI verification infrastructure</span>
          <a
            href="https://tryassay.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-teal-400 transition-colors"
          >
            tryassay.ai
          </a>
        </div>
      </footer>
    </div>
  );
}
