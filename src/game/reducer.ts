// Máquina de estados del juego: moverse por las puertas → robar carta al
// pisar celda nueva → resolver su evento. Las tiradas del jugador llegan
// desde la bandeja de dados 3D; el reducer solo tira por los monstruos.

import type {
  CombatState,
  GameState,
  HeroInstance,
  ItemInstance,
  LogEntry,
  MonsterInstance,
} from './types'
import { STAT_LABEL, type Dir } from './types'
import { createHero, HEROES } from './heroes'
import { MONSTER_BY_ID } from './monsters'
import {
  buildDeck,
  cellKey,
  CHALLENGE_BY_ID,
  chooseDoors,
  DIRS,
  edgeKey,
  forceFrontierEdge,
  hasFrontier,
  LOOT_COMUN,
  neighborCell,
  OPPOSITE,
  TRAP_BY_ID,
} from './dungeon'
import { instantiate, ITEMS } from './items'
import {
  armorOf,
  livingHeroes,
  luckOf,
  maxHpOf,
  randomLivingHero,
  rollD6,
  statOf,
  trapWardOf,
  weaponOf,
} from './logic'

// Las tiradas del jugador (`roll`) llegan desde la bandeja de dados 3D:
// el reducer nunca tira los dados del jugador, solo los del monstruo.
export type Action =
  | { type: 'START_GAME'; picks: { heroId: string; weaponId: string; armorId: string }[] }
  | { type: 'MOVE'; dir: Dir }
  | { type: 'CONFIRM' } // cierra paneles informativos (nada / trampa)
  | { type: 'COMBAT_ATTACK'; heroIdx: number; roll: number }
  | { type: 'COMBAT_DEFEND'; heroIdx: number }
  | { type: 'COMBAT_USE_ITEM'; heroIdx: number; itemUid: number }
  | { type: 'CHALLENGE_ATTEMPT'; heroIdx: number; roll: number }
  | { type: 'CHALLENGE_REROLL'; roll: number }
  | { type: 'TRAP_ROLL'; roll: number }
  | { type: 'CHALLENGE_RESOLVE' } // acepta el resultado (éxito → botín, fallo → seguir)
  | { type: 'CHALLENGE_SKIP' }
  | { type: 'REWARD_PICK'; optionIdx: number }
  | { type: 'REWARD_ASSIGN'; heroIdx: number }
  | { type: 'REWARD_SKIP' }
  | { type: 'USE_ITEM'; heroIdx: number; itemUid: number } // fuera de combate
  | { type: 'RESTART' }

export const initialState: GameState = {
  phase: { t: 'heroSelect' },
  heroes: [],
  deck: [],
  placed: [],
  edges: [],
  currentPos: [0, 0],
  gold: 0,
  log: [],
}

const entry = (text: string, tone: LogEntry['tone'] = 'info'): LogEntry => ({ text, tone })

function withLog(state: GameState, ...entries: LogEntry[]): GameState {
  return { ...state, log: [...state.log, ...entries].slice(-80) }
}

const pickN = <T,>(arr: T[], n: number): T[] =>
  [...arr].sort(() => Math.random() - 0.5).slice(0, n)

// ---------------------------------------------------------------------------
// Héroes: daño, curación y objetos
// ---------------------------------------------------------------------------

function damageHero(hero: HeroInstance, amount: number): { hero: HeroInstance; died: boolean } {
  const hp = Math.max(0, hero.hp - amount)
  return { hero: { ...hero, hp, alive: hp > 0 }, died: hp === 0 && hero.alive }
}

function healHero(hero: HeroInstance, amount: number): HeroInstance {
  return { ...hero, hp: Math.min(maxHpOf(hero), hero.hp + amount) }
}

/** Aplica un consumible sobre su portador; devuelve null si no procede aquí. */
function applyConsumable(
  state: GameState,
  heroIdx: number,
  item: ItemInstance,
  inCombat: boolean,
): { state: GameState; logs: LogEntry[]; monsterDamage: number } | null {
  const hero = state.heroes[heroIdx]
  const logs: LogEntry[] = []
  let heroes = [...state.heroes]
  let monsterDamage = 0
  for (const e of item.effects) {
    switch (e.kind) {
      case 'heal':
        heroes[heroIdx] = healHero(heroes[heroIdx], e.amount)
        logs.push(entry(`${hero.def.name} usa ${item.name} y recupera ${e.amount} PV.`, 'good'))
        break
      case 'bomb':
        if (!inCombat) return null
        monsterDamage += e.damage
        logs.push(entry(`${hero.def.name} lanza ${item.name}: ${e.damage} de daño.`, 'good'))
        break
      case 'sharpen':
        heroes[heroIdx] = { ...heroes[heroIdx], buffAttack: heroes[heroIdx].buffAttack + e.amount }
        logs.push(entry(`${hero.def.name} afila su arma: próximo ataque +${e.amount}.`, 'good'))
        break
      case 'reroll':
        return null // solo se usa desde el panel de prueba
      default:
        break
    }
  }
  heroes = heroes.map((h, i) =>
    i === heroIdx ? { ...h, bag: h.bag.filter((b) => b.uid !== item.uid) } : h,
  )
  return { state: { ...state, heroes }, logs, monsterDamage }
}

/** Entrega un objeto a un héroe: equipa en su ranura o lo guarda en la bolsa. */
function giveItem(state: GameState, heroIdx: number, item: ItemInstance): { state: GameState; logs: LogEntry[] } {
  const heroes = [...state.heroes]
  const hero = { ...heroes[heroIdx], equipment: { ...heroes[heroIdx].equipment }, bag: [...heroes[heroIdx].bag] }
  const logs: LogEntry[] = []
  if (item.slot === 'consumible') {
    hero.bag.push(item)
    logs.push(entry(`${hero.def.name} guarda ${item.name}.`, 'good'))
  } else {
    const prev = hero.equipment[item.slot]
    hero.equipment[item.slot] = item
    logs.push(
      prev
        ? entry(`${hero.def.name} cambia ${prev.name} por ${item.name}.`, 'good')
        : entry(`${hero.def.name} equipa ${item.name}.`, 'good'),
    )
    hero.hp = Math.min(hero.hp, maxHpOf(hero))
  }
  heroes[heroIdx] = hero
  return { state: { ...state, heroes }, logs }
}

function partyWipe(state: GameState): GameState {
  return withLog({ ...state, phase: { t: 'defeat' } }, entry('La mazmorra reclama a sus intrusos. Derrota.', 'bad'))
}

// ---------------------------------------------------------------------------
// Combate
// ---------------------------------------------------------------------------

function monsterTurn(state: GameState, combat: CombatState): GameState {
  const monster = combat.monster
  const attacks = monster.def.boss ? 2 : 1
  let next = state
  for (let a = 0; a < attacks; a++) {
    if (livingHeroes(next.heroes).length === 0) break
    const targetIdx = randomLivingHero(next.heroes)
    const target = next.heroes[targetIdx]
    const roll = rollD6()
    const total = roll + monster.def.attack
    const defense = 3 + armorOf(target) + (target.defending ? 3 : 0)
    if (total >= defense) {
      const { hero, died } = damageHero(target, monster.def.damage)
      const heroes = next.heroes.map((h, i) => (i === targetIdx ? hero : h))
      next = withLog(
        { ...next, heroes },
        entry(`${monster.def.name} golpea a ${target.def.name} (🎲${roll}+${monster.def.attack} vs ${defense}): ${monster.def.damage} de daño.`, 'bad'),
      )
      if (died) next = withLog(next, entry(`☠️ ${target.def.name} ha caído.`, 'bad'))
    } else {
      next = withLog(
        next,
        entry(`${monster.def.name} falla su ataque contra ${target.def.name} (🎲${roll}+${monster.def.attack} vs ${defense}).`, 'info'),
      )
    }
  }
  if (livingHeroes(next.heroes).length === 0) return partyWipe(next)
  const heroes = next.heroes.map((h) => ({ ...h, defending: false }))
  return {
    ...next,
    heroes,
    phase: { t: 'combat', combat: { ...combat, round: combat.round + 1, acted: [], lastRoll: combat.lastRoll } },
  }
}

/** Si todos los héroes vivos ya actuaron, el monstruo responde. */
function endHeroActionMaybeMonster(state: GameState, combat: CombatState): GameState {
  const alive = livingHeroes(state.heroes)
  const pending = alive.filter((i) => !combat.acted.includes(i))
  if (pending.length > 0) return { ...state, phase: { t: 'combat', combat } }
  return monsterTurn(state, combat)
}

function monsterDefeated(state: GameState, monster: MonsterInstance): GameState {
  let next = withLog(
    { ...state, gold: state.gold + monster.def.gold },
    entry(`¡${monster.def.name} derrotado! Obtenéis ${monster.def.gold} de oro.`, 'good'),
  )
  if (monster.def.boss) {
    return withLog(
      { ...next, phase: { t: 'victory' } },
      entry('🏆 El Señor de la Cripta se desmorona. ¡La mazmorra es vuestra!', 'good'),
    )
  }
  if (Math.random() < 0.5) {
    const options = pickN(LOOT_COMUN, 2).map(instantiate)
    next = withLog(next, entry('Entre los restos encontráis botín.', 'event'))
    return { ...next, phase: { t: 'reward', options, source: 'Botín del monstruo' } }
  }
  return { ...next, phase: { t: 'explore' } }
}

function applyMonsterDamage(state: GameState, combat: CombatState, dmg: number): GameState {
  const hp = Math.max(0, combat.monster.hp - dmg)
  const monster = { ...combat.monster, hp }
  if (hp === 0) return monsterDefeated(state, monster)
  return { ...state, phase: { t: 'combat', combat: { ...combat, monster } } }
}

// ---------------------------------------------------------------------------
// Reducer principal
// ---------------------------------------------------------------------------

export function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'RESTART':
      return initialState

    case 'START_GAME': {
      const heroes = action.picks.map((p) => {
        const def = HEROES.find((h) => h.id === p.heroId)
        if (!def) throw new Error(`Héroe desconocido: ${p.heroId}`)
        return createHero(def, p.weaponId, p.armorId)
      })
      const [entrance, ...deck] = buildDeck()
      const start: [number, number] = [0, 0]
      const occupied = new Set([cellKey(start)])
      const doors = chooseDoors(start, null, occupied)
      // la entrada siempre ofrece al menos dos caminos
      while (doors.length < 2) {
        const missing = DIRS.filter((d) => !doors.includes(d))
        doors.push(missing[Math.floor(Math.random() * missing.length)])
      }
      const edges = doors.map((d) => edgeKey(start, neighborCell(start, d)))
      const names = heroes.map((h) => h.def.name).join(' y ')
      return withLog(
        {
          phase: { t: 'explore' },
          heroes,
          deck,
          placed: [{ card: entrance, pos: start }],
          edges,
          currentPos: start,
          gold: 0,
          log: [],
        },
        entry(`${names} descienden a la mazmorra. ${deck.length} cartas os separan del Señor de la Cripta.`, 'event'),
      )
    }

    case 'MOVE': {
      if (state.phase.t !== 'explore') return state
      const from = state.currentPos
      const to = neighborCell(from, action.dir)
      if (!state.edges.includes(edgeKey(from, to))) return state

      // retroceder o volver a un salón ya explorado: sin evento
      const existing = state.placed.find((r) => cellKey(r.pos) === cellKey(to))
      if (existing) {
        return withLog(
          { ...state, currentPos: to },
          entry(`Regresáis a ${existing.card.name}.`, 'info'),
        )
      }

      if (state.deck.length === 0) return state
      const [card, ...deck] = state.deck
      const occupied = new Set(state.placed.map((r) => cellKey(r.pos)))
      occupied.add(cellKey(to))
      const entryDir = OPPOSITE[action.dir]
      // la guarida del jefe es un callejón sin salida deliberado
      const doors = card.isBoss ? [entryDir] : chooseDoors(to, entryDir, occupied)
      let edges = [...state.edges]
      for (const d of doors) {
        const k = edgeKey(to, neighborCell(to, d))
        if (!edges.includes(k)) edges.push(k)
      }
      const placed = [...state.placed, { card, pos: to }]
      // que nunca se agoten las puertas mientras queden cartas
      if (deck.length > 0 && !hasFrontier(placed, edges)) {
        const emergency = forceFrontierEdge(placed)
        if (emergency) edges = [...edges, emergency]
      }

      let next: GameState = { ...state, deck, placed, edges, currentPos: to }
      next = withLog(next, entry(`Entráis en: ${card.name}.`, 'event'))
      const ev = card.event
      switch (ev.type) {
        case 'nada':
          return { ...next, phase: { t: 'info', title: card.name, text: ev.text } }
        case 'monstruo': {
          const def = MONSTER_BY_ID[ev.monsterId]
          const combat: CombatState = { monster: { def, hp: def.hp }, round: 1, acted: [] }
          return withLog(
            { ...next, phase: { t: 'combat', combat } },
            entry(`⚔️ ¡${def.name} os cierra el paso!`, 'bad'),
          )
        }
        case 'prueba': {
          const challenge = CHALLENGE_BY_ID[ev.challengeId]
          return withLog(
            { ...next, phase: { t: 'challenge', challenge: { challenge } } },
            entry(`🎲 ${challenge.name}: una prueba de ${STAT_LABEL[challenge.stat]}.`, 'event'),
          )
        }
        case 'trampa': {
          const trap = TRAP_BY_ID[ev.trapId]
          const heroIdx = randomLivingHero(next.heroes)
          const hero = next.heroes[heroIdx]
          const ward = trapWardOf(hero)
          if (ward) {
            const heroes = next.heroes.map((h, i) =>
              i === heroIdx
                ? {
                    ...h,
                    equipment: {
                      ...h.equipment,
                      abalorio: { ...ward, usesLeft: (ward.usesLeft ?? 1) - 1 },
                    },
                  }
                : h,
            )
            return withLog(
              {
                ...next,
                heroes,
                phase: { t: 'trap', result: { trap, heroIdx, warded: true, avoided: true, damage: 0 } },
              },
              entry(`🪤 ${trap.name}: ${ward.name} de ${hero.def.name} anula la trampa.`, 'good'),
            )
          }
          // el héroe debe tirar el dado para esquivarla
          return withLog(
            { ...next, phase: { t: 'trapRoll', trap, heroIdx } },
            entry(`🪤 ¡${trap.name}! ${hero.def.name} debe reaccionar.`, 'bad'),
          )
        }
      }
      return next
    }

    case 'TRAP_ROLL': {
      if (state.phase.t !== 'trapRoll') return state
      const { trap, heroIdx } = state.phase
      const hero = state.heroes[heroIdx]
      const roll = action.roll
      const total = roll + statOf(hero, trap.stat) + luckOf(hero)
      const avoided = total >= trap.difficulty
      if (avoided) {
        return withLog(
          { ...state, phase: { t: 'trap', result: { trap, heroIdx, warded: false, roll, total, avoided, damage: 0 } } },
          entry(`🪤 ${trap.name}: ${hero.def.name} la esquiva (🎲${roll} → ${total} vs ${trap.difficulty}).`, 'good'),
        )
      }
      const { hero: hurt, died } = damageHero(hero, trap.damage)
      const heroes = state.heroes.map((h, i) => (i === heroIdx ? hurt : h))
      let next = withLog(
        { ...state, heroes, phase: { t: 'trap', result: { trap, heroIdx, warded: false, roll, total, avoided, damage: trap.damage } } },
        entry(`🪤 ${trap.name}: ${hero.def.name} cae en ella (🎲${roll} → ${total} vs ${trap.difficulty}) y sufre ${trap.damage} de daño.`, 'bad'),
      )
      if (died) next = withLog(next, entry(`☠️ ${hero.def.name} ha caído.`, 'bad'))
      if (livingHeroes(heroes).length === 0) return partyWipe(next)
      return next
    }

    case 'CONFIRM': {
      if (state.phase.t === 'info' || state.phase.t === 'trap') {
        return { ...state, phase: { t: 'explore' } }
      }
      return state
    }

    // ----- Combate -----

    case 'COMBAT_ATTACK': {
      if (state.phase.t !== 'combat') return state
      const combat = state.phase.combat
      const hero = state.heroes[action.heroIdx]
      if (!hero.alive || combat.acted.includes(action.heroIdx)) return state
      const weapon = weaponOf(hero)
      const roll = action.roll
      const buff = hero.buffAttack
      const total = roll + statOf(hero, weapon.stat) + buff
      const hit = total >= combat.monster.def.defense
      const crit = roll === 6
      const dmg = hit ? weapon.damage + (crit ? 1 : 0) : 0
      const heroes = state.heroes.map((h, i) => (i === action.heroIdx ? { ...h, buffAttack: 0 } : h))
      const acted = [...combat.acted, action.heroIdx]
      const newCombat: CombatState = {
        ...combat,
        acted,
        lastRoll: { heroIdx: action.heroIdx, roll, total, hit, damage: dmg, seq: (combat.lastRoll?.seq ?? 0) + 1 },
      }
      let next: GameState = { ...state, heroes }
      if (hit) {
        next = withLog(
          next,
          entry(
            `${hero.def.name} ataca con ${weapon.name} (🎲${roll}${buff ? `+${buff}` : ''} → ${total} vs ${combat.monster.def.defense}): ${dmg} de daño${crit ? ' ¡crítico!' : ''}.`,
            'good',
          ),
        )
        const afterDmg = applyMonsterDamage(next, newCombat, dmg)
        if (afterDmg.phase.t !== 'combat') return afterDmg // monstruo muerto
        return endHeroActionMaybeMonster(afterDmg, afterDmg.phase.combat)
      }
      next = withLog(
        next,
        entry(`${hero.def.name} falla su ataque (🎲${roll} → ${total} vs ${combat.monster.def.defense}).`, 'info'),
      )
      return endHeroActionMaybeMonster(next, newCombat)
    }

    case 'COMBAT_DEFEND': {
      if (state.phase.t !== 'combat') return state
      const combat = state.phase.combat
      const hero = state.heroes[action.heroIdx]
      if (!hero.alive || combat.acted.includes(action.heroIdx)) return state
      const heroes = state.heroes.map((h, i) =>
        i === action.heroIdx ? { ...healHero(h, 1), defending: true } : h,
      )
      const next = withLog(
        { ...state, heroes },
        entry(`${hero.def.name} se pone en guardia (+3 a su defensa y recupera 1 PV).`, 'info'),
      )
      return endHeroActionMaybeMonster(next, { ...combat, acted: [...combat.acted, action.heroIdx] })
    }

    case 'COMBAT_USE_ITEM': {
      if (state.phase.t !== 'combat') return state
      const combat = state.phase.combat
      const hero = state.heroes[action.heroIdx]
      if (!hero.alive || combat.acted.includes(action.heroIdx)) return state
      const item = hero.bag.find((b) => b.uid === action.itemUid)
      if (!item) return state
      const applied = applyConsumable(state, action.heroIdx, item, true)
      if (!applied) return state
      const next = withLog(applied.state, ...applied.logs)
      const newCombat = { ...combat, acted: [...combat.acted, action.heroIdx] }
      if (applied.monsterDamage > 0) {
        const afterDmg = applyMonsterDamage(next, newCombat, applied.monsterDamage)
        if (afterDmg.phase.t !== 'combat') return afterDmg
        return endHeroActionMaybeMonster(afterDmg, afterDmg.phase.combat)
      }
      return endHeroActionMaybeMonster(next, newCombat)
    }

    // ----- Pruebas -----

    case 'CHALLENGE_ATTEMPT': {
      if (state.phase.t !== 'challenge' || state.phase.challenge.attempt) return state
      const { challenge } = state.phase.challenge
      const hero = state.heroes[action.heroIdx]
      if (!hero.alive) return state
      const roll = action.roll
      const total = roll + statOf(hero, challenge.stat) + luckOf(hero)
      const success = total >= challenge.difficulty
      const next = withLog(
        state,
        entry(
          `${hero.def.name} intenta "${challenge.name}" (🎲${roll} → ${total} vs ${challenge.difficulty}): ${success ? '¡éxito!' : 'fallo.'}`,
          success ? 'good' : 'bad',
        ),
      )
      return {
        ...next,
        phase: { t: 'challenge', challenge: { challenge, attempt: { heroIdx: action.heroIdx, roll, total, success } } },
      }
    }

    case 'CHALLENGE_REROLL': {
      if (state.phase.t !== 'challenge') return state
      const { challenge, attempt } = state.phase.challenge
      if (!attempt || attempt.success) return state
      const hero = state.heroes[attempt.heroIdx]
      const rerollItem = hero.bag.find((b) => b.effects.some((e) => e.kind === 'reroll'))
      if (!rerollItem) return state
      const heroes = state.heroes.map((h, i) =>
        i === attempt.heroIdx ? { ...h, bag: h.bag.filter((b) => b.uid !== rerollItem.uid) } : h,
      )
      const roll = action.roll
      const total = roll + statOf(hero, challenge.stat) + luckOf(hero)
      const success = total >= challenge.difficulty
      const next = withLog(
        { ...state, heroes },
        entry(
          `${hero.def.name} gira el ${rerollItem.name} y repite (🎲${roll} → ${total} vs ${challenge.difficulty}): ${success ? '¡éxito!' : 'fallo de nuevo.'}`,
          success ? 'good' : 'bad',
        ),
      )
      return {
        ...next,
        phase: { t: 'challenge', challenge: { challenge, attempt: { heroIdx: attempt.heroIdx, roll, total, success } } },
      }
    }

    case 'CHALLENGE_RESOLVE': {
      if (state.phase.t !== 'challenge') return state
      const { challenge, attempt } = state.phase.challenge
      if (!attempt) return state
      if (attempt.success) {
        const options = pickN(challenge.rewardTable, 3).map(instantiate)
        return { ...state, phase: { t: 'reward', options, source: challenge.name } }
      }
      const hero = state.heroes[attempt.heroIdx]
      const { hero: hurt, died } = damageHero(hero, 1)
      const heroes = state.heroes.map((h, i) => (i === attempt.heroIdx ? hurt : h))
      let next = withLog(
        { ...state, heroes, phase: { t: 'explore' } },
        entry(`${hero.def.name} paga el fallo con 1 PV.`, 'bad'),
      )
      if (died) next = withLog(next, entry(`☠️ ${hero.def.name} ha caído.`, 'bad'))
      if (livingHeroes(heroes).length === 0) return partyWipe(next)
      return next
    }

    case 'CHALLENGE_SKIP': {
      if (state.phase.t !== 'challenge') return state
      return withLog(
        { ...state, phase: { t: 'explore' } },
        entry('Decidís no tentar a la suerte y seguís adelante.', 'info'),
      )
    }

    // ----- Botín -----

    case 'REWARD_PICK': {
      if (state.phase.t !== 'reward') return state
      return { ...state, phase: { ...state.phase, picked: action.optionIdx } }
    }

    case 'REWARD_ASSIGN': {
      if (state.phase.t !== 'reward' || state.phase.picked === undefined) return state
      const item = state.phase.options[state.phase.picked]
      const hero = state.heroes[action.heroIdx]
      if (!hero.alive) return state
      const { state: given, logs } = giveItem(state, action.heroIdx, item)
      return withLog({ ...given, phase: { t: 'explore' } }, ...logs)
    }

    case 'REWARD_SKIP': {
      if (state.phase.t !== 'reward') return state
      return withLog({ ...state, phase: { t: 'explore' } }, entry('Dejáis el botín atrás.', 'info'))
    }

    // ----- Fuera de combate -----

    case 'USE_ITEM': {
      if (state.phase.t !== 'explore') return state
      const hero = state.heroes[action.heroIdx]
      if (!hero.alive) return state
      const item = hero.bag.find((b) => b.uid === action.itemUid)
      if (!item) return state
      const applied = applyConsumable(state, action.heroIdx, item, false)
      if (!applied) return state
      return withLog(applied.state, ...applied.logs)
    }

    default:
      return state
  }
}

export { ITEMS }
