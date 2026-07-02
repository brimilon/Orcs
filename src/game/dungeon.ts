// La mazmorra: una baraja de cartas de salón que se materializan sobre una
// rejilla a medida que el grupo cruza puertas. Las puertas son aristas
// abiertas entre celdas; el mapa se bifurca y permite retroceder, y solo se
// roba carta al entrar en una celda inexplorada.

import type { ChallengeDef, Dir, PlacedRoom, RoomCard, RoomEvent, TrapDef } from './types'
import { MONSTERS } from './monsters'

export const DUNGEON_LENGTH = 12 // salones normales; la última carta es el jefe
export const ROOM_SPACING = 10 // separación entre centros de salón en unidades de mundo
export const ROOM_SIZE = 8

export const DIRS: Dir[] = ['N', 'E', 'S', 'W']
export const DELTA: Record<Dir, [number, number]> = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] }
export const OPPOSITE: Record<Dir, Dir> = { N: 'S', S: 'N', E: 'W', W: 'E' }

export const cellKey = (p: [number, number]): string => `${p[0]},${p[1]}`

export const neighborCell = (p: [number, number], d: Dir): [number, number] => [
  p[0] + DELTA[d][0],
  p[1] + DELTA[d][1],
]

/** Clave canónica de una arista entre dos celdas adyacentes. */
export function edgeKey(a: [number, number], b: [number, number]): string {
  const [ka, kb] = [cellKey(a), cellKey(b)].sort()
  return `${ka}|${kb}`
}

/** Centro del salón en coordenadas de mundo. */
export function roomWorldPos(pos: [number, number]): [number, number, number] {
  return [pos[0] * ROOM_SPACING, 0, pos[1] * ROOM_SPACING]
}

// ---------------------------------------------------------------------------
// Pruebas y trampas
// ---------------------------------------------------------------------------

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

/** Baraja completa: entrada primero, guarida del jefe como última carta. */
export function buildDeck(): RoomCard[] {
  const names = [...ROOM_NAMES].sort(() => Math.random() - 0.5)
  const cards: RoomCard[] = []
  for (let i = 0; i <= DUNGEON_LENGTH + 1; i++) {
    const isEntrance = i === 0
    const isBoss = i === DUNGEON_LENGTH + 1
    cards.push({
      id: i,
      name: isEntrance ? 'Entrada de la Mazmorra' : isBoss ? 'Guarida del Señor de la Cripta' : names[(i - 1) % names.length],
      event: isEntrance
        ? { type: 'nada', text: 'La entrada de la mazmorra. El aire huele a piedra vieja y a moho.' }
        : isBoss
          ? { type: 'monstruo', monsterId: 'senor-cripta' }
          : rollEvent(),
      seed: Math.floor(Math.random() * 1e9),
      isBoss,
    })
  }
  return cards
}

/**
 * Puertas de un salón recién colocado: siempre la de entrada, y con suerte
 * varias más hacia celdas vacías (ahí nacen las bifurcaciones).
 */
export function chooseDoors(pos: [number, number], entryDir: Dir | null, occupied: Set<string>): Dir[] {
  const doors: Dir[] = entryDir ? [entryDir] : []
  for (const d of DIRS) {
    if (d === entryDir) continue
    const empty = !occupied.has(cellKey(neighborCell(pos, d)))
    if (empty && Math.random() < 0.5) doors.push(d)
  }
  // garantiza al menos una salida hacia lo inexplorado si es posible
  const hasExitToEmpty = doors.some((d) => !occupied.has(cellKey(neighborCell(pos, d))))
  if (!hasExitToEmpty) {
    const candidates = DIRS.filter((d) => d !== entryDir && !occupied.has(cellKey(neighborCell(pos, d))))
    if (candidates.length) doors.push(pick(candidates))
  }
  return doors
}

/** ¿Queda alguna puerta abierta hacia una celda inexplorada? */
export function hasFrontier(placed: PlacedRoom[], edges: string[]): boolean {
  const occupied = new Set(placed.map((r) => cellKey(r.pos)))
  const open = new Set(edges)
  return placed.some((room) =>
    DIRS.some((d) => {
      const n = neighborCell(room.pos, d)
      return open.has(edgeKey(room.pos, n)) && !occupied.has(cellKey(n))
    }),
  )
}

/** Abre una puerta de emergencia hacia una celda vacía para no encerrar al grupo. */
export function forceFrontierEdge(placed: PlacedRoom[]): string | null {
  const occupied = new Set(placed.map((r) => cellKey(r.pos)))
  const rooms = [...placed].sort(() => Math.random() - 0.5)
  for (const room of rooms) {
    for (const d of DIRS) {
      const n = neighborCell(room.pos, d)
      if (!occupied.has(cellKey(n))) return edgeKey(room.pos, n)
    }
  }
  return null
}

/** Direcciones con puerta abierta desde una celda. */
export function openDirsFrom(pos: [number, number], edges: string[]): Dir[] {
  const open = new Set(edges)
  return DIRS.filter((d) => open.has(edgeKey(pos, neighborCell(pos, d))))
}
