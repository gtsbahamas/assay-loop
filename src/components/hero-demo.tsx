'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, ArrowDown, RotateCcw } from 'lucide-react';

// ── Demo data (based on actual SQL injection test results) ───

const DEMO_CLAIMS = [
  { text: 'SQL injection via string concatenation', fail: true },
  { text: 'Plaintext password storage', fail: true },
  { text: 'Predictable token generation (Base64)', fail: true },
  { text: 'No input validation on request body', fail: true },
  { text: 'Missing auth on profile endpoint', fail: true },
  { text: 'No error handling in DB operations', fail: true },
  { text: 'Sensitive user data exposed in response', fail: true },
  { text: 'Express JSON middleware configured', fail: false },
  { text: 'Appropriate HTTP status codes', fail: false },
  { text: 'Registration creates DB record', fail: false },
];

const CODE_LINES = [
  { text: "const query = `SELECT * FROM users", danger: false },
  { text: "  WHERE username = '${username}'", danger: true },
  { text: "  AND password = '${password}'`;", danger: true },
  { text: "", danger: false },
  { text: "const token = Buffer.from(", danger: false },
  { text: "  username + ':' + Date.now()", danger: true },
  { text: ").toString('base64');", danger: false },
  { text: "", danger: false },
  { text: "res.json({ token, user });", danger: true },
];

const FAIL_COUNT = DEMO_CLAIMS.filter(c => c.fail).length;

// ── Component ────────────────────────────────────────────────

interface HeroDemoProps {
  onTryIt: () => void;
}

export function HeroDemo({ onTryIt }: HeroDemoProps) {
  const [playCount, setPlayCount] = useState(0);
  const [phase, setPhase] = useState(0);
  const [claimCount, setClaimCount] = useState(0);
  const [score, setScore] = useState(0);

  // Animation phases:
  // 0: nothing  1: code visible  2: extracting...
  // 3: claims appearing  4: score 30%  5: fixing...
  // 6: score 100%  7: converged + CTA

  useEffect(() => {
    setPhase(0);
    setClaimCount(0);
    setScore(0);

    const t: ReturnType<typeof setTimeout>[] = [];

    t.push(setTimeout(() => setPhase(1), 400));
    t.push(setTimeout(() => setPhase(2), 1400));
    t.push(setTimeout(() => setPhase(3), 2200));

    DEMO_CLAIMS.forEach((_, i) => {
      t.push(setTimeout(() => setClaimCount(i + 1), 2200 + i * 180));
    });

    t.push(setTimeout(() => { setPhase(4); setScore(30); }, 4600));
    t.push(setTimeout(() => setPhase(5), 6000));
    t.push(setTimeout(() => { setPhase(6); setScore(100); }, 7800));
    t.push(setTimeout(() => setPhase(7), 9200));

    return () => t.forEach(clearTimeout);
  }, [playCount]);

  const showDanger = phase >= 3 && phase < 6;
  const showFixed = phase >= 6;

  return (
    <div>
      <div className="grid md:grid-cols-2 gap-4 md:gap-6">
        {/* Left: Code snippet */}
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: phase >= 1 ? 1 : 0, x: phase >= 1 ? 0 : -12 }}
          transition={{ duration: 0.4 }}
        >
          <div className="text-[11px] font-mono text-slate-600 uppercase tracking-wider mb-2">
            Input
          </div>
          <div className="rounded-lg border border-slate-700/50 bg-slate-950/80 p-4 font-mono text-[13px] leading-relaxed overflow-x-auto">
            {CODE_LINES.map((line, i) => (
              <div
                key={i}
                className={`transition-all duration-500 ${
                  showDanger && line.danger
                    ? 'border-l-2 border-red-500/60 bg-red-500/[0.06] pl-3 -ml-1 text-red-300/90'
                    : showFixed && line.danger
                    ? 'border-l-2 border-emerald-500/60 bg-emerald-500/[0.06] pl-3 -ml-1 text-emerald-300/90'
                    : 'text-slate-400'
                }`}
              >
                {line.text || '\u00A0'}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right: Verification results */}
        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: phase >= 2 ? 1 : 0, x: phase >= 2 ? 0 : 12 }}
          transition={{ duration: 0.4 }}
        >
          <div className="text-[11px] font-mono text-slate-600 uppercase tracking-wider mb-2">
            Verification
          </div>
          <div className={`rounded-lg border bg-slate-900/60 p-4 min-h-[260px] transition-all duration-700 ${
            phase >= 7
              ? 'border-emerald-500/30 glow-green'
              : phase >= 4 && phase < 6
              ? 'border-red-500/20'
              : 'border-slate-700/50'
          }`}>
            {/* Extracting indicator */}
            <AnimatePresence>
              {phase === 2 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 text-xs text-teal-400 mb-2"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-dot-pulse" />
                  Extracting claims...
                </motion.div>
              )}
            </AnimatePresence>

            {/* Claims list */}
            {phase >= 3 && (
              <div className="space-y-1">
                {DEMO_CLAIMS.slice(0, claimCount).map((claim, i) => {
                  const fixed = phase >= 6;
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.15 }}
                      className={`flex items-start gap-2 text-xs transition-colors duration-500 ${
                        fixed || !claim.fail ? 'text-emerald-400/80' : 'text-red-400/80'
                      }`}
                    >
                      {fixed || !claim.fail ? (
                        <Check className="w-3.5 h-3.5 mt-px shrink-0" />
                      ) : (
                        <X className="w-3.5 h-3.5 mt-px shrink-0" />
                      )}
                      <span>{claim.text}</span>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* Score bar */}
            <AnimatePresence>
              {phase >= 4 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-4 pt-3 border-t border-slate-800"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] text-slate-500 font-mono">
                      {phase >= 6 ? 'Pass 2' : 'Pass 1'}
                    </span>
                    <motion.span
                      key={score}
                      initial={{ scale: 1.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 180, damping: 12 }}
                      className={`text-xl font-mono font-bold ${
                        score === 100 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {score}%
                    </motion.span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full transition-colors duration-500 ${
                        score === 100 ? 'bg-emerald-500' : 'bg-red-500'
                      }`}
                      initial={{ width: '0%' }}
                      animate={{ width: `${score}%` }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Fixing indicator */}
            <AnimatePresence>
              {phase === 5 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-2 text-xs text-amber-400 mt-3"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-dot-pulse" />
                  Fixing {FAIL_COUNT} failed claims...
                </motion.div>
              )}
            </AnimatePresence>

            {/* Converged badge */}
            <AnimatePresence>
              {phase >= 7 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center justify-center gap-2 text-sm font-semibold text-emerald-400 mt-4"
                >
                  <Check className="w-4 h-4" />
                  Converged
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>

      {/* Stats + CTA */}
      <AnimatePresence>
        {phase >= 7 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="mt-8 text-center"
          >
            <div className="flex items-center justify-center gap-4 md:gap-6 mb-6 text-sm text-slate-400 flex-wrap">
              <span>
                <strong className="text-white font-mono">{DEMO_CLAIMS.length}</strong> claims extracted
              </span>
              <span className="text-slate-700 hidden sm:inline">&middot;</span>
              <span>
                <strong className="text-red-400 font-mono">{FAIL_COUNT}</strong> failures caught
              </span>
              <span className="text-slate-700 hidden sm:inline">&middot;</span>
              <span>
                <strong className="text-emerald-400 font-mono">100%</strong> after 2 passes
              </span>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={onTryIt}
                className="inline-flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium rounded-lg transition-all shadow-lg shadow-teal-600/20 hover:shadow-teal-500/30"
              >
                Try with your own code
                <ArrowDown className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPlayCount(c => c + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-3 text-xs text-slate-500 hover:text-slate-300 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Replay
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
