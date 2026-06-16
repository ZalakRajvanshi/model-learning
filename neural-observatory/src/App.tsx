import { useCallback, useEffect, useState } from 'react'
import { HoloScene, type HoloData } from './holo/HoloScene'
import { TopBar } from './holo/TopBar'
import { LessonPanel } from './holo/LessonPanel'
import { LESSONS, EXAMPLE } from './holo/lessons'
import { useLLM } from './llm/useLLM'
import { useHandTracking } from './hands/useHandTracking'
import { HandHud } from './hands/HandHud'

const AUTOPLAY_MS = 11000

export default function App() {
  const { state, generate, cancel } = useLLM()
  const [stepIndex, setStepIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [handsEnabled, setHandsEnabled] = useState(false)
  const [lastPrompt, setLastPrompt] = useState('')

  const clamp = (i: number) => ((i % LESSONS.length) + LESSONS.length) % LESSONS.length
  const goTo = useCallback((i: number) => {
    setPlaying(false)
    setStepIndex(clamp(i))
  }, [])
  const next = useCallback(() => goTo(stepIndex + 1), [goTo, stepIndex])
  const prev = useCallback(() => goTo(stepIndex - 1), [goTo, stepIndex])

  // Hand tracking: swipe / pinch-tap advance steps
  const onSwipe = useCallback((dir: 1 | -1) => {
    setPlaying(false)
    setStepIndex((i) => clamp(i + dir))
  }, [])
  const onPinchTap = useCallback(() => {
    setPlaying(false)
    setStepIndex((i) => clamp(i + 1))
  }, [])
  const hands = useHandTracking(handsEnabled, onSwipe, onPinchTap)

  // Auto-play
  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setStepIndex((i) => clamp(i + 1)), AUTOPLAY_MS)
    return () => clearInterval(t)
  }, [playing])

  // Keyboard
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
      setStepIndex(LESSONS.length - 1) // jump to the loop step to watch it build
    },
    [generate],
  )

  const isLive = state.promptTokens.length > 0
  const latestStep = state.steps[state.steps.length - 1]
  const liveResponse = state.generatedTokens.map((t) => t.text).join('')
  const data: HoloData = {
    prompt: isLive ? lastPrompt || EXAMPLE.prompt : EXAMPLE.prompt,
    tokens: isLive ? state.promptTokens.map((t) => ({ text: t.text, id: t.id })) : EXAMPLE.tokens,
    candidates: latestStep ? latestStep.candidates.slice(0, 5) : EXAMPLE.candidates,
    response: state.generatedTokens.length ? liveResponse : isLive ? '' : EXAMPLE.response,
    generating: state.status.phase === 'generating',
    layerCount: state.layerCount ?? 32,
  }

  return (
    <div style={{ position: 'fixed', inset: 0, overflow: 'hidden' }}>
      <HoloScene
        stepKey={LESSONS[stepIndex].key}
        data={data}
        handRef={hands.stateRef}
        handsEnabled={handsEnabled}
      />
      <TopBar
        state={state}
        isLive={isLive}
        playing={playing}
        handsEnabled={handsEnabled}
        onTogglePlay={() => setPlaying((p) => !p)}
        onToggleHands={() => setHandsEnabled((h) => !h)}
        onGenerate={handleGenerate}
        onCancel={cancel}
      />
      <LessonPanel
        index={stepIndex}
        onStep={goTo}
        onPrev={prev}
        onNext={next}
        liveResponse={data.response}
        isLive={isLive}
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
