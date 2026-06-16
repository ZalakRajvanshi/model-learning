import { Suspense, useRef, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { CameraRig } from './CameraRig'
import { StepPrompt, StepTokens, StepVectors, StepStack, StepPredict, CYAN } from './StepContents'
import type { StepKey, Candidate, DisplayToken } from './steps'
import type { HandState } from '../hands/useHandTracking'

export type HoloData = {
  prompt: string
  tokens: DisplayToken[]
  candidates: Candidate[]
  response: string
  generating: boolean
}

type Props = {
  stepKey: StepKey
  data: HoloData
  handRef: RefObject<HandState>
  handsEnabled: boolean
}

export function HoloScene({ stepKey, data, handRef, handsEnabled }: Props) {
  return (
    <Canvas
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      dpr={[1, 1.5]}
      style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(ellipse at 50% 62%, #07142a 0%, #040a16 55%, #01030a 100%)',
        touchAction: 'none',
      }}
    >
      <PerspectiveCamera makeDefault position={[0, 2.5, 7.5]} fov={50} />
      <CameraRig handRef={handRef} handsEnabled={handsEnabled} />

      <ambientLight intensity={0.45} />
      <pointLight position={[0, 5, 2]} intensity={1.1} color={CYAN} distance={20} />
      <pointLight position={[4, 1, 4]} intensity={0.5} color="#ffc46b" distance={14} />

      <Suspense fallback={null}>
        <Stars radius={90} depth={40} count={1400} factor={2} saturation={0} fade speed={0.25} />
        <ProjectorBase />
        <HudRings />
        <StepStage key={stepKey}>
          {stepKey === 'prompt' && <StepPrompt prompt={data.prompt} />}
          {stepKey === 'tokens' && <StepTokens tokens={data.tokens} />}
          {stepKey === 'vectors' && <StepVectors tokens={data.tokens} />}
          {stepKey === 'stack' && <StepStack tokens={data.tokens} generating={data.generating} />}
          {stepKey === 'predict' && (
            <StepPredict candidates={data.candidates} response={data.response} generating={data.generating} />
          )}
        </StepStage>
      </Suspense>
    </Canvas>
  )
}

/** Pop-in transition: scales from 0.7 → 1 with a slight rise whenever the step changes. */
function StepStage({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  const t = useRef(0)
  useFrame((_, dt) => {
    if (!ref.current) return
    t.current = Math.min(1, t.current + dt * 2.6)
    const e = 1 - Math.pow(1 - t.current, 3) // ease-out cubic
    ref.current.scale.setScalar(0.7 + 0.3 * e)
    ref.current.position.y = 0.45 + (1 - e) * -0.3
  })
  return (
    <group ref={ref} position={[0, 0.45, 0]} scale={0.7}>
      {children}
    </group>
  )
}

/** Holographic projector base: concentric rings + radial spokes on the floor. */
function ProjectorBase() {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.12
  })
  return (
    <group position={[0, -1.7, 0]} ref={ref}>
      {[1.2, 2.1, 3.0].map((r, i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.008, 6, 80]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.3 - i * 0.07} />
        </mesh>
      ))}
      {/* radial spokes */}
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2
        return (
          <mesh key={`s${i}`} position={[Math.cos(a) * 2.1, 0, Math.sin(a) * 2.1]} rotation={[0, -a, Math.PI / 2]}>
            <cylinderGeometry args={[0.004, 0.004, 1.7, 4]} />
            <meshBasicMaterial color={CYAN} transparent opacity={0.12} />
          </mesh>
        )
      })}
      {/* soft glow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[3.2, 48]} />
        <meshBasicMaterial color="#06283f" transparent opacity={0.4} />
      </mesh>
    </group>
  )
}

/** Two slowly counter-rotating thin rings around the hologram — the Iron Man touch. */
function HudRings() {
  const a = useRef<THREE.Mesh>(null)
  const b = useRef<THREE.Mesh>(null)
  useFrame((_, dt) => {
    if (a.current) a.current.rotation.z += dt * 0.18
    if (b.current) b.current.rotation.z -= dt * 0.12
  })
  return (
    <group position={[0, 0.45, 0]}>
      <mesh ref={a} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[4.0, 0.012, 6, 96]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.28} />
      </mesh>
      <mesh ref={b} rotation={[Math.PI / 1.8, 0.3, 0]}>
        <torusGeometry args={[4.5, 0.008, 6, 96]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.16} />
      </mesh>
    </group>
  )
}
