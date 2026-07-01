// Panel central de eventos: cambia según la fase (explorar, combate, prueba,
// trampa, botín, victoria o derrota).

import type { Action } from '../game/reducer'
import type { ChallengeState, CombatState, GameState, TrapResult } from '../game/types'
import { STAT_ICON, STAT_LABEL } from '../game/types'
import { luckOf, statOf, weaponOf } from '../game/logic'
import { describeEffects } from '../game/items'
import { ItemChip } from './ItemChip'

function CombatPanel({ state, combat, dispatch }: { state: GameState; combat: CombatState; dispatch: (a: Action) => void }) {
  const m = combat.monster
  return (
    <div className="event-panel combat">
      <div className="event-title">⚔️ ¡Combate! — Ronda {combat.round}</div>
      <div className="monster-info">
        <strong>{m.def.name}</strong>
        <span>
          ❤️ {m.hp}/{m.def.hp} · 🗡️ +{m.def.attack} · 🛡️ {m.def.defense} · 💥 {m.def.damage}
        </span>
        <em>{m.def.flavor}</em>
      </div>
      <div className="combat-actions">
        {state.heroes.map((hero, i) => {
          const acted = combat.acted.includes(i)
          const weapon = weaponOf(hero)
          if (!hero.alive) return null
          return (
            <div key={hero.def.id} className={`combat-hero${acted ? ' acted' : ''}`}>
              <span className="combat-hero-name" style={{ color: hero.def.color }}>
                {hero.def.name}
              </span>
              {acted ? (
                <span className="acted-tag">ya actuó</span>
              ) : (
                <>
                  <button className="btn" onClick={() => dispatch({ type: 'COMBAT_ATTACK', heroIdx: i })}>
                    🗡️ Atacar ({weapon.name}: 🎲+{statOf(hero, weapon.stat) + hero.buffAttack}, daño {weapon.damage})
                  </button>
                  <button className="btn" onClick={() => dispatch({ type: 'COMBAT_DEFEND', heroIdx: i })}>
                    🛡️ Defenderse
                  </button>
                  {hero.bag.length > 0 && <span className="hint">o usa un objeto de su bolsa ↓</span>}
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ChallengePanel({ state, challenge, dispatch }: { state: GameState; challenge: ChallengeState; dispatch: (a: Action) => void }) {
  const c = challenge.challenge
  const attempt = challenge.attempt
  if (!attempt) {
    return (
      <div className="event-panel">
        <div className="event-title">
          {STAT_ICON[c.stat]} {c.name}
        </div>
        <p>{c.flavor}</p>
        <p>
          Prueba de <strong>{STAT_LABEL[c.stat]}</strong>: 🎲 + {STAT_LABEL[c.stat]} + 🍀 debe alcanzar{' '}
          <strong>{c.difficulty}</strong>. ¿Quién lo intenta?
        </p>
        <div className="btn-row">
          {state.heroes.map((h, i) =>
            h.alive ? (
              <button key={h.def.id} className="btn" onClick={() => dispatch({ type: 'CHALLENGE_ATTEMPT', heroIdx: i })}>
                {h.def.name} (+{statOf(h, c.stat) + luckOf(h)})
              </button>
            ) : null,
          )}
          <button className="btn ghost" onClick={() => dispatch({ type: 'CHALLENGE_SKIP' })}>
            Pasar de largo
          </button>
        </div>
      </div>
    )
  }
  const hero = state.heroes[attempt.heroIdx]
  const hasReroll = hero.bag.some((b) => b.effects.some((e) => e.kind === 'reroll'))
  return (
    <div className="event-panel">
      <div className="event-title">
        {STAT_ICON[c.stat]} {c.name}
      </div>
      <p className={attempt.success ? 'good' : 'bad'}>
        {hero.def.name} saca 🎲{attempt.roll} → total <strong>{attempt.total}</strong> contra {c.difficulty}:{' '}
        {attempt.success ? '¡éxito!' : 'fallo...'}
      </p>
      <div className="btn-row">
        {!attempt.success && hasReroll && (
          <button className="btn" onClick={() => dispatch({ type: 'CHALLENGE_REROLL' })}>
            ⏳ Repetir tirada (consume Reloj de arena)
          </button>
        )}
        <button className="btn primary" onClick={() => dispatch({ type: 'CHALLENGE_RESOLVE' })}>
          {attempt.success ? '🎁 Reclamar recompensa' : 'Aceptar las consecuencias (−1 PV)'}
        </button>
      </div>
    </div>
  )
}

function TrapPanel({ state, result, dispatch }: { state: GameState; result: TrapResult; dispatch: (a: Action) => void }) {
  const hero = state.heroes[result.heroIdx]
  return (
    <div className="event-panel">
      <div className="event-title">🪤 {result.trap.name}</div>
      <p>{result.trap.flavor}</p>
      {result.warded ? (
        <p className="good">El abalorio de {hero.def.name} vibra y anula la trampa.</p>
      ) : result.avoided ? (
        <p className="good">
          {hero.def.name} reacciona a tiempo (🎲{result.roll} → {result.total} vs {result.trap.difficulty}) y la esquiva.
        </p>
      ) : (
        <p className="bad">
          {hero.def.name} no la ve venir (🎲{result.roll} → {result.total} vs {result.trap.difficulty}) y sufre{' '}
          {result.damage} de daño.
        </p>
      )}
      <button className="btn primary" onClick={() => dispatch({ type: 'CONFIRM' })}>
        Continuar
      </button>
    </div>
  )
}

export function EventPanel({ state, dispatch }: { state: GameState; dispatch: (a: Action) => void }) {
  const phase = state.phase
  switch (phase.t) {
    case 'explore':
      return (
        <div className="event-panel slim">
          <button className="btn primary big" onClick={() => dispatch({ type: 'ADVANCE' })}>
            🚪 Avanzar al siguiente salón ({state.deck.length} restantes)
          </button>
        </div>
      )
    case 'info':
      return (
        <div className="event-panel">
          <div className="event-title">🕯️ {phase.title}</div>
          <p>{phase.text}</p>
          <button className="btn primary" onClick={() => dispatch({ type: 'CONFIRM' })}>
            Continuar
          </button>
        </div>
      )
    case 'combat':
      return <CombatPanel state={state} combat={phase.combat} dispatch={dispatch} />
    case 'challenge':
      return <ChallengePanel state={state} challenge={phase.challenge} dispatch={dispatch} />
    case 'trap':
      return <TrapPanel state={state} result={phase.result} dispatch={dispatch} />
    case 'reward':
      return (
        <div className="event-panel">
          <div className="event-title">🎁 {phase.source}</div>
          {phase.picked === undefined ? (
            <>
              <p>Elegid una recompensa:</p>
              <div className="reward-options">
                {phase.options.map((item, i) => (
                  <button key={item.uid} className="reward-card" onClick={() => dispatch({ type: 'REWARD_PICK', optionIdx: i })}>
                    <span className="reward-icon">{item.icon}</span>
                    <strong>{item.name}</strong>
                    <small>{describeEffects(item)}</small>
                    {item.flavor && <em>"{item.flavor}"</em>}
                  </button>
                ))}
              </div>
              <button className="btn ghost" onClick={() => dispatch({ type: 'REWARD_SKIP' })}>
                No queremos nada
              </button>
            </>
          ) : (
            <>
              <p>
                ¿Quién se queda con <ItemChip item={phase.options[phase.picked]} />?
              </p>
              <div className="btn-row">
                {state.heroes.map((h, i) =>
                  h.alive ? (
                    <button key={h.def.id} className="btn" onClick={() => dispatch({ type: 'REWARD_ASSIGN', heroIdx: i })}>
                      {h.def.name}
                    </button>
                  ) : null,
                )}
              </div>
            </>
          )}
        </div>
      )
    case 'victory':
      return (
        <div className="event-panel finale">
          <div className="event-title">🏆 ¡Victoria!</div>
          <p>
            Habéis explorado {state.revealed.length} salones, reunido {state.gold} de oro y derrotado al Señor de la
            Cripta. Los bardos ya afinan sus laúdes.
          </p>
          <button className="btn primary big" onClick={() => dispatch({ type: 'RESTART' })}>
            Jugar otra vez
          </button>
        </div>
      )
    case 'defeat':
      return (
        <div className="event-panel finale">
          <div className="event-title">☠️ Derrota</div>
          <p>
            La mazmorra guarda silencio de nuevo. Vuestros nombres se suman a la lista de advertencias talladas en la
            entrada.
          </p>
          <button className="btn primary big" onClick={() => dispatch({ type: 'RESTART' })}>
            Intentarlo de nuevo
          </button>
        </div>
      )
    default:
      return null
  }
}
