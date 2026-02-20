// ── Input Types ──────────────────────────────────────────────

export type InputMode = 'verify' | 'generate';

export interface LoopRequest {
  mode: InputMode;
  code?: string;        // verify mode
  task?: string;        // generate mode
  language: string;
  maxPasses?: number;   // default 5
}

// ── Claim Types (mirrors Assay API) ──────────────────────────

export interface Claim {
  id: string;
  description: string;
  category: string;
  severity: string;
  assertion: string;
}

export interface ClaimVerification {
  claimId: string;
  verdict: 'PASS' | 'PARTIAL' | 'FAIL' | 'N/A';
  reasoning: string;
  evidence?: string;
}

export interface Remediation {
  claimId: string;
  title: string;
  description: string;
  action: 'add' | 'modify' | 'remove';
  severity: string;
  codeGuidance: string;
}

// ── Pass Result ──────────────────────────────────────────────

export interface PassResult {
  pass: number;
  code: string;
  claims: Claim[];
  verifications: ClaimVerification[];
  remediations: Remediation[];
  passed: number;
  failed: number;
  partial: number;
  total: number;
  score: number;           // 0-100
  durationMs: number;
}

// ── Loop State ───────────────────────────────────────────────

export type LoopPhase =
  | 'idle'
  | 'generating'          // reverse pipeline (generate mode only)
  | 'verifying'           // forward verify in progress
  | 'fixing'              // Claude fixing failed claims
  | 'complete';           // loop done (100% or max passes)

export interface LoopState {
  phase: LoopPhase;
  currentPass: number;
  maxPasses: number;
  passes: PassResult[];
  currentCode: string;
  initialCode: string;    // for diff comparison
  error: string | null;
}

// ── SSE Events ───────────────────────────────────────────────

export type LoopSSEEvent =
  | { type: 'generation_start' }
  | { type: 'generation_done'; code: string }
  | { type: 'pass_start'; pass: number; code: string }
  | { type: 'claim_extracted'; pass: number; claim: Claim }
  | { type: 'claim_verified'; pass: number; verification: ClaimVerification }
  | { type: 'pass_complete'; pass: number; result: PassResult }
  | { type: 'fix_start'; pass: number; failedCount: number }
  | { type: 'fix_complete'; pass: number; newCode: string }
  | { type: 'done'; passes: PassResult[]; finalCode: string }
  | { type: 'error'; message: string };
