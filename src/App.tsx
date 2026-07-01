import { useReducer } from 'react'
import { initialState, reducer } from './game/reducer'
import { DungeonScene } from './scene/DungeonScene'
import { HeroSelect } from './ui/HeroSelect'
import { HUD } from './ui/HUD'
import { EventPanel } from './ui/EventPanel'
import { LogPanel } from './ui/LogPanel'

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState)

  if (state.phase.t === 'heroSelect') {
    return <HeroSelect dispatch={dispatch} />
  }

  return (
    <div className="game-root">
      <div className="canvas-layer">
        <DungeonScene state={state} />
      </div>
      <div className="ui-layer">
        <HUD state={state} dispatch={dispatch} />
        <LogPanel log={state.log} />
        <div className="event-layer">
          <EventPanel state={state} dispatch={dispatch} />
        </div>
      </div>
    </div>
  )
}
