import { LESSONS } from './lessons'

type Props = {
  index: number
  onStep: (i: number) => void
  onPrev: () => void
  onNext: () => void
  liveResponse?: string
  isLive: boolean
}

/**
 * The "read" layer: all teaching text lives here as crisp HTML that wraps and
 * scrolls. No 3D text for prose — that was the source of overlap and cut-off.
 * Sits as a calm card on the left; the 3D mechanism plays to its right.
 */
export function LessonPanel({ index, onStep, onPrev, onNext, liveResponse, isLive }: Props) {
  const lesson = LESSONS[index]
  const showResponse = lesson.key === 'loop' || lesson.key === 'predict'

  return (
    <div style={card}>
      {/* tabs */}
      <div style={tabRow}>
        {LESSONS.map((l, i) => (
          <button
            key={l.key}
            onClick={() => onStep(i)}
            style={tab(i === index, i < index)}
            title={l.title}
          >
            {l.tab}
          </button>
        ))}
      </div>

      {/* scrollable body so nothing ever clips */}
      <div style={body}>
        <div style={stepCount}>STEP {index + 1} OF {LESSONS.length}</div>
        <h2 style={titleStyle}>{lesson.title}</h2>
        <p style={explainStyle}>{lesson.explain}</p>

        <div style={exampleBox}>
          <div style={exampleLabel}>EXAMPLE</div>
          <div style={exampleText}>{lesson.example}</div>
        </div>

        {showResponse && (
          <div style={responseBox}>
            <div style={exampleLabel}>{isLive ? 'LIVE ANSWER' : 'EXAMPLE ANSWER'}</div>
            <div style={responseText}>
              {liveResponse && liveResponse.trim().length > 0
                ? liveResponse.trim()
                : 'Run your own prompt to watch a real answer build here, word by word.'}
            </div>
          </div>
        )}

        <div style={takeawayRow}>
          <span style={{ color: '#ffc46b' }}>➜</span>
          <span>{lesson.takeaway}</span>
        </div>
      </div>

      {/* footer nav */}
      <div style={footer}>
        <button onClick={onPrev} style={navBtn} aria-label="previous">‹ Back</button>
        <div style={dots}>
          {LESSONS.map((l, i) => (
            <span key={l.key} style={dot(i === index, i < index)} />
          ))}
        </div>
        <button onClick={onNext} style={navBtnPrimary} aria-label="next">Next ›</button>
      </div>
    </div>
  )
}

/* ---------- styles ---------- */

const card: React.CSSProperties = {
  position: 'absolute',
  top: 70,
  left: 18,
  bottom: 18,
  width: 'min(380px, 38vw)',
  display: 'flex',
  flexDirection: 'column',
  borderRadius: 16,
  background: 'rgba(7, 11, 20, 0.74)',
  border: '1px solid rgba(79, 216, 255, 0.16)',
  boxShadow: '0 8px 40px rgba(0,0,0,0.45)',
  backdropFilter: 'blur(18px)',
  WebkitBackdropFilter: 'blur(18px)',
  pointerEvents: 'auto',
  overflow: 'hidden',
}

const tabRow: React.CSSProperties = {
  display: 'flex',
  gap: 4,
  padding: 8,
  borderBottom: '1px solid rgba(255,255,255,0.06)',
  flexWrap: 'wrap',
}

function tab(active: boolean, done: boolean): React.CSSProperties {
  return {
    flex: '1 1 auto',
    padding: '5px 6px',
    fontSize: 10.5,
    fontWeight: 600,
    letterSpacing: 0.4,
    borderRadius: 7,
    border: 'none',
    cursor: 'pointer',
    color: active ? '#06121f' : done ? '#9fdcff' : '#7d93a8',
    background: active ? '#4fd8ff' : done ? 'rgba(79,216,255,0.12)' : 'transparent',
    transition: 'all 0.18s ease',
  }
}

const body: React.CSSProperties = {
  flex: 1,
  overflowY: 'auto',
  padding: '18px 20px 8px',
}

const stepCount: React.CSSProperties = {
  fontSize: 10,
  letterSpacing: 2,
  color: '#6f8aa3',
  marginBottom: 10,
}

const titleStyle: React.CSSProperties = {
  fontSize: 19,
  fontWeight: 700,
  lineHeight: 1.3,
  margin: '0 0 12px',
  color: '#eaf3ff',
  letterSpacing: -0.2,
}

const explainStyle: React.CSSProperties = {
  fontSize: 14.5,
  lineHeight: 1.62,
  color: '#b8cde0',
  margin: '0 0 16px',
}

const exampleBox: React.CSSProperties = {
  borderRadius: 11,
  background: 'rgba(255, 196, 107, 0.07)',
  border: '1px solid rgba(255, 196, 107, 0.18)',
  padding: '12px 14px',
  marginBottom: 14,
}

const exampleLabel: React.CSSProperties = {
  fontSize: 9.5,
  letterSpacing: 1.8,
  fontWeight: 700,
  color: '#ffc46b',
  marginBottom: 7,
}

const exampleText: React.CSSProperties = {
  fontSize: 14,
  lineHeight: 1.6,
  color: '#ffe6c4',
}

const responseBox: React.CSSProperties = {
  borderRadius: 11,
  background: 'rgba(124, 255, 176, 0.06)',
  border: '1px solid rgba(124, 255, 176, 0.18)',
  padding: '12px 14px',
  marginBottom: 14,
}

const responseText: React.CSSProperties = {
  fontSize: 14,
  lineHeight: 1.6,
  color: '#d6ffe6',
}

const takeawayRow: React.CSSProperties = {
  display: 'flex',
  gap: 9,
  alignItems: 'flex-start',
  fontSize: 13.5,
  lineHeight: 1.5,
  color: '#dfe9f4',
  fontWeight: 500,
  padding: '4px 0 10px',
}

const footer: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 8,
  padding: '12px 16px',
  borderTop: '1px solid rgba(255,255,255,0.06)',
}

const dots: React.CSSProperties = { display: 'flex', gap: 7, alignItems: 'center' }

function dot(active: boolean, done: boolean): React.CSSProperties {
  return {
    width: active ? 9 : 7,
    height: active ? 9 : 7,
    borderRadius: 5,
    background: active ? '#4fd8ff' : done ? 'rgba(79,216,255,0.4)' : 'rgba(255,255,255,0.16)',
    boxShadow: active ? '0 0 9px #4fd8ff' : 'none',
    transition: 'all 0.2s ease',
  }
}

const navBtn: React.CSSProperties = {
  padding: '7px 13px',
  fontSize: 12.5,
  borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.14)',
  background: 'transparent',
  color: '#c8d6e4',
  cursor: 'pointer',
  transition: 'all 0.18s ease',
}

const navBtnPrimary: React.CSSProperties = {
  ...navBtn,
  border: '1px solid rgba(79,216,255,0.5)',
  background: 'rgba(79,216,255,0.16)',
  color: '#bfeaff',
  fontWeight: 600,
}
