import { useCallback, useEffect, useState } from 'react'
import { HoloScene, type HoloData } from './holo/HoloScene'
import { Hud } from './holo/Hud'
import { STEPS, EXAMPLE } from './holo/steps'
import { useLLM } from './llm/useLLM'
import { useHandTracking } from './hands/useHandTracking'
import { HandHud } from './hands/HandHud'

const AUTOPLAY_MS = 8000

export default function App() {
  const { state, generate, cancel } = useLLM()
  const [stepIndex, setStepIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [handsEnabled, setHandsEnabled] = useState(false)
  const [lastPrompt, setLastPrompt] = useState('')

  const goTo = useCallback((i: number) => {
    setPlaying(false)
    setStepIndex(((i % STEPS.length) + STEPS.length) % STEPS.length)
  }, [])
  const next = useCallback(() => goTo(stepIndex + 1), [goTo, stepIndex])
  const prev = useCallback(() => goTo(stepIndex - 1), [goTo, stepIndex])

  // Hand tracking: swipe changes step, quick pinch-tap = next
  const onSwipe = useCallback(
    (dir: 1 | -1) => {
      setPlaying(false)
      setStepIndex((i) => (((i + dir) % STEPS.length) + STEPS.length) % STEPS.length)
    },
    [],
  )
  const onPinchTap = useCallback(() => {
    setPlaying(false)
    setStepIndex((i) => (i + 1) % STEPS.length)
  }, [])
  const hands = useHandTracking(handsEnabled, onSwipe, onPinchTap)

  // Auto-play: advance steps on a timer
  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => {
      setStepIndex((i) => (i + 1) % STEPS.length)
    }, AUTOPLAY_MS)
    return () => clearInterval(t)
  }, [playing])

  // Keyboard fallback
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
      if (e.key === ' ') {
        e.preventDefault()
        setPlaying((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev])

  const handleGenerate = useCallback(
    (prompt: string) => {
      setLastPrompt(prompt)
      generate(prompt)
      setPlaying(false)
      setStepIndex(4) // jump to prediction step to watch it work
    },
    [generate],
  )

  // Assemble data for the hologram: live when available, example otherwise.
  const isLive = state.promptTokens.length > 0
  const latestStep = state.steps[state.steps.length - 1]
  const data: HoloData = {
    prompt: isLive ? lastPrompt || EXAMPLE.prompt : EXAMPLE.prompt,
    tokens: isLive ? state.promptTokens.map((t) => ({ text: t.text, id: t.id })) : EXAMPLE.tokens,
    candidates: latestStep ? latestStep.candidates.slice(0, 5) : EXAMPLE.candidates,
    response: state.generatedTokens.length
      ? state.generatedTokens.map((t) => t.text).join('')
      : isLive
        ? ''
        : EXAMPLE.response,
    generating: state.status.phase === 'generating',
    // Use the model's real depth once known; 32 is SmolLM2-360M's actual layer count.
    layerCount: state.layerCount ?? 32,
  }

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden' }}>
      <HoloScene
        stepKey={STEPS[stepIndex].key}
        data={data}
        handRef={hands.stateRef}
        handsEnabled={handsEnabled}
      />
      <Hud
        state={state}
        stepIndex={stepIndex}
        isLive={isLive}
        playing={playing}
        handsEnabled={handsEnabled}
        onStep={goTo}
        onPrev={prev}
        onNext={next}
        onTogglePlay={() => setPlaying((p) => !p)}
        onToggleHands={() => setHandsEnabled((h) => !h)}
        onGenerate={handleGenerate}
        onCancel={cancel}
      />
      <HandHud
        enabled={handsEnabled}
        status={hands.status}
        videoRef={hands.videoRef}
        canvasRef={hands.canvasRef}
      />
    </div>
  )
}
