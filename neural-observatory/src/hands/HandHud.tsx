import type { RefObject } from 'react'
import type { HandTrackingStatus } from './useHandTracking'

type Props = {
  enabled: boolean
  status: HandTrackingStatus
  videoRef: RefObject<HTMLVideoElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
}

/**
 * Webcam preview + landmark overlay + gesture legend.
 * Always mounts the <video>/<canvas> (the hook needs them), shows them only
 * when hand control is on.
 */
export function HandHud({ enabled, status, videoRef, canvasRef }: Props) {
  return (
    <div style={{ ...wrap, opacity: enabled ? 1 : 0, pointerEvents: enabled ? 'auto' : 'none' }}>
      <div style={panel}>
        <div style={{ position: 'relative', width: 160, height: 120, borderRadius: 8, overflow: 'hidden' }}>
          <video
            ref={videoRef}
            width={160}
            height={120}
            muted
            playsInline
            style={{ position: 'absolute', inset: 0, transform: 'scaleX(-1)', objectFit: 'cover', opacity: 0.7 }}
          />
          <canvas ref={canvasRef} width={160} height={120} style={{ position: 'absolute', inset: 0 }} />
          <div style={statusChip(status)}>{statusLabel(status)}</div>
        </div>
        <div style={{ fontSize: 11, lineHeight: 1.7, color: 'var(--text-dim)', marginTop: 8 }}>
          <div>👌 <b style={{ color: 'var(--text)' }}>quick pinch tap</b> — next step</div>
          <div>✋ <b style={{ color: 'var(--text)' }}>move palm</b> — rotate</div>
          <div>🤏 <b style={{ color: 'var(--text)' }}>pinch hold + up/down</b> — zoom</div>
          <div>👉 <b style={{ color: 'var(--text)' }}>swipe fast</b> — next / prev</div>
        </div>
      </div>
    </div>
  )
}

function statusLabel(s: HandTrackingStatus): string {
  switch (s) {
    case 'off': return ''
    case 'starting': return 'starting…'
    case 'tracking': return '● tracking'
    case 'no-hand': return 'show your hand'
    case 'denied': return 'camera denied'
    case 'error': return 'tracking error'
  }
}

function statusChip(s: HandTrackingStatus): React.CSSProperties {
  const good = s === 'tracking'
  return {
    position: 'absolute',
    left: 6,
    bottom: 6,
    padding: '2px 8px',
    fontSize: 10,
    borderRadius: 6,
    background: 'rgba(5, 8, 14, 0.75)',
    color: good ? '#7cffb0' : s === 'denied' || s === 'error' ? '#ff8c8c' : '#ffc46b',
    letterSpacing: 0.5,
  }
}

const wrap: React.CSSProperties = {
  position: 'absolute',
  left: 16,
  bottom: 16,
  zIndex: 12,
  transition: 'opacity 0.25s ease',
}

const panel: React.CSSProperties = {
  padding: 11,
  borderRadius: 14,
  background: 'rgba(8, 12, 22, 0.62)',
  border: '1px solid rgba(79, 216, 255, 0.16)',
  boxShadow: '0 4px 24px rgba(0,0,0,0.35)',
  backdropFilter: 'blur(14px)',
  WebkitBackdropFilter: 'blur(14px)',
}
