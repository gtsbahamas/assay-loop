'use client';

import { motion } from 'framer-motion';
import { CheckCircle2, XCircle, AlertTriangle, Wrench } from 'lucide-react';
import type { PassResult } from '@/types/loop';

interface PassCardProps {
  result: PassResult;
  isLatest: boolean;
  isFixing: boolean;
}

export function PassCard({ result, isLatest, isFixing }: PassCardProps) {
  const isClean = result.failed === 0 && result.partial === 0;
  const percentage = result.score;

  const barColor = isClean ? 'bg-emerald-500' : percentage >= 70 ? 'bg-amber-500' : 'bg-red-500';
  const glowClass = isClean ? 'glow-green' : isLatest ? 'glow-amber' : '';

  const failedVerifications = result.verifications.filter(
    v => v.verdict === 'FAIL' || v.verdict === 'PARTIAL'
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={`rounded-xl border ${isClean ? 'border-emerald-500/30' : 'border-slate-700/50'} bg-slate-900/80 p-5 ${glowClass}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">
            Pass {result.pass}
          </span>
          {isClean && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full"
            >
              Clean
            </motion.span>
          )}
        </div>
        <span className="text-sm font-mono text-slate-400">
          {result.passed}/{result.total} claims
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-slate-800 rounded-full overflow-hidden mb-4">
        <motion.div
          className={`h-full ${barColor} rounded-full`}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
        />
      </div>

      {/* Failed claims list */}
      {failedVerifications.length > 0 && (
        <div className="space-y-2">
          {failedVerifications.slice(0, 5).map(v => {
            const claim = result.claims.find(c => c.id === v.claimId);
            return (
              <motion.div
                key={v.claimId}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-start gap-2 text-sm"
              >
                {v.verdict === 'FAIL' ? (
                  <XCircle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                )}
                <span className="text-slate-300">
                  {claim?.description || v.claimId}
                </span>
              </motion.div>
            );
          })}
          {failedVerifications.length > 5 && (
            <span className="text-xs text-slate-500 pl-6">
              +{failedVerifications.length - 5} more
            </span>
          )}
        </div>
      )}

      {/* Clean state */}
      {isClean && (
        <div className="flex items-center gap-2 text-emerald-400 text-sm">
          <CheckCircle2 className="w-4 h-4" />
          All claims verified. Code is clean.
        </div>
      )}

      {/* Fixing indicator */}
      {isFixing && !isClean && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center gap-2 text-teal-400 text-sm mt-3 pt-3 border-t border-slate-800"
        >
          <Wrench className="w-4 h-4 animate-pulse" />
          Fixing {result.failed + result.partial} failed claims...
        </motion.div>
      )}
    </motion.div>
  );
}
