import { useCallback, useReducer, useState } from 'react'
import { initialState, reducer, type Action } from './game/reducer'
import type { DiceRequest } from './game/types'
import { DungeonScene } from './scene/DungeonScene'
import { HeroSelect } from './ui/HeroSelect'
import { HUD } from './ui/HUD'
import { EventPanel } from './ui/EventPanel'
import { LogPanel } from './ui/LogPanel'
import { DiceTray } from './ui/DiceTray'

/** Petición de tirada sin resolver aún: la UI la completa con la acción a despachar. */
export type RollSpec = Omit<DiceRequest, 'resolve'> & { action: (roll: number) => Action }

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [dice, setDice] = useState<DiceRequest | null>(null)

  const requestRoll = useCallback((spec: RollSpec) => {
    setDice({
      ...spec,
      resolve: (roll) => {
        setDice(null)
        dispatch(spec.action(roll))
      },
    })
  }, [])

  if (state.phase.t === 'heroSelect') {
    return <HeroSelect dispatch={dispatch} />
  }

  return (
    <div className="game-root">
      <div className="canvas-layer">
        <DungeonScene state={state} dispatch={dispatch} />
      </div>
      <div className="ui-layer">
        <HUD state={state} dispatch={dispatch} />
        <LogPanel log={state.log} />
        <div className="event-layer">
          <EventPanel state={state} dispatch={dispatch} requestRoll={requestRoll} />
        </div>
      </div>
      {dice && <DiceTray request={dice} />}
    </div>
  )
}
