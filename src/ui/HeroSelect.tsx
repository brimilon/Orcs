// Pantalla inicial: elegir 2 héroes y su equipo de partida.

import { useState } from 'react'
import { HEROES } from '../game/heroes'
import { ITEMS, describeEffects } from '../game/items'
import { STAT_ICON, STAT_LABEL, type StatKey } from '../game/types'
import type { Action } from '../game/reducer'

const STATS: StatKey[] = ['fuerza', 'magia', 'agilidad', 'sabiduria']

export function HeroSelect({ dispatch }: { dispatch: (a: Action) => void }) {
  const [selected, setSelected] = useState<string[]>([])
  const [gear, setGear] = useState<Record<string, { weaponId: string; armorId: string }>>({})

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((h) => h !== id)
      if (prev.length >= 2) return prev
      const def = HEROES.find((h) => h.id === id)
      if (def) {
        setGear((g) => ({ ...g, [id]: { weaponId: def.weaponChoices[0], armorId: def.armorChoices[0] } }))
      }
      return [...prev, id]
    })
  }

  const start = () => {
    if (selected.length !== 2) return
    dispatch({
      type: 'START_GAME',
      picks: selected.map((heroId) => ({ heroId, ...gear[heroId] })),
    })
  }

  return (
    <div className="hero-select">
      <h1>⚔️ Mazmorras &amp; Meeples</h1>
      <p className="subtitle">
        Elige <strong>2 héroes</strong>, prepara su equipo e invade la mazmorra. Cada salón de la baraja esconde un
        evento: un monstruo, una sala de prueba, una trampa... o nada en absoluto.
      </p>
      <div className="hero-grid">
        {HEROES.map((h) => {
          const isSel = selected.includes(h.id)
          return (
            <div key={h.id} className={`hero-card${isSel ? ' selected' : ''}`} onClick={() => toggle(h.id)}>
              <div className="hero-card-head" style={{ borderColor: h.color }}>
                <span className="hero-name">{h.name}</span>
                <span className="hero-class" style={{ color: h.color }}>
                  {h.className}
                </span>
              </div>
              <p className="hero-flavor">{h.flavor}</p>
              <div className="hero-stats">
                <span title="Puntos de vida">❤️ {h.maxHp}</span>
                {STATS.map((s) => (
                  <span key={s} title={STAT_LABEL[s]} className={h.classStat === s ? 'class-stat' : ''}>
                    {STAT_ICON[s]} {h.baseStats[s]}
                  </span>
                ))}
              </div>
              {isSel && (
                <div className="gear-picker" onClick={(e) => e.stopPropagation()}>
                  {(['weaponId', 'armorId'] as const).map((slot) => {
                    const choices = slot === 'weaponId' ? h.weaponChoices : h.armorChoices
                    return (
                      <div key={slot} className="gear-row">
                        <span className="gear-label">{slot === 'weaponId' ? 'Arma' : 'Armadura'}</span>
                        {choices.map((id) => {
                          const item = ITEMS[id]
                          return (
                            <label key={id} title={describeEffects(item)}>
                              <input
                                type="radio"
                                name={`${h.id}-${slot}`}
                                checked={gear[h.id]?.[slot] === id}
                                onChange={() => setGear((g) => ({ ...g, [h.id]: { ...g[h.id], [slot]: id } }))}
                              />
                              {item.icon} {item.name}
                            </label>
                          )
                        })}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <button className="btn primary big" disabled={selected.length !== 2} onClick={start}>
        {selected.length === 2 ? '🏰 Invadir la mazmorra' : `Elige ${2 - selected.length} héroe${selected.length === 1 ? '' : 's'} más`}
      </button>
    </div>
  )
}
