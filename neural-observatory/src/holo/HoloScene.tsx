import { Suspense, useRef, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Stars, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { CameraRig } from './CameraRig'
import {
  MechOverview,
  MechTokenize,
  MechEmbed,
  MechAttention,
  MechLayers,
  MechPredict,
  MechLoop,
  CYAN,
} from './Mechanisms'
import type { LessonKey, Candidate, DisplayToken } from './lessons'
import type { HandState } from '../hands/useHandTracking'

export type HoloData = {
  prompt: string
  tokens: DisplayToken[]
  candidates: Candidate[]
  response: string
  generating: boolean
  /** real layer count of the model (falls back to a typical small-model value) */
  layerCount: number
}

type Props = {
  stepKey: LessonKey
  data: HoloData
  handRef: RefObject<HandState>
  handsEnabled: boolean
}

/** Content sits to the right of center so the left lesson panel never covers it. */
const SCENE_OFFSET_X = 2.4

export function HoloScene({ stepKey, data, handRef, handsEnabled }: Props) {
  return (
    <Canvas
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      dpr={[1, 1.5]}
      style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(ellipse at 62% 60%, #07142a 0%, #040a16 55%, #01030a 100%)',
        touchAction: 'none',
      }}
    >
      <PerspectiveCamera makeDefault position={[0, 2.5, 7.8]} fov={50} />
      <CameraRig handRef={handRef} handsEnabled={handsEnabled} />

      <ambientLight intensity={0.5} />
      <pointLight position={[2, 5, 3]} intensity={1.1} color={CYAN} distance={22} />
      <pointLight position={[5, 1, 4]} intensity={0.5} color="#ffc46b" distance={14} />

      <Suspense fallback={null}>
        <Stars radius={90} depth={40} count={600} factor={2} saturation={0} fade speed={0.2} />
        <group position={[SCENE_OFFSET_X, 0, 0]}>
          <ProjectorBase />
          <StepStage key={stepKey}>
            {stepKey === 'overview' && <MechOverview />}
            {stepKey === 'tokenize' && <MechTokenize tokens={data.tokens} />}
            {stepKey === 'embed' && <MechEmbed />}
            {stepKey === 'attention' && <MechAttention />}
            {stepKey === 'layers' && <MechLayers layerCount={data.layerCount} generating={data.generating} />}
            {stepKey === 'predict' && <MechPredict candidates={data.candidates} />}
            {stepKey === 'loop' && <MechLoop response={data.response} generating={data.generating} />}
          </StepStage>
        </group>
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

/** Holographic projector base: one calm ring + a soft glow disc on the floor. */
function ProjectorBase() {
  return (
    <group position={[0, -1.7, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.6, 0.006, 6, 80]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.22} />
      </mesh>
      {/* soft glow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <circleGeometry args={[3.0, 48]} />
        <meshBasicMaterial color="#06283f" transparent opacity={0.32} />
      </mesh>
    </group>
  )
}
