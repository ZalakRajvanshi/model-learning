import { useState } from 'react'
import type { LLMState } from '../llm/useLLM'

type Props = {
  state: LLMState
  isLive: boolean
  playing: boolean
  handsEnabled: boolean
  onTogglePlay: () => void
  onToggleHands: () => void
  onGenerate: (prompt: string) => void
  onCancel: () => void
}

export function TopBar({
  state,
  isLive,
  playing,
  handsEnabled,
  onTogglePlay,
  onToggleHands,
  onGenerate,
  onCancel,
}: Props) {
  const [prompt, setPrompt] = useState('Why is the sky blue?')
  const [dockOpen, setDockOpen] = useState(false)
  const phase = state.status.phase
  const generating = phase === 'generating'
  const canGenerate = phase === 'ready' && prompt.trim().length > 0

  return (
    <>
      {/* top bar */}
      <div style={topbar}>
        <div style={panel}>
          <span style={brandMark}>◎</span>
          <span style={{ fontWeight: 650, fontSize: 13, letterSpacing: 1.2 }}>NEURAL OBSERVATORY</span>
          <span style={{ margin: '0 10px', width: 1, height: 14, background: 'rgba(255,255,255,0.12)' }} />
          <span style={statusPill(isLive)}>
            <span style={{ fontSize: 9 }}>{isLive ? '●' : '○'}</span>
            {isLive ? 'LIVE' : 'EXAMPLE'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onToggleHands} style={btn(handsEnabled)}>
            ✋ {handsEnabled ? 'Hands on' : 'Enable hands'}
          </button>
          <button onClick={onTogglePlay} style={btn(playing)}>
            {playing ? '❚❚ Pause' : '▶ Auto'}
          </button>
          <button onClick={() => setDockOpen((v) => !v)} style={btn(dockOpen)}>
            ⌨ Your prompt
          </button>
        </div>
      </div>

      {/* prompt dock (top-right dropdown) */}
      {dockOpen && (
        <div style={dock}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontSize: 10.5, letterSpacing: 1.6, color: '#8fb8d8', fontWeight: 600 }}>TRY YOUR OWN PROMPT</span>
            <button onClick={() => setDockOpen(false)} style={closeBtn}>×</button>
          </div>
          <textarea
            value={prompt}
            rows={2}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                if (canGenerate) {
                  onGenerate(prompt)
                  setDockOpen(false)
                }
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
              <button disabled={!canGenerate} onClick={() => { onGenerate(prompt); setDockOpen(false) }} style={btn(canGenerate)}>
                Run live
              </button>
            )}
          </div>
        </div>
      )}
    </>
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

const topbar: React.CSSProperties = {
  position: 'absolute',
  top: 14,
  left: 14,
  right: 14,
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: 10,
  zIndex: 9,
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

const dock: React.CSSProperties = {
  position: 'absolute',
  top: 64,
  right: 14,
  width: 340,
  padding: 14,
  borderRadius: 14,
  background: 'rgba(8, 12, 22, 0.78)',
  border: '1px solid rgba(79, 216, 255, 0.18)',
  boxShadow: '0 8px 40px rgba(0,0,0,0.45)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  zIndex: 10,
  animation: 'dockIn 0.2s ease',
  pointerEvents: 'auto',
}

const closeBtn: React.CSSProperties = {
  width: 26,
  height: 26,
  borderRadius: 13,
  border: '1px solid rgba(255,255,255,0.16)',
  background: 'transparent',
  color: '#c8d6e4',
  fontSize: 15,
  cursor: 'pointer',
  lineHeight: 1,
  padding: 0,
}

function btn(active: boolean): React.CSSProperties {
  return {
    padding: '8px 13px',
    fontSize: 12,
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
