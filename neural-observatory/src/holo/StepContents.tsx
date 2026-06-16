import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, Text, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'
import type { Candidate, DisplayToken } from './steps'

export const CYAN = '#4fd8ff'
export const GOLD = '#ffc46b'
export const DIM = '#8fb8d8'

/* ------------------------------------------------------------------ */
/* STEP 1 — PROMPT                                                     */
/* ------------------------------------------------------------------ */

export function StepPrompt({ prompt }: { prompt: string }) {
  const ref = useRef<THREE.Group>(null)
  useFrame((s) => {
    if (ref.current) ref.current.position.y = Math.sin(s.clock.elapsedTime * 0.8) * 0.06
  })
  return (
    <group ref={ref}>
      <Billboard>
        <RoundedBox args={[5.2, 1.7, 0.08]} radius={0.12}>
          <meshPhysicalMaterial
            color="#0a1c30"
            emissive="#10395e"
            emissiveIntensity={0.5}
            transparent
            opacity={0.85}
            roughness={0.25}
          />
        </RoundedBox>
        <Text
          position={[0, 0, 0.06]}
          fontSize={0.34}
          color="#eaf6ff"
          anchorX="center"
          anchorY="middle"
          maxWidth={4.6}
          textAlign="center"
        >
          {prompt}
        </Text>
        {/* glow frame */}
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[5.4, 1.9]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.05} />
        </mesh>
      </Billboard>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* STEP 2 — TOKENS                                                     */
/* ------------------------------------------------------------------ */

export function StepTokens({ tokens }: { tokens: DisplayToken[] }) {
  const shown = tokens.slice(0, 12)
  const n = shown.length
  return (
    <group>
      {shown.map((t, i) => (
        <TokenChip key={i} token={t} index={i} total={n} />
      ))}
      <Billboard position={[0, -1.5, 0]}>
        <Text fontSize={0.2} color={DIM} anchorX="center" anchorY="middle">
          {tokens.length} tokens — the number below each chip is its dictionary ID
        </Text>
      </Billboard>
    </group>
  )
}

function TokenChip({ token, index, total }: { token: DisplayToken; index: number; total: number }) {
  const ref = useRef<THREE.Group>(null)
  const spacing = Math.min(1.5, 7.5 / total)
  const x = (index - (total - 1) / 2) * spacing
  useFrame((s) => {
    if (ref.current) {
      ref.current.position.y = Math.sin(s.clock.elapsedTime * 1.1 + index * 0.7) * 0.09
    }
  })
  const display = formatToken(token.text)
  const w = Math.max(0.8, display.length * 0.16 + 0.35)
  return (
    <group position={[x, 0, 0]} ref={ref}>
      <Billboard>
        <RoundedBox args={[w, 0.72, 0.06]} radius={0.09}>
          <meshPhysicalMaterial
            color="#0a1c30"
            emissive={index % 2 === 0 ? '#0f3a5e' : '#143052'}
            emissiveIntensity={0.8}
            transparent
            opacity={0.92}
          />
        </RoundedBox>
        <Text position={[0, 0.12, 0.05]} fontSize={0.24} color="#eaf6ff" anchorX="center" anchorY="middle">
          {display}
        </Text>
        <Text position={[0, -0.18, 0.05]} fontSize={0.13} color={GOLD} anchorX="center" anchorY="middle">
          {token.id}
        </Text>
      </Billboard>
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* STEP 3 — VECTORS                                                    */
/* ------------------------------------------------------------------ */

const DIMS = 10

export function StepVectors({ tokens }: { tokens: DisplayToken[] }) {
  const shown = tokens.slice(0, 6)
  const n = shown.length
  return (
    <group>
      {shown.map((t, i) => (
        <VectorColumn key={i} text={t.text} index={i} total={n} />
      ))}
      <Billboard position={[0, -2.1, 0]}>
        <Text fontSize={0.18} color={DIM} anchorX="center" anchorY="middle">
          hundreds of numbers per token — 10 shown
        </Text>
      </Billboard>
    </group>
  )
}

function VectorColumn({ text, index, total }: { text: string; index: number; total: number }) {
  const spacing = Math.min(1.7, 8 / total)
  const x = (index - (total - 1) / 2) * spacing

  // deterministic pseudo-embedding from the token text
  const values = useMemo(() => {
    let seed = 0
    for (const c of text) seed = (seed * 31 + c.charCodeAt(0)) & 0x7fffffff
    const out: number[] = []
    for (let d = 0; d < DIMS; d++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      out.push((seed / 0x7fffffff) * 2 - 1)
    }
    return out
  }, [text])

  return (
    <group position={[x, 0, 0]}>
      {/* token label at top */}
      <Billboard position={[0, 1.5, 0]}>
        <Text fontSize={0.22} color="#eaf6ff" anchorX="center" anchorY="middle">
          {formatToken(text)}
        </Text>
      </Billboard>
      {/* connecting beam */}
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.7, 6]} />
        <meshBasicMaterial color={CYAN} transparent opacity={0.4} />
      </mesh>
      {/* number column */}
      {values.map((v, d) => {
        const y = 0.5 - d * 0.32
        return (
          <Billboard key={d} position={[0, y, 0]}>
            <Text
              fontSize={0.16}
              color={v > 0 ? CYAN : '#ff9fb0'}
              anchorX="center"
              anchorY="middle"
              fillOpacity={0.45 + Math.abs(v) * 0.55}
            >
              {v >= 0 ? '+' : ''}{v.toFixed(1)}
            </Text>
          </Billboard>
        )
      })}
    </group>
  )
}

/* ------------------------------------------------------------------ */
/* STEP 4 — LAYER STACK                                                */
/* ------------------------------------------------------------------ */

const SLABS = 6

export function StepStack({ tokens, generating }: { tokens: DisplayToken[]; generating: boolean }) {
  return (
    <group>
      {Array.from({ length: SLABS }).map((_, i) => (
        <Slab key={i} index={i} />
      ))}
      <RisingPulse generating={generating} />
      <RisingTokens tokens={tokens} generating={generating} />
      <Billboard position={[0, -1.9, 0]}>
        <Text fontSize={0.18} color={DIM} anchorX="center" anchorY="middle">
          your words rise through the layers — each one updating what it means
        </Text>
      </Billboard>
    </group>
  )
}

/** The user's actual tokens as glowing dots that rise through the slabs and loop. */
function RisingTokens({ tokens, generating }: { tokens: DisplayToken[]; generating: boolean }) {
  const shown = tokens.slice(0, 6)
  const n = shown.length
  return (
    <group>
      {shown.map((t, i) => (
        <RisingToken key={i} text={t.text} index={i} total={n} generating={generating} />
      ))}
    </group>
  )
}

function RisingToken({
  text,
  index,
  total,
  generating,
}: {
  text: string
  index: number
  total: number
  generating: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  const spacing = Math.min(0.55, 3.2 / total)
  const x = (index - (total - 1) / 2) * spacing
  useFrame((s) => {
    if (!ref.current) return
    const speed = generating ? 0.5 : 0.18
    const phase = (s.clock.elapsedTime * speed + index * 0.13) % 1
    ref.current.position.y = -1.35 + phase * 3.1
    // brighten as it rises: "meaning accumulates"
    const mesh = ref.current.children[0] as THREE.Mesh | undefined
    if (mesh) {
      const m = mesh.material as THREE.MeshStandardMaterial
      m.emissiveIntensity = 0.5 + phase * 2.2
    }
    ref.current.scale.setScalar(0.85 + phase * 0.3)
  })
  return (
    <group position={[x, 0, 0]} ref={ref}>
      <mesh>
        <sphereGeometry args={[0.09, 14, 14]} />
        <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.8} />
      </mesh>
      <Billboard position={[0, 0.2, 0]}>
        <Text fontSize={0.13} color="#ffe8c8" anchorX="center" anchorY="middle">
          {formatToken(text)}
        </Text>
      </Billboard>
    </group>
  )
}

function Slab({ index }: { index: number }) {
  const y = -1.2 + index * 0.55
  return (
    <group position={[0, y, 0]}>
      <RoundedBox args={[3.6, 0.16, 2.3]} radius={0.05}>
        <meshPhysicalMaterial
          color="#0a1c30"
          emissive="#10395e"
          emissiveIntensity={0.6}
          transparent
          opacity={0.5}
          roughness={0.3}
        />
      </RoundedBox>
      {/* edge glow */}
      <mesh>
        <boxGeometry args={[3.64, 0.18, 2.34]} />
        <meshBasicMaterial color={CYAN} wireframe transparent opacity={0.25} />
      </mesh>
      <Billboard position={[2.25, 0, 0]}>
        <Text fontSize={0.16} color={DIM} anchorX="left" anchorY="middle">
          layer {index + 1}
        </Text>
      </Billboard>
    </group>
  )
}

function RisingPulse({ generating }: { generating: boolean }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((s) => {
    if (!ref.current) return
    const speed = generating ? 1.4 : 0.5
    const t = (s.clock.elapsedTime * speed) % 1
    ref.current.position.y = -1.4 + t * 3.2
    const m = ref.current.material as THREE.MeshBasicMaterial
    m.opacity = 0.5 * Math.sin(t * Math.PI)
  })
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.6, 2.3]} />
      <meshBasicMaterial color={CYAN} transparent opacity={0.3} side={THREE.DoubleSide} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ */
/* STEP 5 — PREDICTION                                                 */
/* ------------------------------------------------------------------ */

export function StepPredict({
  candidates,
  response,
  generating,
}: {
  candidates: Candidate[]
  response: string
  generating: boolean
}) {
  const top = candidates.slice(0, 5)
  const n = top.length
  return (
    <group>
      {top.map((c, i) => (
        <CandidateOrb key={`${c.text}-${i}`} candidate={c} index={i} total={n} isWinner={i === 0} />
      ))}
      {/* loop-back hint above the orbs */}
      <Billboard position={[0, 1.6, 0]}>
        <Text fontSize={0.17} color={DIM} anchorX="center" anchorY="middle">
          ↻ winner joins the answer → whole loop repeats for the next word
        </Text>
      </Billboard>
      {/* response plate below */}
      <Billboard position={[0, -1.8, 0]}>
        <RoundedBox args={[6.4, 1.1, 0.06]} radius={0.1}>
          <meshPhysicalMaterial color="#1a1206" emissive="#3a2410" emissiveIntensity={0.7} transparent opacity={0.85} />
        </RoundedBox>
        <Text
          position={[0, 0, 0.05]}
          fontSize={0.19}
          color="#ffe8c8"
          anchorX="center"
          anchorY="middle"
          maxWidth={5.9}
          textAlign="center"
        >
          {response ? truncateTail(response, 160) : generating ? '…' : 'the answer builds here, one word at a time'}
        </Text>
      </Billboard>
    </group>
  )
}

function CandidateOrb({
  candidate,
  index,
  total,
  isWinner,
}: {
  candidate: Candidate
  index: number
  total: number
  isWinner: boolean
}) {
  const ref = useRef<THREE.Group>(null)
  const spacing = Math.min(1.8, 8.5 / total)
  const x = (index - (total - 1) / 2) * spacing
  const size = 0.18 + Math.sqrt(candidate.prob) * 0.55
  const color = isWinner ? GOLD : CYAN

  useFrame((s, dt) => {
    if (!ref.current) return
    if (isWinner) {
      const pulse = 1 + Math.sin(s.clock.elapsedTime * 3.5) * 0.07
      ref.current.scale.lerp(new THREE.Vector3(pulse, pulse, pulse), Math.min(1, dt * 8))
    }
  })

  return (
    <group position={[x, 0.4, 0]} ref={ref}>
      <mesh>
        <sphereGeometry args={[size, 24, 24]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={isWinner ? 1.8 : 0.7}
          transparent
          opacity={isWinner ? 1 : 0.8}
        />
      </mesh>
      {isWinner && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[size + 0.12, 0.015, 8, 48]} />
          <meshBasicMaterial color={GOLD} transparent opacity={0.7} />
        </mesh>
      )}
      <Billboard position={[0, size + 0.32, 0]}>
        <Text fontSize={0.2} color={isWinner ? '#ffeacc' : '#cfeaff'} anchorX="center" anchorY="middle">
          {formatToken(candidate.text)}
        </Text>
      </Billboard>
      <Billboard position={[0, -size - 0.26, 0]}>
        <Text fontSize={0.17} color={isWinner ? GOLD : DIM} anchorX="center" anchorY="middle">
          {(candidate.prob * 100).toFixed(0)}%
        </Text>
      </Billboard>
    </group>
  )
}

/* ------------------------------------------------------------------ */

function formatToken(t: string): string {
  if (!t) return '∅'
  if (/^\s+$/.test(t)) return '␣'
  const clean = t.replace(/\n/g, '↵')
  return clean.length > 10 ? clean.slice(0, 9) + '…' : clean
}

function truncateTail(s: string, max: number): string {
  return s.length > max ? '…' + s.slice(s.length - max) : s
}
