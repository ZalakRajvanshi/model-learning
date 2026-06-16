import { useCallback, useEffect, useRef, useState } from 'react'
import type { WorkerInbound, WorkerOutbound, TokenInfo, ProbStep } from './types'

export type LLMStatus =
  | { phase: 'idle' }
  | { phase: 'loading'; message?: string; progress?: number }
  | { phase: 'ready'; message?: string }
  | { phase: 'generating' }
  | { phase: 'error'; message: string }

export type LLMState = {
  status: LLMStatus
  promptTokens: TokenInfo[]
  generatedTokens: TokenInfo[]
  steps: ProbStep[]
  fullText: string
  /** real number of transformer layers in the loaded model */
  layerCount?: number
  vocabSize?: number
}

export function useLLM(autoLoadModel?: string) {
  const workerRef = useRef<Worker | null>(null)
  const [state, setState] = useState<LLMState>({
    status: { phase: 'idle' },
    promptTokens: [],
    generatedTokens: [],
    steps: [],
    fullText: '',
  })

  useEffect(() => {
    let w: Worker
    try {
      w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    } catch (e: any) {
      console.error('[NeuralObservatory] failed to spawn worker', e)
      setState((s) => ({ ...s, status: { phase: 'error', message: `Worker spawn failed: ${e?.message ?? e}` } }))
      return
    }
    workerRef.current = w

    w.onerror = (ev) => {
      console.error('[NeuralObservatory] worker error', ev)
      setState((s) => ({
        ...s,
        status: { phase: 'error', message: ev.message || 'Worker crashed (see DevTools console)' },
      }))
    }
    w.onmessageerror = (ev) => {
      console.error('[NeuralObservatory] worker messageerror', ev)
    }

    w.onmessage = (ev: MessageEvent<WorkerOutbound>) => {
      const msg = ev.data
      console.debug('[NeuralObservatory] msg', msg.type, msg)
      setState((prev) => {
        switch (msg.type) {
          case 'status':
            return {
              ...prev,
              status:
                msg.phase === 'loading'
                  ? { phase: 'loading', message: msg.message, progress: msg.progress }
                  : msg.phase === 'ready'
                    ? { phase: 'ready', message: msg.message }
                    : msg.phase === 'generating'
                      ? { phase: 'generating' }
                      : msg.phase === 'error'
                        ? { phase: 'error', message: msg.message ?? 'Unknown error' }
                        : { phase: 'idle' },
            }
          case 'model-info':
            return { ...prev, layerCount: msg.layerCount, vocabSize: msg.vocabSize }
          case 'prompt-tokens':
            return {
              ...prev,
              promptTokens: msg.tokens,
              generatedTokens: [],
              steps: [],
              fullText: '',
            }
          case 'step':
            return {
              ...prev,
              steps: [...prev.steps, msg.probStep],
              generatedTokens: [...prev.generatedTokens, msg.token],
            }
          case 'done':
            return { ...prev, fullText: msg.fullText }
          case 'error':
            return { ...prev, status: { phase: 'error', message: msg.message } }
        }
        return prev
      })
    }

    // Auto-load model immediately after worker is created.
    // Workers queue messages until their onmessage handler is bound, so this is safe.
    w.postMessage({ type: 'load', model: autoLoadModel } satisfies WorkerInbound)

    return () => {
      w.terminate()
      workerRef.current = null
    }
  }, [autoLoadModel])

  const send = useCallback((msg: WorkerInbound) => {
    if (!workerRef.current) {
      console.warn('[NeuralObservatory] send dropped — worker not ready', msg)
      return
    }
    workerRef.current.postMessage(msg)
  }, [])

  const load = useCallback((model?: string) => send({ type: 'load', model }), [send])
  const generate = useCallback(
    (prompt: string, maxNewTokens = 96) => send({ type: 'generate', prompt, maxNewTokens }),
    [send],
  )
  const cancel = useCallback(() => send({ type: 'cancel' }), [send])

  return { state, load, generate, cancel }
}
