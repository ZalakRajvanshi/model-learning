import { useState } from 'react'
import type { LLMState } from '../llm/useLLM'
import { STEPS } from './steps'

type Props = {
  state: LLMState
  stepIndex: number
  isLive: boolean
  playing: boolean
  handsEnabled: boolean
  onStep: (index: number) => void
  onPrev: () => void
  onNext: () => void
  onTogglePlay: () => void
  onToggleHands: () => void
  onGenerate: (prompt: string) => void
  onCancel: () => void
}

export function Hud({
  state,
  stepIndex,
  isLive,
  playing,
  handsEnabled,
  onStep,
  onPrev,
  onNext,
  onTogglePlay,
  onToggleHands,
  onGenerate,
  onCancel,
}: Props) {
  const [prompt, setPrompt] = useState('Why is the sky blue?')
  const [dockOpen, setDockOpen] = useState(false)
  const phase = state.status.phase
  const step = STEPS[stepIndex]
  const generating = phase === 'generating'
  const canGenerate = phase === 'ready' && prompt.trim().length > 0

  return (
    <div style={wrap}>
      {/* top-left: brand + status */}
      <div style={{ position: 'absolute', top: 14, left: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
        <div style={panel}>
          <span style={{ fontWeight: 600, fontSize: 13, letterSpacing: 0.6 }}>NEURAL OBSERVATORY</span>
          <span style={{ margin: '0 8px', opacity: 0.3 }}>|</span>
          <span style={{ fontSize: 11, color: isLive ? '#7cffb0' : '#ffc46b' }}>
            {isLive ? '● LIVE — your prompt' : '◌ EXAMPLE DATA'}
          </span>
        </div>
      </div>

      {/* top-right: hands + play */}
      <div style={{ position: 'absolute', top: 14, right: 16, display: 'flex', gap: 8 }}>
        <button onClick={onToggleHands} style={btn(handsEnabled)}>
          ✋ {handsEnabled ? 'Hands on' : 'Enable hands'}
        </button>
        <button onClick={onTogglePlay} style={btn(playing)}>
          {playing ? '⏸ Pause' : '▶ Auto-play'}
        </button>
      </div>

      {/* center-bottom: step title + body + navigation */}
      <div style={captionWrap}>
        <div style={{ fontSize: 11, letterSpacing: 2.5, color: '#4fd8ff', marginBottom: 6 }}>
          STEP {stepIndex + 1} OF {STEPS.length}
        </div>
        <div style={{ fontSize: 23, fontWeight: 650, marginBottom: 8, letterSpacing: -0.2 }}>{step.title}</div>
        <div style={{ fontSize: 14, lineHeight: 1.55, color: '#b8cde0', maxWidth: 580, margin: '0 auto' }}>
          {step.body}
        </div>
        <div
          style={{
            fontSize: 13.5,
            lineHeight: 1.5,
            color: '#ffd9a0',
            maxWidth: 580,
            margin: '8px auto 0',
            fontStyle: 'italic',
          }}
        >
          👁 {step.notice}
        </div>

        <div style={{ display: 'flex', gap: 14, justifyContent: 'center', alignItems: 'center', marginTop: 16 }}>
          <button onClick={onPrev} style={navBtn} aria-label="previous step">‹</button>
          <div style={{ display: 'flex', gap: 14 }}>
            {STEPS.map((s, i) => (
              <button
                key={s.key}
                onClick={() => onStep(i)}
                aria-label={s.title}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 5,
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    background: i === stepIndex ? '#4fd8ff' : 'rgba(255,255,255,0.18)',
                    boxShadow: i === stepIndex ? '0 0 10px #4fd8ff' : 'none',
                    transition: 'background 0.2s ease',
                  }}
                />
                <span style={{ fontSize: 9.5, letterSpacing: 0.8, color: i === stepIndex ? '#9fdcff' : '#5a6b7e' }}>
                  {DOT_LABELS[i]}
                </span>
              </button>
            ))}
          </div>
          <button onClick={onNext} style={navBtn} aria-label="next step">›</button>
        </div>

        {/* autoplay progress bar */}
        {playing && (
          <div style={{ width: 200, height: 2, margin: '12px auto 0', background: 'rgba(255,255,255,0.08)', borderRadius: 1, overflow: 'hidden' }}>
            <div key={stepIndex} style={progressFill} />
          </div>
        )}
      </div>

      {/* bottom-right: prompt dock */}
      <div style={{ position: 'absolute', right: 16, bottom: 16, width: dockOpen ? 340 : 'auto' }}>
        {dockOpen ? (
          <div style={{ ...panel, display: 'block', padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 11, letterSpacing: 1.5, color: '#8fb8d8' }}>TRY YOUR OWN PROMPT</span>
              <button onClick={() => setDockOpen(false)} style={{ ...navBtn, width: 26, height: 26, fontSize: 14 }}>×</button>
            </div>
            <textarea
              value={prompt}
              rows={2}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  if (canGenerate) onGenerate(prompt)
                }
              }}
              placeholder="Ask anything…"
              disabled={phase === 'loading'}
              style={{ marginBottom: 8 }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#8fb8d8' }}>{modelStatus(state)}</span>
              {generating ? (
                <button onClick={onCancel} style={btn(false)}>Stop</button>
              ) : (
                <button disabled={!canGenerate} onClick={() => onGenerate(prompt)} style={btn(canGenerate)}>
                  Run live
                </button>
              )}
            </div>
          </div>
        ) : (
          <button onClick={() => setDockOpen(true)} style={btn(false)}>
            ⌨ Try your own prompt
          </button>
        )}
      </div>
    </div>
  )
}

function modelStatus(state: LLMState): string {
  const s = state.status
  switch (s.phase) {
    case 'idle': return 'model: starting…'
    case 'loading': {
      const pct = typeof s.progress === 'number' ? ` ${Math.round(s.progress * 100)}%` : ''
      return `model: downloading${pct}`
    }
    case 'ready': return 'model: ready'
    case 'generating': return `generating · ${state.generatedTokens.length} tokens`
    case 'error': return `model error`
  }
}

const DOT_LABELS = ['TEXT', 'TOKENS', 'VECTORS', 'LAYERS', 'PREDICT']

const progressFill: React.CSSProperties = {
  height: '100%',
  background: '#4fd8ff',
  animation: 'fillbar 8s linear forwards',
}

const wrap: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  zIndex: 8,
}

const panel: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: '8px 14px',
  borderRadius: 10,
  background: 'rgba(8, 12, 22, 0.65)',
  border: '1px solid rgba(79, 216, 255, 0.15)',
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  pointerEvents: 'auto',
}

const captionWrap: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 26,
  textAlign: 'center',
  pointerEvents: 'auto',
}

function btn(active: boolean): React.CSSProperties {
  return {
    padding: '7px 14px',
    fontSize: 12.5,
    borderRadius: 8,
    border: `1px solid ${active ? 'rgba(79, 216, 255, 0.6)' : 'rgba(255,255,255,0.15)'}`,
    background: active ? 'rgba(79, 216, 255, 0.14)' : 'rgba(8, 12, 22, 0.65)',
    color: active ? '#bfeaff' : '#c8d6e4',
    cursor: 'pointer',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    pointerEvents: 'auto',
  }
}

const navBtn: React.CSSProperties = {
  width: 34,
  height: 34,
  borderRadius: 17,
  border: '1px solid rgba(255,255,255,0.18)',
  background: 'rgba(8, 12, 22, 0.65)',
  color: '#c8d6e4',
  fontSize: 18,
  lineHeight: 1,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
}
