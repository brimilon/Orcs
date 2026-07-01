// Escena 3D completa: salones revelados, pasillos, fichas de héroes y el
// monstruo activo, con cámara y atmósfera.

import { Application, Entity } from '@playcanvas/react'
import { Light } from '@playcanvas/react/components'
import { FILLMODE_NONE, RESOLUTION_AUTO } from 'playcanvas'
import type { GameState } from '../game/types'
import { roomWorldPos } from '../game/dungeon'
import { Atmosphere } from './Atmosphere'
import { CameraRig } from './CameraRig'
import { Corridor, RoomModel } from './RoomModel'
import { HeroToken } from './HeroToken'
import { MonsterToken } from './MonsterToken'

export function DungeonScene({ state }: { state: GameState }) {
  const current = state.revealed[state.revealed.length - 1]
  if (!current) return null
  const center = roomWorldPos(current)
  const inCombat = state.phase.t === 'combat'
  const monster = inCombat && state.phase.t === 'combat' ? state.phase.combat.monster : null

  return (
    <Application fillMode={FILLMODE_NONE} resolutionMode={RESOLUTION_AUTO}>
      <Atmosphere />
      <Entity name="key-light" rotation={[-55, 30, 0]}>
        <Light type="directional" color="#cfd4ff" intensity={0.75} castShadows shadowDistance={45} />
      </Entity>
      <CameraRig target={center} />

      {state.revealed.map((card, i) => (
        <RoomModel key={card.id} card={card} lit={i >= state.revealed.length - 3} />
      ))}
      {state.revealed.slice(1).map((card, i) => (
        <Corridor key={`c-${card.id}`} from={state.revealed[i]} to={card} />
      ))}

      {state.heroes.map((hero, i) => {
        const side = i === 0 ? -1.1 : 1.1
        const target: [number, number, number] = inCombat
          ? [center[0] + side, 0, center[2] - 1.8]
          : [center[0] + side, 0, center[2] - 0.5]
        return <HeroToken key={hero.def.id} hero={hero} target={target} />
      })}

      {monster && <MonsterToken monster={monster} position={[center[0], 0, center[2] + 1.6]} />}
    </Application>
  )
}
