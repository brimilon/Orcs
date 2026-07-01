// Generación de la mazmorra: una baraja de cartas de salón sobre un camino
// autoevitante en rejilla. Cada carta lleva un evento oculto que se revela
// al entrar: nada (lo más probable), monstruo, sala de prueba o trampa.

import type { ChallengeDef, Dir, RoomCard, RoomEvent, TrapDef } from './types'
import { MONSTERS } from './monsters'

export const DUNGEON_LENGTH = 12 // salones normales; al final espera el jefe
export const ROOM_SPACING = 10 // separación entre centros de salón en unidades de mundo
export const ROOM_SIZE = 8

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'puerta-atrancada',
    name: 'La puerta atrancada',
    stat: 'fuerza',
    difficulty: 7,
    flavor: 'Una puerta de roble reforzado esconde una cámara del tesoro. Solo cede ante la fuerza bruta.',
    rewardTable: ['mandoble-runico', 'coraza-de-obsidiana', 'hacha-pesada', 'pocion-mayor', 'colgante-de-vitalidad', 'piedra-de-afilar'],
  },
  {
    id: 'runas-arcanas',
    name: 'Las runas arcanas',
    stat: 'magia',
    difficulty: 7,
    flavor: 'Un círculo de runas custodia un pedestal flotante. Hay que sintonizar su frecuencia mágica.',
    rewardTable: ['orbe-de-ceniza', 'varita-astral', 'gema-del-sabio', 'tunica-encantada', 'reloj-de-arena', 'bomba-de-fuego'],
  },
  {
    id: 'cerradura-maestra',
    name: 'La cerradura maestra',
    stat: 'agilidad',
    difficulty: 7,
    flavor: 'Un cofre erizado de agujas y engranajes. Un pulso firme puede vaciarlo sin perder dedos.',
    rewardTable: ['arco-corto', 'capa-de-sombras', 'anillo-de-fortuna', 'dagas-gemelas', 'frasco-de-acido', 'pocion-vida'],
  },
  {
    id: 'altar-antiguo',
    name: 'El altar antiguo',
    stat: 'sabiduria',
    difficulty: 7,
    flavor: 'Un altar cubierto de inscripciones. Interpretar el rito correcto otorga su bendición.',
    rewardTable: ['baculo-del-alba', 'habito-bendito', 'amuleto-centinela', 'colgante-de-vitalidad', 'pocion-mayor', 'panecillo-de-hierro'],
  },
]

export const TRAPS: TrapDef[] = [
  { id: 'dardos', name: 'Dardos ocultos', stat: 'agilidad', difficulty: 6, damage: 2, flavor: 'Un clic bajo la bota y la pared escupe dardos.' },
  { id: 'foso', name: 'Foso disimulado', stat: 'agilidad', difficulty: 6, damage: 3, flavor: 'El suelo era una sugerencia, no una promesa.' },
  { id: 'gas', name: 'Gas soporífero', stat: 'sabiduria', difficulty: 6, damage: 2, flavor: 'Un dulzor extraño en el aire. Demasiado dulce.' },
  { id: 'llamas-runicas', name: 'Llamas rúnicas', stat: 'magia', difficulty: 6, damage: 3, flavor: 'Las runas del umbral se encienden al pasar.' },
]

export const CHALLENGE_BY_ID: Record<string, ChallengeDef> = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]))
export const TRAP_BY_ID: Record<string, TrapDef> = Object.fromEntries(TRAPS.map((t) => [t.id, t]))

// Tablas de botín genéricas (recompensas tras vencer monstruos).
export const LOOT_COMUN = [
  'pocion-vida',
  'panecillo-de-hierro',
  'piedra-de-afilar',
  'frasco-de-acido',
  'cuero-endurecido',
  'espada-corta',
  'baston-arcano',
  'maza-sagrada',
  'reloj-de-arena',
]

const ROOM_NAMES = [
  'Sala de los Ecos',
  'Galería Hundida',
  'Cripta Menor',
  'Pasillo de las Cadenas',
  'Antesala Olvidada',
  'Bodega Sellada',
  'Sala del Pozo',
  'Osario Angosto',
  'Rotonda de Estatuas',
  'Celda Común',
  'Archivo en Ruinas',
  'Sala de la Fuente Seca',
  'Vestíbulo Agrietado',
  'Camarín del Vigía',
]

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)]

function rollEvent(): RoomEvent {
  const r = Math.random()
  // "Nada" es el resultado más probable, como manda la tradición.
  if (r < 0.4) {
    return {
      type: 'nada',
      text: pick([
        'Polvo, telarañas y un silencio espeso. Nada se mueve.',
        'Solo quedan muebles rotos y marcas de garras antiguas.',
        'Un eco lejano recorre el salón, pero nada os sale al paso.',
        'Huellas viejas cruzan el polvo. Quien las dejó ya no está.',
      ]),
    }
  }
  if (r < 0.7) return { type: 'monstruo', monsterId: pick(MONSTERS).id }
  if (r < 0.9) return { type: 'prueba', challengeId: pick(CHALLENGES).id }
  return { type: 'trampa', trapId: pick(TRAPS).id }
}

const DELTA: Record<Dir, [number, number]> = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] }
export const OPPOSITE: Record<Dir, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' }

/**
 * Camino autoevitante: dentro de una misma fila solo se avanza en una dirección
 * lateral fija, y hacia el norte siempre se entra en fila nueva, así el camino
 * nunca puede pisarse a sí mismo.
 */
function buildPath(length: number): [number, number][] {
  const path: [number, number][] = [[0, 0]]
  let [x, z] = [0, 0]
  let lateral: Dir = Math.random() < 0.5 ? 'E' : 'W'
  for (let i = 1; i < length; i++) {
    const goNorth = Math.random() < 0.6
    const dir: Dir = goNorth ? 'N' : lateral
    const [dx, dz] = DELTA[dir]
    x += dx
    z += dz
    if (goNorth) lateral = Math.random() < 0.5 ? 'E' : 'W'
    path.push([x, z])
  }
  return path
}

function dirBetween(a: [number, number], b: [number, number]): Dir {
  if (b[1] > a[1]) return 'N'
  if (b[1] < a[1]) return 'S'
  if (b[0] > a[0]) return 'E'
  return 'W'
}

/** Construye la baraja completa de salones: entrada, salones y guarida del jefe. */
export function buildDungeon(): RoomCard[] {
  const names = [...ROOM_NAMES].sort(() => Math.random() - 0.5)
  const path = buildPath(DUNGEON_LENGTH + 2) // + entrada y guarida
  const cards: RoomCard[] = path.map((pos, i) => {
    const isEntrance = i === 0
    const isBoss = i === path.length - 1
    const event: RoomEvent = isEntrance
      ? { type: 'nada', text: 'La entrada de la mazmorra. El aire huele a piedra vieja y a moho.' }
      : isBoss
        ? { type: 'monstruo', monsterId: 'senor-cripta' }
        : rollEvent()
    return {
      id: i,
      name: isEntrance ? 'Entrada de la Mazmorra' : isBoss ? 'Guarida del Señor de la Cripta' : names[(i - 1) % names.length],
      pos,
      event,
      seed: Math.floor(Math.random() * 1e9),
      isBoss,
    }
  })
  for (let i = 0; i < cards.length; i++) {
    if (i > 0) cards[i].entry = dirBetween(cards[i].pos, cards[i - 1].pos)
    if (i < cards.length - 1) cards[i].exit = dirBetween(cards[i].pos, cards[i + 1].pos)
  }
  return cards
}

/** Centro del salón en coordenadas de mundo. */
export function roomWorldPos(card: RoomCard): [number, number, number] {
  return [card.pos[0] * ROOM_SPACING, 0, card.pos[1] * ROOM_SPACING]
}
