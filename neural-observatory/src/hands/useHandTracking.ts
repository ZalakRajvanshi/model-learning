import { useEffect, useRef, useState } from 'react'
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'

export type HandState = {
  present: boolean
  pinching: boolean
  /** palm position, normalized 0..1, mirrored so moving your hand right moves the value right */
  palm: { x: number; y: number }
}

export type HandTrackingStatus = 'off' | 'starting' | 'tracking' | 'no-hand' | 'denied' | 'error'

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

/**
 * Webcam hand tracking via MediaPipe HandLandmarker.
 * - 21 landmarks, 1 hand, GPU delegate when available.
 * - Gesture vocabulary kept deliberately tiny so it's reliable:
 *     open palm  → expose palm position (caller maps to rotation)
 *     pinch      → thumb tip + index tip close together (caller maps to zoom)
 *     swipe      → fast horizontal palm motion while open → onSwipe(±1)
 * - Draws landmark dots on `canvasRef` for user feedback.
 */
export function useHandTracking(
  enabled: boolean,
  onSwipe?: (dir: 1 | -1) => void,
  onPinchTap?: () => void,
) {
  const stateRef = useRef<HandState>({ present: false, pinching: false, palm: { x: 0.5, y: 0.5 } })
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [status, setStatus] = useState<HandTrackingStatus>('off')
  const onSwipeRef = useRef(onSwipe)
  onSwipeRef.current = onSwipe
  const onPinchTapRef = useRef(onPinchTap)
  onPinchTapRef.current = onPinchTap

  useEffect(() => {
    if (!enabled) {
      setStatus('off')
      stateRef.current = { present: false, pinching: false, palm: { x: 0.5, y: 0.5 } }
      return
    }

    let cancelled = false
    let raf = 0
    let stream: MediaStream | null = null
    let landmarker: HandLandmarker | null = null
    let lastStatus: HandTrackingStatus = 'starting'
    const swipeSamples: { x: number; t: number }[] = []
    let lastSwipeAt = 0
    // pinch-tap detection: quick pinch + release with little movement = "click"
    let pinchStartAt = 0
    let pinchStartPalm = { x: 0, y: 0 }
    let wasPinching = false
    let lastTapAt = 0

    const report = (s: HandTrackingStatus) => {
      if (s !== lastStatus) {
        lastStatus = s
        setStatus(s)
      }
    }

    setStatus('starting')

    ;(async () => {
      try {
        const fileset = await FilesetResolver.forVisionTasks(WASM_URL)
        landmarker = await HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
          runningMode: 'VIDEO',
          numHands: 1,
        })
        if (cancelled) return

        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: 'user' },
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }

        const video = videoRef.current
        if (!video) throw new Error('video element missing')
        video.srcObject = stream
        await video.play()

        const loop = () => {
          if (cancelled) return
          const v = videoRef.current
          if (v && v.readyState >= 2 && landmarker) {
            const res = landmarker.detectForVideo(v, performance.now())
            const lms = res.landmarks?.[0]
            if (lms) {
              // mirror x so it matches what the user sees
              const palm = { x: 1 - lms[9].x, y: lms[9].y }
              const thumb = lms[4]
              const index = lms[8]
              const pinchDist = Math.hypot(thumb.x - index.x, thumb.y - index.y)
              const pinching = pinchDist < 0.055

              stateRef.current = { present: true, pinching, palm }
              report('tracking')

              const now = performance.now()

              // pinch-tap: quick pinch + release without moving = next step
              if (pinching && !wasPinching) {
                pinchStartAt = now
                pinchStartPalm = { ...palm }
              }
              if (!pinching && wasPinching) {
                const heldMs = now - pinchStartAt
                const moved = Math.hypot(palm.x - pinchStartPalm.x, palm.y - pinchStartPalm.y)
                if (heldMs < 320 && moved < 0.05 && now - lastTapAt > 500) {
                  lastTapAt = now
                  onPinchTapRef.current?.()
                }
              }
              wasPinching = pinching

              // swipe detection (open palm only)
              if (!pinching) {
                swipeSamples.push({ x: palm.x, t: now })
                while (swipeSamples.length > 8) swipeSamples.shift()
                const first = swipeSamples[0]
                const dt = (now - first.t) / 1000
                if (dt > 0.03 && now - lastSwipeAt > 450) {
                  const vx = (palm.x - first.x) / dt
                  if (Math.abs(vx) > 1.1) {
                    lastSwipeAt = now
                    swipeSamples.length = 0
                    onSwipeRef.current?.(vx > 0 ? 1 : -1)
                  }
                }
              } else {
                swipeSamples.length = 0
              }

              drawLandmarks(canvasRef.current, lms, pinching)
            } else {
              stateRef.current = { ...stateRef.current, present: false }
              report('no-hand')
              drawLandmarks(canvasRef.current, null, false)
            }
          }
          raf = requestAnimationFrame(loop)
        }
        loop()
      } catch (e: any) {
        console.error('[hands]', e)
        if (e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError') {
          report('denied')
        } else {
          report('error')
        }
      }
    })()

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((t) => t.stop())
      landmarker?.close()
    }
  }, [enabled])

  return { stateRef, videoRef, canvasRef, status }
}

function drawLandmarks(
  canvas: HTMLCanvasElement | null,
  lms: { x: number; y: number }[] | null,
  pinching: boolean,
) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width
  const h = canvas.height
  ctx.clearRect(0, 0, w, h)
  if (!lms) return
  // pinch line
  const t = lms[4]
  const i = lms[8]
  ctx.strokeStyle = pinching ? '#ffc46b' : 'rgba(79, 216, 255, 0.45)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo((1 - t.x) * w, t.y * h)
  ctx.lineTo((1 - i.x) * w, i.y * h)
  ctx.stroke()
  // dots
  for (const lm of lms) {
    ctx.fillStyle = pinching ? '#ffc46b' : '#4fd8ff'
    ctx.beginPath()
    ctx.arc((1 - lm.x) * w, lm.y * h, 2.4, 0, Math.PI * 2)
    ctx.fill()
  }
}
