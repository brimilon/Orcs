// Salón de la mazmorra: suelo, muros con vanos de puerta, pilares, antorchas
// y decoración procedural sembrada por la carta.

import { useMemo, useRef } from 'react'
import { Entity } from '@playcanvas/react'
import { Render, Light } from '@playcanvas/react/components'
import { useAppEvent, useMaterial } from '@playcanvas/react/hooks'
import type { Entity as PcEntity } from 'playcanvas'
import type { Dir, RoomCard } from '../game/types'
import { ROOM_SIZE, ROOM_SPACING, roomWorldPos } from '../game/dungeon'
import { mulberry32 } from './random'

const HALF = ROOM_SIZE / 2
const WALL_H = 2.6
const WALL_T = 0.5
const DOOR_W = 2.4

const SIDE_ROT: Record<Dir, number> = { N: 0, S: 180, E: 90, W: -90 }

/** Muro de un lado del salón, con vano de puerta opcional. */
function Wall({ side, hasDoor, stone }: { side: Dir; hasDoor: boolean; stone: ReturnType<typeof useMaterial> }) {
  const segLen = (ROOM_SIZE - DOOR_W) / 2
  const segOff = DOOR_W / 2 + segLen / 2
  return (
    <Entity name={`wall-${side}`} rotation={[0, SIDE_ROT[side], 0]}>
      {hasDoor ? (
        <>
          <Entity position={[-segOff, WALL_H / 2, HALF]} scale={[segLen, WALL_H, WALL_T]}>
            <Render type="box" material={stone} />
          </Entity>
          <Entity position={[segOff, WALL_H / 2, HALF]} scale={[segLen, WALL_H, WALL_T]}>
            <Render type="box" material={stone} />
          </Entity>
          {/* dintel sobre la puerta */}
          <Entity position={[0, WALL_H - 0.25, HALF]} scale={[DOOR_W, 0.5, WALL_T]}>
            <Render type="box" material={stone} />
          </Entity>
        </>
      ) : (
        <Entity position={[0, WALL_H / 2, HALF]} scale={[ROOM_SIZE, WALL_H, WALL_T]}>
          <Render type="box" material={stone} />
        </Entity>
      )}
    </Entity>
  )
}

/** Antorcha de pared con llama palpitante; la luz solo en salones cercanos. */
function Torch({ position, lit }: { position: [number, number, number]; lit: boolean }) {
  const flameRef = useRef<PcEntity>(null)
  const t = useRef(Math.random() * 10)
  const wood = useMaterial({ diffuse: '#4e342e' })
  const flame = useMaterial({ diffuse: '#ff9800', emissive: '#ff6f00' })

  useAppEvent('update', (dt) => {
    t.current += dt
    const f = flameRef.current
    if (!f) return
    const s = 1 + Math.sin(t.current * 9) * 0.18 + Math.sin(t.current * 23) * 0.08
    f.setLocalScale(0.22 * s, 0.4 * s, 0.22 * s)
  })

  return (
    <Entity name="torch" position={position}>
      <Entity position={[0, 0, 0]} scale={[0.08, 0.6, 0.08]}>
        <Render type="cylinder" material={wood} />
      </Entity>
      <Entity ref={flameRef} position={[0, 0.45, 0]} scale={[0.22, 0.4, 0.22]}>
        <Render type="cone" material={flame} />
      </Entity>
      {lit && (
        <Entity position={[0, 0.6, 0]}>
          <Light type="omni" color="#ffb066" intensity={0.9} range={7} />
        </Entity>
      )}
    </Entity>
  )
}

interface DecorSpec {
  type: 'barril' | 'caja' | 'escombro' | 'huesos'
  x: number
  z: number
  rot: number
  s: number
}

function buildDecor(seed: number): DecorSpec[] {
  const rng = mulberry32(seed)
  const items: DecorSpec[] = []
  const count = 2 + Math.floor(rng() * 4)
  const types: DecorSpec['type'][] = ['barril', 'caja', 'escombro', 'huesos']
  for (let i = 0; i < count; i++) {
    // pegado a los muros para no estorbar a las fichas
    const along = (rng() * 2 - 1) * (HALF - 1.6)
    const side = Math.floor(rng() * 4)
    const inset = HALF - 1.1
    const [x, z] =
      side === 0 ? [along, inset] : side === 1 ? [along, -inset] : side === 2 ? [inset, along] : [-inset, along]
    items.push({ type: types[Math.floor(rng() * types.length)], x, z, rot: rng() * 360, s: 0.8 + rng() * 0.4 })
  }
  return items
}

function Decor({ spec }: { spec: DecorSpec }) {
  const barrel = useMaterial({ diffuse: '#795548' })
  const crate = useMaterial({ diffuse: '#8d6e63' })
  const rubble = useMaterial({ diffuse: '#616161' })
  const bone = useMaterial({ diffuse: '#e8e4d8' })
  switch (spec.type) {
    case 'barril':
      return (
        <Entity position={[spec.x, 0.35 * spec.s, spec.z]} scale={[0.55 * spec.s, 0.7 * spec.s, 0.55 * spec.s]}>
          <Render type="cylinder" material={barrel} />
        </Entity>
      )
    case 'caja':
      return (
        <Entity position={[spec.x, 0.3 * spec.s, spec.z]} rotation={[0, spec.rot, 0]} scale={[0.6 * spec.s, 0.6 * spec.s, 0.6 * spec.s]}>
          <Render type="box" material={crate} />
        </Entity>
      )
    case 'escombro':
      return (
        <Entity position={[spec.x, 0.15, spec.z]} rotation={[0, spec.rot, 0]}>
          <Entity scale={[0.5, 0.3, 0.4]}>
            <Render type="box" material={rubble} />
          </Entity>
          <Entity position={[0.35, -0.05, 0.2]} scale={[0.3, 0.2, 0.25]}>
            <Render type="box" material={rubble} />
          </Entity>
        </Entity>
      )
    case 'huesos':
      return (
        <Entity position={[spec.x, 0.06, spec.z]} rotation={[0, spec.rot, 0]}>
          <Entity scale={[0.5, 0.08, 0.1]}>
            <Render type="box" material={bone} />
          </Entity>
          <Entity position={[0.15, 0, 0.15]} rotation={[0, 50, 0]} scale={[0.4, 0.08, 0.09]}>
            <Render type="box" material={bone} />
          </Entity>
          <Entity position={[-0.1, 0.05, -0.05]} scale={[0.16, 0.16, 0.16]}>
            <Render type="sphere" material={bone} />
          </Entity>
        </Entity>
      )
  }
}

/** Altar/cofre para salas de prueba. */
function Altar() {
  const stone = useMaterial({ diffuse: '#455a64' })
  const gold = useMaterial({ diffuse: '#c9a227', emissive: '#7a5c00' })
  const glowRef = useRef<PcEntity>(null)
  const t = useRef(0)
  useAppEvent('update', (dt) => {
    t.current += dt
    glowRef.current?.setLocalPosition(0, 1.15 + Math.sin(t.current * 2) * 0.08, 0)
  })
  return (
    <Entity name="altar" position={[0, 0, 1.9]}>
      <Entity position={[0, 0.4, 0]} scale={[1.1, 0.8, 0.8]}>
        <Render type="box" material={stone} />
      </Entity>
      <Entity ref={glowRef} position={[0, 1.15, 0]} scale={[0.3, 0.3, 0.3]}>
        <Render type="sphere" material={gold} />
      </Entity>
    </Entity>
  )
}

/** Pinchos que delatan un salón con trampa (una vez revelado). */
function Spikes({ seed }: { seed: number }) {
  const metal = useMaterial({ diffuse: '#9e9e9e', metalness: 0.8, useMetalness: true })
  const rng = mulberry32(seed + 7)
  const spikes = Array.from({ length: 6 }, () => ({
    x: (rng() * 2 - 1) * 1.6,
    z: (rng() * 2 - 1) * 1.6,
  }))
  return (
    <Entity name="spikes">
      {spikes.map((s, i) => (
        <Entity key={i} position={[s.x, 0.25, s.z]} scale={[0.15, 0.5, 0.15]}>
          <Render type="cone" material={metal} />
        </Entity>
      ))}
    </Entity>
  )
}

export function RoomModel({
  card,
  pos,
  doors,
  lit,
}: {
  card: RoomCard
  pos: [number, number]
  doors: Dir[]
  lit: boolean
}) {
  const [wx, , wz] = roomWorldPos(pos)
  const tint = useMemo(() => {
    const rng = mulberry32(card.seed)
    const base = card.isBoss ? 0.3 : 0.4 + rng() * 0.1
    const hex = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0')
    return `#${hex(base * (card.isBoss ? 1.15 : 1))}${hex(base * 0.97)}${hex(base * 1.08)}`
  }, [card.seed, card.isBoss])
  const floorMat = useMaterial({ diffuse: tint })
  const stone = useMaterial({ diffuse: card.isBoss ? '#3a2a3f' : '#4a4a55' })
  const pillar = useMaterial({ diffuse: '#5a5a66' })
  const decor = useMemo(() => buildDecor(card.seed), [card.seed])

  const sides: Dir[] = ['N', 'S', 'E', 'W']
  const doorSides = new Set(doors)
  const corner = HALF - 0.6

  return (
    <Entity name={`room-${card.id}`} position={[wx, 0, wz]}>
      {/* suelo */}
      <Entity position={[0, -0.25, 0]} scale={[ROOM_SIZE + 0.6, 0.5, ROOM_SIZE + 0.6]}>
        <Render type="box" material={floorMat} />
      </Entity>
      {/* muros */}
      {sides.map((s) => (
        <Wall key={s} side={s} hasDoor={doorSides.has(s)} stone={stone} />
      ))}
      {/* pilares en las esquinas */}
      {[[-corner, -corner], [corner, -corner], [-corner, corner], [corner, corner]].map(([px, pz], i) => (
        <Entity key={i} position={[px, WALL_H / 2, pz]} scale={[0.55, WALL_H, 0.55]}>
          <Render type="cylinder" material={pillar} />
        </Entity>
      ))}
      {/* antorchas en dos esquinas opuestas */}
      <Torch position={[-corner + 0.7, 1.5, -corner + 0.7]} lit={lit} />
      <Torch position={[corner - 0.7, 1.5, corner - 0.7]} lit={lit} />
      {/* decoración común */}
      {decor.map((d, i) => (
        <Decor key={i} spec={d} />
      ))}
      {/* decoración según el evento del salón */}
      {card.event.type === 'prueba' && <Altar />}
      {card.event.type === 'trampa' && <Spikes seed={card.seed} />}
    </Entity>
  )
}

/** Pasillo corto entre dos celdas conectadas. */
export function Corridor({ from, to }: { from: [number, number]; to: [number, number] }) {
  const floor = useMaterial({ diffuse: '#3c3c46' })
  const wall = useMaterial({ diffuse: '#44444f' })
  const [ax, , az] = roomWorldPos(from)
  const [bx, , bz] = roomWorldPos(to)
  const mx = (ax + bx) / 2
  const mz = (az + bz) / 2
  const horizontal = Math.abs(bx - ax) > Math.abs(bz - az)
  const len = ROOM_SPACING - ROOM_SIZE + 1
  const rotY = horizontal ? 90 : 0
  return (
    <Entity name={`corridor-${from.join(',')}-${to.join(',')}`} position={[mx, 0, mz]} rotation={[0, rotY, 0]}>
      <Entity position={[0, -0.25, 0]} scale={[DOOR_W, 0.5, len]}>
        <Render type="box" material={floor} />
      </Entity>
      <Entity position={[-(DOOR_W / 2 + 0.25), WALL_H / 2, 0]} scale={[0.5, WALL_H, len]}>
        <Render type="box" material={wall} />
      </Entity>
      <Entity position={[DOOR_W / 2 + 0.25, WALL_H / 2, 0]} scale={[0.5, WALL_H, len]}>
        <Render type="box" material={wall} />
      </Entity>
    </Entity>
  )
}
