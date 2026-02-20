import Anthropic from '@anthropic-ai/sdk';
import type {
  LoopRequest,
  LoopSSEEvent,
  PassResult,
  Claim,
  ClaimVerification,
  Remediation,
} from '@/types/loop';

const ASSAY_API_URL = process.env.ASSAY_API_URL || 'https://api.trylucid.dev';
const ASSAY_API_KEY = process.env.ASSAY_API_KEY || '';
const FORWARD_TIMEOUT_MS = 180_000;
const REVERSE_TIMEOUT_MS = 180_000;

interface LoopCallbacks {
  emit: (event: LoopSSEEvent) => void;
}

function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

export async function runLoop(request: LoopRequest, callbacks: LoopCallbacks): Promise<void> {
  const maxPasses = request.maxPasses || 5;
  let currentCode: string;

  // If generate mode, run reverse pipeline first
  if (request.mode === 'generate') {
    callbacks.emit({ type: 'generation_start' });
    currentCode = await generateCode(request.task!, request.language);
    callbacks.emit({ type: 'generation_done', code: currentCode });
  } else {
    currentCode = request.code!;
  }

  const passes: PassResult[] = [];

  for (let pass = 1; pass <= maxPasses; pass++) {
    callbacks.emit({ type: 'pass_start', pass, code: currentCode });

    // Forward verify
    const startTime = Date.now();
    const forwardResult = await forwardVerify(currentCode, request.language);
    const durationMs = Date.now() - startTime;

    // Stream individual claims and verifications
    for (const claim of forwardResult.claims) {
      callbacks.emit({ type: 'claim_extracted', pass, claim });
    }
    for (const v of forwardResult.verifications) {
      callbacks.emit({ type: 'claim_verified', pass, verification: v });
    }

    const passed = forwardResult.verifications.filter(v => v.verdict === 'PASS').length;
    const failed = forwardResult.verifications.filter(v => v.verdict === 'FAIL').length;
    const partial = forwardResult.verifications.filter(v => v.verdict === 'PARTIAL').length;
    const total = forwardResult.verifications.length;
    const score = total > 0 ? Math.round((passed / total) * 100) : 0;

    const passResult: PassResult = {
      pass,
      code: currentCode,
      claims: forwardResult.claims,
      verifications: forwardResult.verifications,
      remediations: forwardResult.remediations,
      passed,
      failed,
      partial,
      total,
      score,
      durationMs,
    };

    passes.push(passResult);
    callbacks.emit({ type: 'pass_complete', pass, result: passResult });

    // If 100% or no failures, we're done
    if (failed === 0 && partial === 0) {
      break;
    }

    // If not last pass, fix the code
    if (pass < maxPasses) {
      callbacks.emit({ type: 'fix_start', pass, failedCount: failed + partial });

      const failedClaims = forwardResult.verifications
        .filter(v => v.verdict === 'FAIL' || v.verdict === 'PARTIAL')
        .map(v => {
          const claim = forwardResult.claims.find(c => c.id === v.claimId);
          const remediation = forwardResult.remediations.find(r => r.claimId === v.claimId);
          return {
            claim: claim?.description || v.claimId,
            verdict: v.verdict,
            reasoning: v.reasoning,
            fix: remediation?.codeGuidance || remediation?.description || '',
          };
        });

      currentCode = await fixCode(currentCode, request.language, failedClaims);
      callbacks.emit({ type: 'fix_complete', pass, newCode: currentCode });
    }
  }

  callbacks.emit({ type: 'done', passes, finalCode: currentCode });
}

// ── Assay API calls ──────────────────────────────────────────

interface ForwardResult {
  claims: Claim[];
  verifications: ClaimVerification[];
  remediations: Remediation[];
}

async function forwardVerify(code: string, language: string): Promise<ForwardResult> {
  const response = await fetchWithTimeout(`${ASSAY_API_URL}/api/v1/forward`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ASSAY_API_KEY}`,
    },
    body: JSON.stringify({ code, language }),
  }, FORWARD_TIMEOUT_MS);

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Forward API failed (${response.status}): ${text}`);
  }

  const result = await response.json();

  return {
    claims: result.claims?.items || [],
    verifications: result.verification?.items || [],
    remediations: result.remediation?.items || [],
  };
}

async function generateCode(task: string, language: string): Promise<string> {
  const response = await fetchWithTimeout(`${ASSAY_API_URL}/api/v1/reverse`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ASSAY_API_KEY}`,
    },
    body: JSON.stringify({ task, language }),
  }, REVERSE_TIMEOUT_MS);

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Reverse API failed (${response.status}): ${text}`);
  }

  const result = await response.json();
  return result.code || '';
}

// ── Fix code using Claude ────────────────────────────────────

interface FailedClaim {
  claim: string;
  verdict: string;
  reasoning: string;
  fix: string;
}

async function fixCode(
  code: string,
  language: string,
  failedClaims: FailedClaim[]
): Promise<string> {
  const anthropic = new Anthropic();

  const failureList = failedClaims.map((f, i) =>
    `${i + 1}. [${f.verdict}] ${f.claim}\n   Reason: ${f.reasoning}${f.fix ? `\n   Suggested fix: ${f.fix}` : ''}`
  ).join('\n\n');

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 8192,
    messages: [{
      role: 'user',
      content: `Here is ${language} code that failed verification on these claims:

FAILED CLAIMS:
${failureList}

CURRENT CODE:
${code}

Rewrite the code to fix ALL the failed claims. Keep the same structure and API, but fix the specific issues identified. Return ONLY the corrected code, no explanations or markdown fences.`,
    }],
  });

  const text = response.content
    .filter(b => b.type === 'text')
    .map(b => {
      if (b.type === 'text') return b.text;
      return '';
    })
    .join('');

  // Strip markdown fences if present
  const trimmed = text.trim();
  const fenceRegex = /^```\w*\n?([\s\S]*?)\n?```$/;
  const match = trimmed.match(fenceRegex);
  return match ? match[1].trim() : trimmed;
}
