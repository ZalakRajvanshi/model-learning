import { useEffect, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { HandState } from '../hands/useHandTracking'

type Props = {
  handRef: RefObject<HandState>
  handsEnabled: boolean
}

// Matches SCENE_OFFSET_X in HoloScene so the camera frames the offset content.
const LOOK_AT = new THREE.Vector3(2.4, 0.3, 0)

/**
 * One camera rig for everything. Spherical orbit around the hologram center.
 *
 * Mouse:  drag = rotate, wheel = zoom.
 * Hands:  open palm position = rotate (absolute, smoothed),
 *         pinch + move vertically = zoom.
 *
 * No OrbitControls — owning the camera directly avoids fighting between
 * input sources.
 */
export function CameraRig({ handRef, handsEnabled }: Props) {
  const { camera, gl } = useThree()
  const cur = useRef({ r: 7.5, theta: 0, phi: 1.12 })
  const tgt = useRef({ r: 7.5, theta: 0, phi: 1.12 })
  const pinchPrevY = useRef<number | null>(null)

  // Mouse + wheel fallback
  useEffect(() => {
    const el = gl.domElement
    let dragging = false
    let lx = 0
    let ly = 0
    const down = (e: PointerEvent) => {
      dragging = true
      lx = e.clientX
      ly = e.clientY
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      tgt.current.theta -= (e.clientX - lx) * 0.005
      tgt.current.phi = clamp(tgt.current.phi - (e.clientY - ly) * 0.004, 0.35, 1.45)
      lx = e.clientX
      ly = e.clientY
    }
    const up = (e: PointerEvent) => {
      dragging = false
      try { el.releasePointerCapture(e.pointerId) } catch { /* already released */ }
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      tgt.current.r = clamp(tgt.current.r * (1 + Math.sign(e.deltaY) * 0.09), 3.2, 18)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('wheel', wheel)
    }
  }, [gl])

  useFrame((_, dt) => {
    // Hand control (overrides nothing while no hand is present)
    const hand = handRef.current
    if (handsEnabled && hand?.present) {
      if (hand.pinching) {
        if (pinchPrevY.current !== null) {
          const dy = hand.palm.y - pinchPrevY.current
          tgt.current.r = clamp(tgt.current.r + dy * 32, 3.2, 18)
        }
        pinchPrevY.current = hand.palm.y
      } else {
        pinchPrevY.current = null
        // Absolute mapping: palm in the middle = default view
        tgt.current.theta = (0.5 - hand.palm.x) * 3.2
        tgt.current.phi = clamp(0.8 + (hand.palm.y - 0.45) * 1.6, 0.35, 1.45)
      }
    } else {
      pinchPrevY.current = null
    }

    // Smooth toward target — high k = snappy, low k = floaty
    const k = Math.min(1, dt * 9)
    cur.current.r = THREE.MathUtils.lerp(cur.current.r, tgt.current.r, k)
    cur.current.theta = THREE.MathUtils.lerp(cur.current.theta, tgt.current.theta, k)
    cur.current.phi = THREE.MathUtils.lerp(cur.current.phi, tgt.current.phi, k)

    const { r, theta, phi } = cur.current
    camera.position.set(
      LOOK_AT.x + r * Math.sin(phi) * Math.sin(theta),
      LOOK_AT.y + r * Math.cos(phi),
      LOOK_AT.z + r * Math.sin(phi) * Math.cos(theta),
    )
    camera.lookAt(LOOK_AT)
  })

  return null
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}
