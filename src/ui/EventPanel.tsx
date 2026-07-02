// Panel central de eventos. En combate se convierte en un marco de batalla
// estilo RPG; las acciones que requieren dados abren la bandeja 3D.

import type { Action } from '../game/reducer'
import type { ChallengeState, CombatState, GameState, HeroInstance, TrapDef, TrapResult } from '../game/types'
import { STAT_ICON, STAT_LABEL } from '../game/types'
import type { RollSpec } from '../App'
import { luckOf, maxHpOf, statOf, weaponOf } from '../game/logic'
import { describeEffects } from '../game/items'
import { cellKey, neighborCell, openDirsFrom } from '../game/dungeon'
import { ItemChip } from './ItemChip'

const CLASS_ICON: Record<string, string> = {
  guerrero: '⚔️',
  maga: '🔮',
  picaro: '🗡️',
  clerigo: '✨',
}

interface PanelProps {
  state: GameState
  dispatch: (a: Action) => void
  requestRoll: (spec: RollSpec) => void
}

function HeroBattleCard({
  hero,
  heroIdx,
  combat,
  dispatch,
  requestRoll,
}: {
  hero: HeroInstance
  heroIdx: number
  combat: CombatState
  dispatch: (a: Action) => void
  requestRoll: (spec: RollSpec) => void
}) {
  const acted = combat.acted.includes(heroIdx)
  const weapon = weaponOf(hero)
  const bonus = statOf(hero, weapon.stat) + hero.buffAttack
  const maxHp = maxHpOf(hero)

  if (!hero.alive) {
    return (
      <div className="battle-hero dead">
        <div className="battle-portrait" style={{ borderColor: hero.def.color }}>
          ☠️
        </div>
        <div className="battle-hero-name">{hero.def.name}</div>
      </div>
    )
  }

  return (
    <div className={`battle-hero${acted ? ' acted' : ''}`}>
      <div className="battle-portrait" style={{ borderColor: hero.def.color, color: hero.def.color }}>
        {CLASS_ICON[hero.def.model]}
      </div>
      <div className="battle-hero-body">
        <div className="battle-hero-name">
          {hero.def.name}
          {hero.defending && <span title="En guardia"> 🛡️</span>}
        </div>
        <div className="hp-bar mini" title={`${hero.hp}/${maxHp} PV`}>
          <div
            className="hp-fill"
            style={{
              width: `${(hero.hp / maxHp) * 100}%`,
              background: hero.hp / maxHp > 0.5 ? '#4caf50' : hero.hp / maxHp > 0.25 ? '#ff9800' : '#f44336',
            }}
          />
          <span className="hp-text">
            {hero.hp}/{maxHp}
          </span>
        </div>
        {acted ? (
          <div className="acted-tag">— ya actuó esta ronda —</div>
        ) : (
          <div className="battle-actions">
            <button
              className="btn attack"
              title={`${weapon.name}: 🎲 + ${bonus}, daño ${weapon.damage}`}
              onClick={() =>
                requestRoll({
                  title: `Ataque de ${hero.def.name}`,
                  detail: `${weapon.name} — daño ${weapon.damage}${hero.buffAttack ? ` (afilado +${hero.buffAttack})` : ''}`,
                  bonus,
                  target: combat.monster.def.defense,
                  action: (roll) => ({ type: 'COMBAT_ATTACK', heroIdx, roll }),
                })
              }
            >
              ⚔️ Atacar
            </button>
            <button className="btn" onClick={() => dispatch({ type: 'COMBAT_DEFEND', heroIdx })}>
              🛡️ Defenderse
            </button>
            {hero.bag.map((item) => (
              <ItemChip
                key={item.uid}
                item={item}
                onClick={() => dispatch({ type: 'COMBAT_USE_ITEM', heroIdx, itemUid: item.uid })}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function CombatPanel({ state, combat, dispatch, requestRoll }: PanelProps & { combat: CombatState }) {
  const m = combat.monster
  const lastRoll = combat.lastRoll
  const roller = lastRoll ? state.heroes[lastRoll.heroIdx] : null
  return (
    <div className="battle-frame">
      <div className="battle-top">
        <div className="battle-monster">
          <div className={`monster-portrait${m.def.boss ? ' boss' : ''}`}>{m.def.icon}</div>
          <div className="monster-data">
            <div className="monster-name">
              {m.def.boss && '👑 '}
              {m.def.name}
            </div>
            <div className="hp-bar monster" title={`${m.hp}/${m.def.hp} PV`}>
              <div className="hp-fill" style={{ width: `${(m.hp / m.def.hp) * 100}%` }} />
              <span className="hp-text">
                {m.hp}/{m.def.hp}
              </span>
            </div>
            <div className="monster-chips">
              <span title="Bono de ataque">🗡️ +{m.def.attack}</span>
              <span title="Defensa">🛡️ {m.def.defense}</span>
              <span title="Daño">💥 {m.def.damage}</span>
              {m.def.boss && <span title="Ataca dos veces por ronda">⚡ ×2</span>}
            </div>
            <em className="monster-flavor">{m.def.flavor}</em>
          </div>
        </div>
        <div className="battle-side">
          <div className="round-badge">Ronda {combat.round}</div>
          {lastRoll && roller && (
            <div key={lastRoll.seq} className={`roll-banner ${lastRoll.hit ? 'hit' : 'miss'}`}>
              🎲{lastRoll.roll} → {lastRoll.total}{' '}
              {lastRoll.hit ? `¡Impacto! −${lastRoll.damage} PV` : 'Falla...'}
            </div>
          )}
        </div>
      </div>
      <div className="battle-heroes">
        {state.heroes.map((hero, i) => (
          <HeroBattleCard
            key={hero.def.id}
            hero={hero}
            heroIdx={i}
            combat={combat}
            dispatch={dispatch}
            requestRoll={requestRoll}
          />
        ))}
      </div>
    </div>
  )
}

function ChallengePanel({ state, challenge, dispatch, requestRoll }: PanelProps & { challenge: ChallengeState }) {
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
          Prueba de <strong>{STAT_LABEL[c.stat]}</strong>: 🎲 + bono debe alcanzar <strong>{c.difficulty}</strong>.
          ¿Quién lanza el dado?
        </p>
        <div className="btn-row">
          {state.heroes.map((h, i) => {
            if (!h.alive) return null
            const bonus = statOf(h, c.stat) + luckOf(h)
            return (
              <button
                key={h.def.id}
                className="btn"
                onClick={() =>
                  requestRoll({
                    title: `${c.name}`,
                    detail: `${h.def.name} — prueba de ${STAT_LABEL[c.stat]}`,
                    bonus,
                    target: c.difficulty,
                    action: (roll) => ({ type: 'CHALLENGE_ATTEMPT', heroIdx: i, roll }),
                  })
                }
              >
                🎲 {h.def.name} (+{bonus})
              </button>
            )
          })}
          <button className="btn ghost" onClick={() => dispatch({ type: 'CHALLENGE_SKIP' })}>
            Pasar de largo
          </button>
        </div>
      </div>
    )
  }
  const hero = state.heroes[attempt.heroIdx]
  const hasReroll = hero.bag.some((b) => b.effects.some((e) => e.kind === 'reroll'))
  const bonus = statOf(hero, c.stat) + luckOf(hero)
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
          <button
            className="btn"
            onClick={() =>
              requestRoll({
                title: 'Segunda oportunidad',
                detail: `${hero.def.name} gira el Reloj de arena`,
                bonus,
                target: c.difficulty,
                action: (roll) => ({ type: 'CHALLENGE_REROLL', roll }),
              })
            }
          >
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

function TrapRollPanel({ state, trap, heroIdx, requestRoll }: PanelProps & { trap: TrapDef; heroIdx: number }) {
  const hero = state.heroes[heroIdx]
  const bonus = statOf(hero, trap.stat) + luckOf(hero)
  return (
    <div className="event-panel danger">
      <div className="event-title">🪤 ¡{trap.name}!</div>
      <p>{trap.flavor}</p>
      <p>
        <strong>{hero.def.name}</strong> debe superar una tirada de <strong>{STAT_LABEL[trap.stat]}</strong> (
        {trap.difficulty}) o sufrirá <strong>{trap.damage}</strong> de daño.
      </p>
      <button
        className="btn primary big"
        onClick={() =>
          requestRoll({
            title: `¡Esquiva, ${hero.def.name}!`,
            detail: `${trap.name} — tirada de ${STAT_LABEL[trap.stat]}`,
            bonus,
            target: trap.difficulty,
            action: (roll) => ({ type: 'TRAP_ROLL', roll }),
          })
        }
      >
        🎲 ¡Reaccionar!
      </button>
    </div>
  )
}

function TrapResultPanel({ state, result, dispatch }: Omit<PanelProps, 'requestRoll'> & { result: TrapResult }) {
  const hero = state.heroes[result.heroIdx]
  return (
    <div className="event-panel">
      <div className="event-title">🪤 {result.trap.name}</div>
      {result.warded ? (
        <p className="good">El abalorio de {hero.def.name} vibra y anula la trampa.</p>
      ) : result.avoided ? (
        <p className="good">
          {hero.def.name} reacciona a tiempo (🎲{result.roll} → {result.total} vs {result.trap.difficulty}) y la
          esquiva.
        </p>
      ) : (
        <p className="bad">
          {hero.def.name} no lo consigue (🎲{result.roll} → {result.total} vs {result.trap.difficulty}) y sufre{' '}
          {result.damage} de daño.
        </p>
      )}
      <button className="btn primary" onClick={() => dispatch({ type: 'CONFIRM' })}>
        Continuar
      </button>
    </div>
  )
}

const DIR_LABEL: Record<string, string> = { N: '↑ Norte', S: '↓ Sur', E: '→ Este', W: '← Oeste' }

export function EventPanel({ state, dispatch, requestRoll }: PanelProps) {
  const phase = state.phase
  switch (phase.t) {
    case 'explore': {
      const dirs = openDirsFrom(state.currentPos, state.edges)
      const occupied = new Set(state.placed.map((r) => cellKey(r.pos)))
      return (
        <div className="event-panel slim">
          <div className="explore-hint">
            🚪 Elige una puerta iluminada para avanzar
            <span className="compass">
              {dirs.map((d) => {
                const explored = occupied.has(cellKey(neighborCell(state.currentPos, d)))
                return (
                  <button
                    key={d}
                    className={`btn compass-btn${explored ? '' : ' unexplored'}`}
                    title={explored ? 'Salón ya explorado' : 'Territorio desconocido'}
                    onClick={() => dispatch({ type: 'MOVE', dir: d })}
                  >
                    {DIR_LABEL[d]}
                    {!explored && ' ✦'}
                  </button>
                )
              })}
            </span>
          </div>
        </div>
      )
    }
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
      return <CombatPanel state={state} combat={phase.combat} dispatch={dispatch} requestRoll={requestRoll} />
    case 'challenge':
      return <ChallengePanel state={state} challenge={phase.challenge} dispatch={dispatch} requestRoll={requestRoll} />
    case 'trapRoll':
      return <TrapRollPanel state={state} trap={phase.trap} heroIdx={phase.heroIdx} dispatch={dispatch} requestRoll={requestRoll} />
    case 'trap':
      return <TrapResultPanel state={state} result={phase.result} dispatch={dispatch} />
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
            Habéis explorado {state.placed.length} salones, reunido {state.gold} de oro y derrotado al Señor de la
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
