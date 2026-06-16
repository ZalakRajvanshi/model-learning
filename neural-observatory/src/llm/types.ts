export type TokenInfo = {
  id: number
  text: string
  /** index in the full token sequence (prompt + generated) */
  position: number
  /** 'prompt' for user-supplied tokens, 'generated' for streamed model output */
  kind: 'prompt' | 'generated'
}

export type ProbCandidate = {
  id: number
  text: string
  prob: number
}

/** A snapshot of the probability competition at a single generation step. */
export type ProbStep = {
  position: number
  /** top-K candidates (sorted desc), before sampling */
  candidates: ProbCandidate[]
  /** which one was actually picked */
  picked: ProbCandidate
}

/* ---- Worker messages ---- */

export type WorkerInbound =
  | { type: 'load'; model?: string }
  | { type: 'generate'; prompt: string; maxNewTokens?: number; topK?: number }
  | { type: 'cancel' }

export type WorkerOutbound =
  | { type: 'status'; phase: 'idle' | 'loading' | 'ready' | 'generating' | 'error'; message?: string; progress?: number }
  | { type: 'model-info'; modelId: string; layerCount?: number; vocabSize?: number }
  | { type: 'prompt-tokens'; tokens: TokenInfo[] }
  | { type: 'step'; probStep: ProbStep; token: TokenInfo }
  | { type: 'done'; fullText: string }
  | { type: 'error'; message: string }
