import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard, Text, RoundedBox, Line } from '@react-three/drei'
import * as THREE from 'three'
import type { Candidate, DisplayToken } from './lessons'
import { ATTENTION_DEMO } from './lessons'

export const CYAN = '#4fd8ff'
export const GOLD = '#ffc46b'
export const GREEN = '#7cffb0'
export const DIM = '#88a6c4'

function chipText(t: string): string {
  if (!t) return '∅'
  if (/^\s+$/.test(t)) return '␣'
  const c = t.replace(/\n/g, '↵').trim()
  return c.length > 12 ? c.slice(0, 11) + '…' : c
}

/* small reusable label */
function Label({ children, position, size = 0.18, color = '#eaf3ff' }: { children: string; position: [number, number, number]; size?: number; color?: string }) {
  return (
    <Billboard position={position}>
      <Text fontSize={size} color={color} anchorX="center" anchorY="middle" outlineWidth={0.012} outlineColor="#05060a">
        {children}
      </Text>
    </Billboard>
  )
}

/* ================================================================== */
/* 1 — OVERVIEW : the loop at a glance                                 */
/* ================================================================== */

export function MechOverview() {
  const stages = ['Tokens', 'Meaning', 'Attention', 'Layers', 'Predict']
  const span = 5.5
  const xs = stages.map((_, i) => -span / 2 + (i / (stages.length - 1)) * span)
  const pulse = useRef<THREE.Mesh>(null)
  useFrame((s) => {
    if (!pulse.current) return
    const t = (s.clock.elapsedTime * 0.35) % 1
    pulse.current.position.x = -span / 2 + t * span
  })
  return (
    <group position={[0, 0.4, 0]}>
      {/* spine */}
      <Line points={[[-span / 2 - 0.6, 0, 0], [span / 2 + 0.6, 0, 0]]} color={CYAN} lineWidth={1.5} transparent opacity={0.4} />
      {stages.map((label, i) => (
        <group key={label} position={[xs[i], 0, 0]}>
          <mesh>
            <sphereGeometry args={[0.16, 20, 20]} />
            <meshStandardMaterial color={CYAN} emissive={CYAN} emissiveIntensity={1} />
          </mesh>
          <Label position={[0, 0.42, 0]} size={0.16} color="#bfe6ff">{label}</Label>
        </group>
      ))}
      {/* input + output caps */}
      <Label position={[-span / 2 - 1.1, 0, 0]} size={0.2} color={GOLD}>text in</Label>
      <Label position={[span / 2 + 1.1, 0, 0]} size={0.2} color={GREEN}>word out</Label>
      {/* travelling pulse */}
      <mesh ref={pulse}>
        <sphereGeometry args={[0.1, 12, 12]} />
        <meshStandardMaterial color="#fff" emissive={CYAN} emissiveIntensity={3} />
      </mesh>
      {/* loop-back arc */}
      <LoopArc span={span} />
    </group>
  )
}

function LoopArc({ span }: { span: number }) {
  const pts = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(span / 2 + 0.6, 0, 0),
      new THREE.Vector3(0, -1.9, 0),
      new THREE.Vector3(-span / 2 - 0.6, 0, 0),
    )
    return curve.getPoints(40)
  }, [span])
  return (
    <>
      <Line points={pts} color={GOLD} lineWidth={1.2} dashed dashSize={0.18} gapSize={0.12} transparent opacity={0.55} />
      <Label position={[0, -1.55, 0]} size={0.16} color={GOLD}>repeat for every word</Label>
    </>
  )
}

/* ================================================================== */
/* 2 — TOKENIZE : a word splits into pieces                           */
/* ================================================================== */

export function MechTokenize({ tokens }: { tokens: DisplayToken[] }) {
  // Always demonstrate the split with a clear example word, plus show the
  // user's real tokens beneath.
  const demo = ['un', 'believ', 'able']
  const split = useRef(0)
  const grp = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    split.current = Math.min(1, split.current + dt * 0.4)
    if (grp.current) {
      grp.current.children.forEach((c, i) => {
        const target = (i - 1) * 1.3 * split.current
        c.position.x = THREE.MathUtils.lerp(c.position.x, target, 0.1)
      })
    }
  })
  return (
    <group position={[0, 0.6, 0]}>
      <Label position={[0, 1.5, 0]} size={0.2} color={DIM}>“unbelievable”</Label>
      <group ref={grp} position={[0, 0.7, 0]}>
        {demo.map((p, i) => (
          <group key={i}>
            <RoundedBox args={[1.05, 0.6, 0.08]} radius={0.08}>
              <meshPhysicalMaterial color="#0a1c30" emissive="#10395e" emissiveIntensity={0.9} transparent opacity={0.95} />
            </RoundedBox>
            <Label position={[0, 0, 0.06]} size={0.22}>{p}</Label>
          </group>
        ))}
      </group>
      {/* user's real tokens row */}
      <Label position={[0, -0.55, 0]} size={0.14} color={DIM}>your prompt →</Label>
      <UserTokenRow tokens={tokens} y={-1.15} />
    </group>
  )
}

function UserTokenRow({ tokens, y }: { tokens: DisplayToken[]; y: number }) {
  const shown = tokens.slice(0, 8)
  const n = shown.length
  const spacing = Math.min(1.2, 7 / Math.max(1, n))
  return (
    <group position={[0, y, 0]}>
      {shown.map((t, i) => {
        const x = (i - (n - 1) / 2) * spacing
        return (
          <group key={i} position={[x, 0, 0]}>
            <RoundedBox args={[Math.max(0.7, chipText(t.text).length * 0.14 + 0.3), 0.5, 0.06]} radius={0.07}>
              <meshPhysicalMaterial color="#0a1c30" emissive="#143052" emissiveIntensity={0.7} transparent opacity={0.9} />
            </RoundedBox>
            <Label position={[0, 0.05, 0.05]} size={0.16}>{chipText(t.text)}</Label>
            <Label position={[0, -0.16, 0.05]} size={0.1} color={GOLD}>{String(t.id)}</Label>
          </group>
        )
      })}
    </group>
  )
}

/* ================================================================== */
/* 3 — EMBED : pieces become points in meaning space                  */
/* ================================================================== */

export function MechEmbed() {
  // king/queen/prince cluster together; banana far away
  const pts: { label: string; pos: [number, number, number]; color: string }[] = [
    { label: 'king', pos: [-0.8, 0.6, 0], color: CYAN },
    { label: 'queen', pos: [-0.3, 1.0, 0.3], color: CYAN },
    { label: 'prince', pos: [-1.1, 0.1, -0.3], color: CYAN },
    { label: 'banana', pos: [2.2, -0.8, 0.4], color: GOLD },
  ]
  const grp = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (grp.current) grp.current.rotation.y += dt * 0.18 })
  return (
    <group position={[0, 0.4, 0]}>
      {/* faint axes */}
      <Line points={[[-3, 0, 0], [3, 0, 0]]} color={DIM} lineWidth={0.5} transparent opacity={0.2} />
      <Line points={[[0, -1.6, 0], [0, 1.8, 0]]} color={DIM} lineWidth={0.5} transparent opacity={0.2} />
      <group ref={grp}>
        {pts.map((p) => (
          <group key={p.label} position={p.pos}>
            <mesh>
              <sphereGeometry args={[0.13, 18, 18]} />
              <meshStandardMaterial color={p.color} emissive={p.color} emissiveIntensity={1.2} />
            </mesh>
            <Label position={[0, 0.3, 0]} size={0.18} color={p.color === GOLD ? '#ffe6c4' : '#cfeaff'}>{p.label}</Label>
          </group>
        ))}
        {/* link the cluster */}
        <Line points={[[-0.8, 0.6, 0], [-0.3, 1.0, 0.3], [-1.1, 0.1, -0.3], [-0.8, 0.6, 0]]} color={CYAN} lineWidth={1} transparent opacity={0.35} />
      </group>
      <Label position={[-0.7, -1.9, 0]} size={0.15} color={DIM}>similar meaning = close together</Label>
    </group>
  )
}

/* ================================================================== */
/* 4 — ATTENTION : "it" matches "cat"                                 */
/* ================================================================== */

export function MechAttention() {
  const { words, focusIndex, weights } = ATTENTION_DEMO
  const n = words.length
  const span = 6.2
  const xs = words.map((_, i) => -span / 2 + (i / (n - 1)) * span)
  const fx = xs[focusIndex]

  return (
    <group position={[0, 0.4, 0]}>
      {/* words in a row */}
      {words.map((w, i) => {
        const isFocus = i === focusIndex
        const strong = weights[i] > 0.5
        return (
          <group key={i} position={[xs[i], 0, 0]}>
            <mesh>
              <sphereGeometry args={[isFocus ? 0.16 : 0.11, 18, 18]} />
              <meshStandardMaterial
                color={isFocus ? GOLD : strong ? GREEN : CYAN}
                emissive={isFocus ? GOLD : strong ? GREEN : CYAN}
                emissiveIntensity={isFocus ? 1.6 : strong ? 1.3 : 0.6}
              />
            </mesh>
            <Label position={[0, -0.4, 0]} size={0.16} color={isFocus ? '#ffe6c4' : strong ? '#d6ffe6' : '#bfe6ff'}>{w}</Label>
          </group>
        )
      })}
      {/* beams from focus word to others, thickness = weight */}
      {words.map((_, i) => {
        if (i === focusIndex || weights[i] <= 0.01) return null
        return <AttnBeam key={i} from={[fx, 0, 0]} to={[xs[i], 0, 0]} weight={weights[i]} />
      })}
      <Label position={[fx, 0.7, 0]} size={0.18} color={GOLD}>“it” asks: who am I about?</Label>
      <Label position={[xs[1], 1.15, 0]} size={0.16} color={GREEN}>strongest match → “cat”</Label>
    </group>
  )
}

function AttnBeam({ from, to, weight }: { from: [number, number, number]; to: [number, number, number]; weight: number }) {
  const pts = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, 0.9 + weight, 0))
    return new THREE.QuadraticBezierCurve3(a, mid, b).getPoints(30)
  }, [from, to, weight])
  const flow = useRef<THREE.Mesh>(null)
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map((p) => p.clone())), [pts])
  useFrame((s) => {
    if (!flow.current) return
    const t = (s.clock.elapsedTime * 0.6 + weight) % 1
    const p = curve.getPoint(1 - t) // flow from matched word back to "it"
    flow.current.position.copy(p)
  })
  const strong = weight > 0.5
  return (
    <group>
      <Line points={pts} color={strong ? GREEN : CYAN} lineWidth={Math.max(0.6, weight * 4)} transparent opacity={0.2 + weight * 0.6} />
      {strong && (
        <mesh ref={flow}>
          <sphereGeometry args={[0.07, 10, 10]} />
          <meshStandardMaterial color="#fff" emissive={GREEN} emissiveIntensity={3} />
        </mesh>
      )}
    </group>
  )
}

/* ================================================================== */
/* 5 — LAYERS : the deep stack                                        */
/* ================================================================== */

const STACK_H = 3.0
const STACK_BOT = -1.5

export function MechLayers({ layerCount, generating }: { layerCount: number; generating: boolean }) {
  const drawn = Math.min(layerCount, 48)
  return (
    <group>
      {Array.from({ length: drawn }).map((_, i) => {
        const frac = drawn > 1 ? i / (drawn - 1) : 0
        const y = STACK_BOT + frac * STACK_H
        const color = new THREE.Color().lerpColors(new THREE.Color(CYAN), new THREE.Color('#9d7cff'), frac)
        return (
          <mesh key={i} position={[0, y, 0]}>
            <boxGeometry args={[3.0, Math.max(0.014, (STACK_H / drawn) * 0.45), 1.9]} />
            <meshPhysicalMaterial color="#0a1c30" emissive={color} emissiveIntensity={0.5} transparent opacity={0.42} />
          </mesh>
        )
      })}
      <RisingPulse generating={generating} />
      <LayerCounter layerCount={layerCount} generating={generating} />
      <Label position={[0, STACK_BOT + STACK_H + 0.45, 0]} size={0.26} color="#cfe6ff">{`${layerCount} layers`}</Label>
    </group>
  )
}

function RisingPulse({ generating }: { generating: boolean }) {
  const ref = useRef<THREE.Mesh>(null)
  useFrame((s) => {
    if (!ref.current) return
    const t = (s.clock.elapsedTime * (generating ? 1.4 : 0.5)) % 1
    ref.current.position.y = STACK_BOT + t * STACK_H
    ;(ref.current.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.sin(t * Math.PI)
  })
  return (
    <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[3.0, 1.9]} />
      <meshBasicMaterial color={CYAN} transparent opacity={0.3} side={THREE.DoubleSide} />
    </mesh>
  )
}

function LayerCounter({ layerCount, generating }: { layerCount: number; generating: boolean }) {
  const ref = useRef<any>(null)
  useFrame((s) => {
    if (!ref.current) return
    const t = (s.clock.elapsedTime * (generating ? 1.4 : 0.5)) % 1
    const layer = Math.max(1, Math.min(layerCount, Math.ceil(t * layerCount)))
    ref.current.text = `Layer ${layer} / ${layerCount}`
  })
  return (
    <Billboard position={[2.3, STACK_BOT + STACK_H * 0.5, 0]}>
      <Text ref={ref} fontSize={0.2} color={GOLD} anchorX="left" anchorY="middle" outlineWidth={0.01} outlineColor="#05060a">
        {`Layer 1 / ${layerCount}`}
      </Text>
    </Billboard>
  )
}

/* ================================================================== */
/* 6 — PREDICT : score the whole vocabulary, pick one                 */
/* ================================================================== */

export function MechPredict({ candidates }: { candidates: Candidate[] }) {
  const top = candidates.slice(0, 5)
  // a field of faint dots = the rest of the ~49k vocabulary
  const field = useMemo(() => {
    const arr: [number, number, number][] = []
    let seed = 7
    for (let i = 0; i < 140; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      const x = ((seed / 0x7fffffff) * 2 - 1) * 3.4
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      const y = ((seed / 0x7fffffff) * 2 - 1) * 1.4 + 0.3
      seed = (seed * 1103515245 + 12345) & 0x7fffffff
      const z = ((seed / 0x7fffffff) * 2 - 1) * 0.8
      arr.push([x, y, z])
    }
    return arr
  }, [])

  return (
    <group position={[0, 0.3, 0]}>
      {/* dim vocabulary cloud */}
      {field.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.022, 6, 6]} />
          <meshBasicMaterial color={CYAN} transparent opacity={0.28} />
        </mesh>
      ))}
      <Label position={[0, 1.65, 0]} size={0.15} color={DIM}>every word in the dictionary gets a score…</Label>
      {/* top candidates as labelled % bars */}
      {top.map((c, i) => (
        <CandBar key={`${c.text}-${i}`} candidate={c} index={i} total={top.length} winner={i === 0} />
      ))}
    </group>
  )
}

function CandBar({ candidate, index, total, winner }: { candidate: Candidate; index: number; total: number; winner: boolean }) {
  const spacing = 1.4
  const x = (index - (total - 1) / 2) * spacing
  const h = 0.25 + candidate.prob * 2.0
  const ref = useRef<THREE.Group>(null)
  useFrame((s, dt) => {
    if (winner && ref.current) {
      const k = 1 + Math.sin(s.clock.elapsedTime * 3.5) * 0.05
      ref.current.scale.lerp(new THREE.Vector3(k, k, k), Math.min(1, dt * 8))
    }
  })
  const color = winner ? GOLD : CYAN
  return (
    <group position={[x, -1.0, 0]} ref={ref}>
      <mesh position={[0, h / 2, 0]}>
        <boxGeometry args={[0.5, h, 0.5]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={winner ? 1.6 : 0.7} transparent opacity={winner ? 1 : 0.85} />
      </mesh>
      <Label position={[0, h + 0.35, 0]} size={0.2} color={winner ? '#ffe6c4' : '#cfeaff'}>{chipText(candidate.text)}</Label>
      <Label position={[0, h + 0.12, 0]} size={0.15} color={winner ? GOLD : DIM}>{(candidate.prob * 100).toFixed(0) + '%'}</Label>
    </group>
  )
}

/* ================================================================== */
/* 7 — LOOP : the answer grows word by word                           */
/* ================================================================== */

export function MechLoop({ response, generating }: { response: string; generating: boolean }) {
  const words = useMemo(() => {
    const base = response && response.trim().length > 0 ? response.trim() : 'Sunlight scatters in the atmosphere'
    return base.split(/\s+/).filter(Boolean).slice(0, 10)
  }, [response])

  // reveal words progressively when not live (so it animates); show all when live
  const revealRef = useRef(0)
  useFrame((_, dt) => {
    const target = words.length
    if (generating) revealRef.current = target
    else revealRef.current = Math.min(target + 0.999, revealRef.current + dt * 1.2)
    if (revealRef.current > target + 0.5) revealRef.current = 0 // loop the demo
  })

  const n = words.length
  const spacing = Math.min(1.4, 8 / Math.max(1, n))
  return (
    <group position={[0, 0.3, 0]}>
      <WordRow words={words} spacing={spacing} revealRef={revealRef} />
      {/* loop ring */}
      <LoopRing />
      <Label position={[0, 1.5, 0]} size={0.16} color={GOLD}>add the word → run again</Label>
    </group>
  )
}

function WordRow({
  words,
  spacing,
  revealRef,
}: {
  words: string[]
  spacing: number
  revealRef: React.MutableRefObject<number>
}) {
  const n = words.length
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame(() => {
    const reveal = revealRef.current
    refs.current.forEach((g, i) => {
      if (!g) return
      const shown = i < reveal
      const newest = i === Math.floor(reveal) - 1
      const targetScale = shown ? (newest ? 1.18 : 1) : 0.001
      g.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.2)
    })
  })
  return (
    <group>
      {words.map((w, i) => {
        const x = (i - (n - 1) / 2) * spacing
        return (
          <group key={i} position={[x, 0, 0]} ref={(el) => (refs.current[i] = el)} scale={0.001}>
            <RoundedBox args={[Math.max(0.7, w.length * 0.14 + 0.3), 0.55, 0.06]} radius={0.07}>
              <meshPhysicalMaterial color="#1a1206" emissive="#5a3210" emissiveIntensity={0.8} transparent opacity={0.95} />
            </RoundedBox>
            <Label position={[0, 0, 0.05]} size={0.17} color="#ffe6c4">{w}</Label>
          </group>
        )
      })}
    </group>
  )
}

function LoopRing() {
  const ref = useRef<THREE.Group>(null)
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.z -= dt * 0.5 })
  const R = 2.5
  return (
    <group ref={ref} position={[0, 0, -0.4]}>
      <mesh>
        <torusGeometry args={[R, 0.016, 8, 96]} />
        <meshBasicMaterial color={GOLD} transparent opacity={0.35} />
      </mesh>
      <mesh position={[0, R, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.11, 0.3, 12]} />
        <meshBasicMaterial color={GOLD} transparent opacity={0.65} />
      </mesh>
    </group>
  )
}
