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
      {/* gradient scrims for legibility */}
      <div style={scrimTop} />
      <div style={scrimBottom} />

      {/* top-left: brand + status */}
      <div style={{ position: 'absolute', top: 16, left: 18, display: 'flex', gap: 8, alignItems: 'center' }}>
        <div style={panel}>
          <span style={brandMark}>◎</span>
          <span style={{ fontWeight: 650, fontSize: 13, letterSpacing: 1.2 }}>NEURAL OBSERVATORY</span>
          <span style={{ margin: '0 10px', width: 1, height: 14, background: 'rgba(255,255,255,0.12)' }} />
          <span style={statusPill(isLive)}>
            <span style={{ fontSize: 9 }}>{isLive ? '●' : '○'}</span>
            {isLive ? 'LIVE' : 'EXAMPLE'}
          </span>
        </div>
      </div>

      {/* top-right: hands + play */}
      <div style={{ position: 'absolute', top: 16, right: 18, display: 'flex', gap: 8 }}>
        <button onClick={onToggleHands} style={btn(handsEnabled)}>
          ✋ {handsEnabled ? 'Hands on' : 'Enable hands'}
        </button>
        <button onClick={onTogglePlay} style={btn(playing)}>
          {playing ? '❚❚ Pause' : '▶ Auto-play'}
        </button>
      </div>

      {/* center-bottom: step title + body + navigation */}
      <div style={captionWrap}>
        <div style={{ fontSize: 10.5, letterSpacing: 2.5, color: '#6f8aa3', marginBottom: 8 }}>
          {stepIndex + 1} / {STEPS.length}
        </div>
        <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 8, letterSpacing: -0.4 }}>{step.title}</div>
        <div style={{ fontSize: 14.5, lineHeight: 1.55, color: '#aac0d6', maxWidth: 520, margin: '0 auto' }}>
          {step.body}
        </div>

        <div style={{ display: 'flex', gap: 18, justifyContent: 'center', alignItems: 'center', marginTop: 18 }}>
          <button onClick={onPrev} style={navBtn} aria-label="previous step">‹</button>
          <div style={{ display: 'flex', gap: 11, alignItems: 'center' }}>
            {STEPS.map((s, i) => {
              const active = i === stepIndex
              const done = i < stepIndex
              return (
                <button
                  key={s.key}
                  onClick={() => onStep(i)}
                  aria-label={s.title}
                  style={dotBtn}
                >
                  <span style={dot(active, done)} />
                </button>
              )
            })}
          </div>
          <button onClick={onNext} style={navBtn} aria-label="next step">›</button>
        </div>
      </div>

      {/* bottom-right: prompt dock */}
      <div style={{ position: 'absolute', right: 18, bottom: 18, width: dockOpen ? 348 : 'auto' }}>
        {dockOpen ? (
          <div style={{ ...panel, display: 'block', padding: 14, animation: 'dockIn 0.2s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 10.5, letterSpacing: 1.6, color: '#8fb8d8', fontWeight: 600 }}>TRY YOUR OWN PROMPT</span>
              <button onClick={() => setDockOpen(false)} style={{ ...navBtn, width: 26, height: 26, fontSize: 15 }}>×</button>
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
              style={{ marginBottom: 10 }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#8fb8d8', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={modelDot(phase)} />
                {modelStatus(state)}
              </span>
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
    case 'idle': return 'starting…'
    case 'loading': {
      const pct = typeof s.progress === 'number' ? ` ${Math.round(s.progress * 100)}%` : ''
      return `downloading${pct}`
    }
    case 'ready': return 'model ready'
    case 'generating': return `${state.generatedTokens.length} tokens`
    case 'error': return 'model error'
  }
}

function modelDot(phase: string): React.CSSProperties {
  const color =
    phase === 'ready' ? '#7cffb0'
    : phase === 'generating' ? '#4fd8ff'
    : phase === 'error' ? '#ff7c7c'
    : '#ffc46b'
  return { width: 7, height: 7, borderRadius: 4, background: color, boxShadow: `0 0 8px ${color}` }
}

const wrap: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  zIndex: 8,
}

const scrimTop: React.CSSProperties = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  height: 90,
  background: 'linear-gradient(180deg, rgba(2,4,10,0.55) 0%, rgba(2,4,10,0) 100%)',
  pointerEvents: 'none',
}

const scrimBottom: React.CSSProperties = {
  position: 'absolute',
  bottom: 0,
  left: 0,
  right: 0,
  height: 240,
  background: 'linear-gradient(0deg, rgba(2,4,10,0.7) 0%, rgba(2,4,10,0) 100%)',
  pointerEvents: 'none',
}

const panel: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: '9px 15px',
  borderRadius: 12,
  background: 'rgba(8, 12, 22, 0.6)',
  border: '1px solid rgba(79, 216, 255, 0.14)',
  boxShadow: '0 4px 24px rgba(0,0,0,0.35)',
  backdropFilter: 'blur(14px)',
  WebkitBackdropFilter: 'blur(14px)',
  pointerEvents: 'auto',
}

const brandMark: React.CSSProperties = {
  color: '#4fd8ff',
  fontSize: 15,
  marginRight: 9,
  textShadow: '0 0 10px rgba(79,216,255,0.7)',
}

function statusPill(isLive: boolean): React.CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 5,
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: 1,
    padding: '3px 9px',
    borderRadius: 20,
    color: isLive ? '#7cffb0' : '#ffc46b',
    background: isLive ? 'rgba(124,255,176,0.1)' : 'rgba(255,196,107,0.1)',
    border: `1px solid ${isLive ? 'rgba(124,255,176,0.3)' : 'rgba(255,196,107,0.3)'}`,
  }
}

const captionWrap: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  bottom: 28,
  textAlign: 'center',
  pointerEvents: 'auto',
}

function btn(active: boolean): React.CSSProperties {
  return {
    padding: '8px 15px',
    fontSize: 12.5,
    fontWeight: 500,
    borderRadius: 9,
    border: `1px solid ${active ? 'rgba(79, 216, 255, 0.55)' : 'rgba(255,255,255,0.14)'}`,
    background: active ? 'rgba(79, 216, 255, 0.16)' : 'rgba(8, 12, 22, 0.6)',
    color: active ? '#bfeaff' : '#c8d6e4',
    cursor: 'pointer',
    boxShadow: active ? '0 0 16px rgba(79,216,255,0.2)' : '0 2px 12px rgba(0,0,0,0.3)',
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
    pointerEvents: 'auto',
    transition: 'all 0.18s ease',
  }
}

const dotBtn: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '6px 2px',
  border: 'none',
  background: 'transparent',
  cursor: 'pointer',
}

function dot(active: boolean, done: boolean): React.CSSProperties {
  return {
    width: active ? 11 : 8,
    height: active ? 11 : 8,
    borderRadius: 6,
    background: active ? '#4fd8ff' : done ? 'rgba(79,216,255,0.45)' : 'rgba(255,255,255,0.16)',
    boxShadow: active ? '0 0 12px #4fd8ff' : 'none',
    transition: 'all 0.22s ease',
  }
}

const navBtn: React.CSSProperties = {
  width: 36,
  height: 36,
  borderRadius: 18,
  border: '1px solid rgba(255,255,255,0.16)',
  background: 'rgba(8, 12, 22, 0.6)',
  color: '#c8d6e4',
  fontSize: 19,
  lineHeight: 1,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
  backdropFilter: 'blur(14px)',
  WebkitBackdropFilter: 'blur(14px)',
  transition: 'all 0.18s ease',
}
