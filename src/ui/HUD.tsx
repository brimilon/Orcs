// HUD durante la partida: fichas de héroe (vida, stats, equipo, bolsa),
// oro y progreso de la mazmorra.

import type { Action } from '../game/reducer'
import type { GameState, HeroInstance, StatKey } from '../game/types'
import { STAT_ICON, STAT_LABEL } from '../game/types'
import { armorOf, luckOf, maxHpOf, statOf, weaponOf } from '../game/logic'
import { ItemChip } from './ItemChip'

const STATS: StatKey[] = ['fuerza', 'magia', 'agilidad', 'sabiduria']

function HeroPanel({
  hero,
  heroIdx,
  state,
  dispatch,
}: {
  hero: HeroInstance
  heroIdx: number
  state: GameState
  dispatch: (a: Action) => void
}) {
  const maxHp = maxHpOf(hero)
  const weapon = weaponOf(hero)
  const canUseBag = hero.alive && (state.phase.t === 'explore' || state.phase.t === 'combat')
  const inCombat = state.phase.t === 'combat'

  return (
    <div className={`hero-panel${hero.alive ? '' : ' dead'}`} style={{ borderColor: hero.def.color }}>
      <div className="hero-panel-head">
        <strong>{hero.def.name}</strong>
        <span style={{ color: hero.def.color }}>{hero.def.className}</span>
        {!hero.alive && <span className="dead-tag">☠️ caído</span>}
      </div>
      <div className="hp-bar" title={`${hero.hp}/${maxHp} PV`}>
        <div
          className="hp-fill"
          style={{
            width: `${(hero.hp / maxHp) * 100}%`,
            background: hero.hp / maxHp > 0.5 ? '#4caf50' : hero.hp / maxHp > 0.25 ? '#ff9800' : '#f44336',
          }}
        />
        <span className="hp-text">
          ❤️ {hero.hp}/{maxHp}
        </span>
      </div>
      <div className="hero-panel-stats">
        {STATS.map((s) => (
          <span key={s} title={STAT_LABEL[s]}>
            {STAT_ICON[s]} {statOf(hero, s)}
          </span>
        ))}
        <span title="Armadura">🛡️ {armorOf(hero)}</span>
        {luckOf(hero) > 0 && <span title="Suerte">🍀 {luckOf(hero)}</span>}
        {hero.buffAttack > 0 && <span title="Bonus al próximo ataque">⚡ +{hero.buffAttack}</span>}
      </div>
      <div className="hero-panel-gear">
        {hero.equipment.arma && <ItemChip item={hero.equipment.arma} />}
        {!hero.equipment.arma && <span className="item-chip">👊 {weapon.name}</span>}
        {hero.equipment.armadura && <ItemChip item={hero.equipment.armadura} />}
        {hero.equipment.abalorio && <ItemChip item={hero.equipment.abalorio} />}
      </div>
      {hero.bag.length > 0 && (
        <div className="hero-panel-bag">
          {hero.bag.map((item) => (
            <ItemChip
              key={item.uid}
              item={item}
              disabled={!canUseBag}
              onClick={() =>
                dispatch(
                  inCombat
                    ? { type: 'COMBAT_USE_ITEM', heroIdx, itemUid: item.uid }
                    : { type: 'USE_ITEM', heroIdx, itemUid: item.uid },
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function HUD({ state, dispatch }: { state: GameState; dispatch: (a: Action) => void }) {
  const current = state.placed.find((r) => r.pos[0] === state.currentPos[0] && r.pos[1] === state.currentPos[1])
  return (
    <>
      <div className="topbar">
        <span className="room-name">📍 {current?.card.name}</span>
        <span>🃏 Cartas en la baraja: {state.deck.length}</span>
        <span>💰 Oro: {state.gold}</span>
      </div>
      <div className="hero-panels">
        {state.heroes.map((h, i) => (
          <HeroPanel key={h.def.id} hero={h} heroIdx={i} state={state} dispatch={dispatch} />
        ))}
      </div>
    </>
  )
}
