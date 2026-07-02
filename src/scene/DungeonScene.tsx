// Escena 3D completa: salones colocados en la rejilla, pasillos, flechas de
// dirección clicables en las puertas, fichas de héroes y el monstruo activo.

import { useEffect, useRef, useState } from 'react'
import { Application, Entity } from '@playcanvas/react'
import { Light, Render } from '@playcanvas/react/components'
import { useAppEvent, useMaterial } from '@playcanvas/react/hooks'
import { FILLMODE_NONE, RESOLUTION_AUTO, type Entity as PcEntity } from 'playcanvas'
import type { Dir, GameState, MonsterInstance } from '../game/types'
import type { Action } from '../game/reducer'
import { cellKey, DIRS, edgeKey, neighborCell, roomWorldPos, ROOM_SIZE } from '../game/dungeon'
import { Atmosphere } from './Atmosphere'
import { CameraRig } from './CameraRig'
import { Corridor, RoomModel } from './RoomModel'
import { HeroToken } from './HeroToken'
import { MonsterToken } from './MonsterToken'

const DIR_ROT: Record<Dir, number> = { N: 0, E: 90, S: 180, W: -90 }

/**
 * Flecha flotante en el vano de una puerta: parte del escenario, se puede
 * pulsar para avanzar en esa dirección. Dorada si conduce a lo desconocido,
 * azulada si vuelve a un salón explorado.
 */
function DoorArrow({
  center,
  dir,
  explored,
  onMove,
}: {
  center: [number, number, number]
  dir: Dir
  explored: boolean
  onMove: (dir: Dir) => void
}) {
  const bobRef = useRef<PcEntity>(null)
  const t = useRef(Math.random() * 10)
  const [hover, setHover] = useState(false)
  const color = explored ? '#4dd0e1' : '#ffd54f'
  const emissive = explored ? (hover ? '#00e5ff' : '#00838f') : hover ? '#ffca28' : '#b8860b'
  const mat = useMaterial({ diffuse: color, emissive })
  const discMat = useMaterial({ diffuse: '#000000', emissive, opacity: 0.55, blendType: 2 })

  useAppEvent('update', (dt) => {
    t.current += dt
    const b = bobRef.current
    if (!b) return
    // late y avanza hacia la puerta, invitando a cruzarla
    const pulse = Math.sin(t.current * 2.6) * 0.22
    b.setLocalPosition(0, 0.1 + Math.sin(t.current * 2) * 0.08, pulse)
    const s = hover ? 1.25 : 1
    b.setLocalScale(s, s, s)
  })

  const dist = ROOM_SIZE / 2 - 0.4
  return (
    <Entity
      name={`arrow-${dir}`}
      position={[center[0], 1.1, center[2]]}
      rotation={[0, DIR_ROT[dir], 0]}
    >
      <Entity position={[0, 0, dist]}>
        {/* zona clicable generosa e invisible alrededor de la flecha */}
        <Entity
          onClick={() => onMove(dir)}
          onPointerOver={() => setHover(true)}
          onPointerOut={() => setHover(false)}
        >
          <Entity ref={bobRef}>
            {/* punta de flecha: dos aspas anguladas formando un cheurón */}
            <Entity position={[0.28, 0, -0.18]} rotation={[0, -38, 0]} scale={[0.75, 0.16, 0.16]}>
              <Render type="box" material={mat} />
            </Entity>
            <Entity position={[-0.28, 0, -0.18]} rotation={[0, 38, 0]} scale={[0.75, 0.16, 0.16]}>
              <Render type="box" material={mat} />
            </Entity>
            <Entity position={[0.28, 0, -0.62]} rotation={[0, -38, 0]} scale={[0.75, 0.16, 0.16]}>
              <Render type="box" material={mat} />
            </Entity>
            <Entity position={[-0.28, 0, -0.62]} rotation={[0, 38, 0]} scale={[0.75, 0.16, 0.16]}>
              <Render type="box" material={mat} />
            </Entity>
          </Entity>
          {/* disco tenue en el suelo bajo la flecha */}
          <Entity position={[0, -1, 0]} scale={[1.5, 0.03, 1.5]}>
            <Render type="cylinder" material={discMat} />
          </Entity>
        </Entity>
        <Entity position={[0, 0.4, 0]}>
          <Light type="omni" color={color} intensity={hover ? 1.1 : 0.55} range={4.5} />
        </Entity>
      </Entity>
    </Entity>
  )
}

export function DungeonScene({ state, dispatch }: { state: GameState; dispatch: (a: Action) => void }) {
  const center = roomWorldPos(state.currentPos)
  const inCombat = state.phase.t === 'combat'
  const monster = state.phase.t === 'combat' ? state.phase.combat.monster : null
  const lastRoll = state.phase.t === 'combat' ? state.phase.combat.lastRoll : undefined
  const canMove = state.phase.t === 'explore'

  const occupied = new Set(state.placed.map((r) => cellKey(r.pos)))
  const openEdges = new Set(state.edges)

  // el monstruo ataca cuando baja la vida total del grupo estando en combate
  const partyHp = state.heroes.reduce((s, h) => s + h.hp, 0)
  const prevPartyHp = useRef(partyHp)
  const [monsterAttackSeq, setMonsterAttackSeq] = useState(0)
  useEffect(() => {
    if (inCombat && partyHp < prevPartyHp.current) setMonsterAttackSeq((s) => s + 1)
    prevPartyHp.current = partyHp
  }, [partyHp, inCombat])

  // conserva el último monstruo un instante para su animación de muerte
  const [dying, setDying] = useState<{ monster: MonsterInstance; center: [number, number, number] } | null>(null)
  const prevMonster = useRef<MonsterInstance | null>(null)
  useEffect(() => {
    if (!monster && prevMonster.current && state.phase.t !== 'defeat') {
      const dead = { ...prevMonster.current, hp: 0 }
      setDying({ monster: dead, center })
      const timer = setTimeout(() => setDying(null), 1100)
      prevMonster.current = null
      return () => clearTimeout(timer)
    }
    prevMonster.current = monster
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monster])

  // pasillos entre pares de salones colocados y conectados
  const corridors: { from: [number, number]; to: [number, number]; key: string }[] = []
  for (const room of state.placed) {
    for (const d of ['N', 'E'] as Dir[]) {
      const n = neighborCell(room.pos, d)
      if (occupied.has(cellKey(n)) && openEdges.has(edgeKey(room.pos, n))) {
        corridors.push({ from: room.pos, to: n, key: edgeKey(room.pos, n) })
      }
    }
  }

  return (
    <Application fillMode={FILLMODE_NONE} resolutionMode={RESOLUTION_AUTO}>
      <Atmosphere />
      <Entity name="key-light" rotation={[-55, 30, 0]}>
        <Light type="directional" color="#cfd4ff" intensity={0.75} castShadows shadowDistance={45} />
      </Entity>
      <CameraRig target={center} />

      {state.placed.map((room) => {
        const doors = DIRS.filter((d) => openEdges.has(edgeKey(room.pos, neighborCell(room.pos, d))))
        const isNear =
          Math.abs(room.pos[0] - state.currentPos[0]) + Math.abs(room.pos[1] - state.currentPos[1]) <= 1
        return <RoomModel key={room.card.id} card={room.card} pos={room.pos} doors={doors} lit={isNear} />
      })}
      {corridors.map((c) => (
        <Corridor key={c.key} from={c.from} to={c.to} />
      ))}

      {canMove &&
        DIRS.filter((d) => openEdges.has(edgeKey(state.currentPos, neighborCell(state.currentPos, d)))).map((d) => (
          <DoorArrow
            key={`${cellKey(state.currentPos)}-${d}`}
            center={center}
            dir={d}
            explored={occupied.has(cellKey(neighborCell(state.currentPos, d)))}
            onMove={(dir) => dispatch({ type: 'MOVE', dir })}
          />
        ))}

      {state.heroes.map((hero, i) => {
        const side = i === 0 ? -1.1 : 1.1
        const target: [number, number, number] = inCombat
          ? [center[0] + side, 0, center[2] - 1.8]
          : [center[0] + side, 0, center[2] - 0.5]
        return (
          <HeroToken
            key={hero.def.id}
            hero={hero}
            target={target}
            attackSeq={lastRoll && lastRoll.heroIdx === i ? lastRoll.seq : 0}
          />
        )
      })}

      {monster && (
        <MonsterToken
          monster={monster}
          position={[center[0], 0, center[2] + 1.6]}
          attackSeq={monsterAttackSeq}
        />
      )}
      {!monster && dying && (
        <MonsterToken monster={dying.monster} position={[dying.center[0], 0, dying.center[2] + 1.6]} attackSeq={0} dying />
      )}
    </Application>
  )
}
