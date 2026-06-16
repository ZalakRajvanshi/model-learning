/// <reference lib="webworker" />
import {
  AutoModelForCausalLM,
  AutoTokenizer,
  TextStreamer,
  LogitsProcessor,
  LogitsProcessorList,
  StoppingCriteria,
  StoppingCriteriaList,
  env,
} from '@huggingface/transformers'
import type { WorkerInbound, WorkerOutbound, ProbCandidate, TokenInfo } from './types'

declare const self: DedicatedWorkerGlobalScope

env.allowLocalModels = false
env.useBrowserCache = true

const DEFAULT_MODEL = 'HuggingFaceTB/SmolLM2-360M-Instruct'
const TOP_K = 8

type Loaded = {
  modelId: string
  tokenizer: any
  model: any
}

let loaded: Loaded | null = null
let cancelRequested = false

function post(msg: WorkerOutbound) {
  self.postMessage(msg)
}

/* ---------------- Top-K logits capture ---------------- */

class TopKCapture extends LogitsProcessor {
  topK: number
  steps: ProbCandidate[][] = []
  decode: (id: number) => string
  constructor(topK: number, decode: (id: number) => string) {
    super()
    this.topK = topK
    this.decode = decode
  }
  override _call(_input_ids: bigint[][], logits: any) {
    // logits is a Tensor with shape [batch=1, vocab]
    const data = logits.data as Float32Array
    const vocab = data.length

    // Softmax (stabilized)
    let max = -Infinity
    for (let i = 0; i < vocab; i++) if (data[i] > max) max = data[i]
    let sum = 0
    const probs = new Float32Array(vocab)
    for (let i = 0; i < vocab; i++) {
      const e = Math.exp(data[i] - max)
      probs[i] = e
      sum += e
    }

    // Partial sort: walk vocab keeping a top-K min-heap-ish array
    const topIdx: number[] = new Array(this.topK).fill(-1)
    const topVal: number[] = new Array(this.topK).fill(-Infinity)
    for (let i = 0; i < vocab; i++) {
      const v = probs[i]
      // find current min slot
      let minSlot = 0
      for (let s = 1; s < this.topK; s++) {
        if (topVal[s] < topVal[minSlot]) minSlot = s
      }
      if (v > topVal[minSlot]) {
        topVal[minSlot] = v
        topIdx[minSlot] = i
      }
    }

    // Build sorted candidates desc
    const pairs: { i: number; v: number }[] = []
    for (let s = 0; s < this.topK; s++) {
      if (topIdx[s] >= 0) pairs.push({ i: topIdx[s], v: topVal[s] / sum })
    }
    pairs.sort((a, b) => b.v - a.v)

    const candidates: ProbCandidate[] = pairs.map((p) => ({
      id: p.i,
      text: this.decode(p.i),
      prob: p.v,
    }))
    this.steps.push(candidates)
    return logits
  }
}

class CancelStop extends StoppingCriteria {
  override _call() {
    return cancelRequested ? [true] : [false]
  }
}

/* ---------------- Load ---------------- */

async function load(modelId: string) {
  if (loaded && loaded.modelId === modelId) {
    post({ type: 'status', phase: 'ready' })
    return
  }
  loaded = null
  post({ type: 'status', phase: 'loading', message: `Loading ${modelId}`, progress: 0 })

  // Try WebGPU first, fall back to wasm
  let device: 'webgpu' | 'wasm' = 'wasm'
  try {
    // @ts-ignore - navigator.gpu exists in browsers with WebGPU
    if (typeof navigator !== 'undefined' && (navigator as any).gpu) {
      device = 'webgpu'
    }
  } catch {
    device = 'wasm'
  }

  try {
    const tokenizer = await AutoTokenizer.from_pretrained(modelId)
    const model = await AutoModelForCausalLM.from_pretrained(modelId, {
      dtype: device === 'webgpu' ? 'q4f16' : 'q4',
      device,
      progress_callback: (p: any) => {
        const pct = typeof p?.progress === 'number' ? p.progress / 100 : undefined
        post({
          type: 'status',
          phase: 'loading',
          message: p?.file ? `${p.status ?? 'fetching'} ${p.file}` : (p?.status ?? 'loading'),
          progress: pct,
        })
      },
    })
    loaded = { modelId, tokenizer, model }

    // Report the model's real depth + vocab size so the visualization is honest.
    const cfg: any = model?.config ?? {}
    const layerCount =
      cfg.num_hidden_layers ?? cfg.n_layer ?? cfg.num_layers ?? cfg.n_layers ?? undefined
    const vocabSize = cfg.vocab_size ?? undefined
    post({ type: 'model-info', modelId, layerCount, vocabSize })

    post({ type: 'status', phase: 'ready', message: `Ready (${device})` })
  } catch (e: any) {
    post({ type: 'error', message: `Model load failed: ${e?.message ?? e}` })
    post({ type: 'status', phase: 'error', message: String(e?.message ?? e) })
  }
}

/* ---------------- Generate ---------------- */

async function generate(prompt: string, maxNewTokens = 96, topK = TOP_K) {
  if (!loaded) {
    post({ type: 'error', message: 'Model not loaded' })
    return
  }
  cancelRequested = false
  const { tokenizer, model } = loaded
  post({ type: 'status', phase: 'generating' })

  // Build chat-formatted input
  const messages = [
    { role: 'system', content: 'You are a helpful, concise assistant.' },
    { role: 'user', content: prompt },
  ]
  const inputs: any = tokenizer.apply_chat_template(messages, {
    add_generation_prompt: true,
    return_dict: true,
  })

  // Emit prompt tokens for viz — tokenize ONLY the user's raw text, so the
  // visualization shows their words, not chat-template special tokens.
  const inputIds: any = inputs.input_ids
  const promptIdsArr: number[] = Array.from(inputIds.data as BigInt64Array, (b: bigint) => Number(b))
  let rawIds: number[] = []
  try {
    const enc: any = tokenizer(prompt, { add_special_tokens: false })
    rawIds = Array.from(enc.input_ids.data as BigInt64Array, (b: bigint) => Number(b))
  } catch {
    rawIds = promptIdsArr
  }
  const promptTokens: TokenInfo[] = rawIds.map((id, i) => ({
    id,
    text: tokenizer.decode([id], { skip_special_tokens: false }),
    position: i,
    kind: 'prompt',
  }))
  post({ type: 'prompt-tokens', tokens: promptTokens })

  // Top-K capture
  const capture = new TopKCapture(topK, (id) => tokenizer.decode([id], { skip_special_tokens: false }))
  const logits_processor = new LogitsProcessorList()
  logits_processor.push(capture)

  const stopping_criteria = new StoppingCriteriaList()
  stopping_criteria.push(new CancelStop())

  // Stream generated tokens
  let generatedText = ''
  let genPos = promptIdsArr.length
  let stepCursor = 0

  const streamer = new TextStreamer(tokenizer, {
    skip_prompt: true,
    skip_special_tokens: true,
    callback_function: (text: string) => {
      generatedText += text
      // Pair this text chunk with the next captured step.
      // (TextStreamer batches; we approximate per chunk.)
      const candidates = capture.steps[stepCursor]
      if (candidates && text.length > 0) {
        const picked = candidates[0] // greedy
        post({
          type: 'step',
          probStep: {
            position: genPos,
            candidates,
            picked,
          },
          token: {
            id: picked.id,
            text,
            position: genPos,
            kind: 'generated',
          },
        })
        genPos++
        stepCursor++
      }
    },
  })

  try {
    await model.generate({
      ...inputs,
      max_new_tokens: maxNewTokens,
      do_sample: false, // greedy → picked = top-1
      streamer,
      logits_processor,
      stopping_criteria,
      return_dict_in_generate: false,
    })
    post({ type: 'done', fullText: generatedText })
    post({ type: 'status', phase: 'ready' })
  } catch (e: any) {
    post({ type: 'error', message: String(e?.message ?? e) })
    post({ type: 'status', phase: 'ready' })
  }
}

/* ---------------- Message router ---------------- */

self.onmessage = async (ev: MessageEvent<WorkerInbound>) => {
  const msg = ev.data
  switch (msg.type) {
    case 'load':
      await load(msg.model ?? DEFAULT_MODEL)
      break
    case 'generate':
      await generate(msg.prompt, msg.maxNewTokens, msg.topK)
      break
    case 'cancel':
      cancelRequested = true
      break
  }
}

// Signal alive
post({ type: 'status', phase: 'idle' })
