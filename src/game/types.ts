// Tipos centrales del juego.

export type StatKey = 'fuerza' | 'magia' | 'agilidad' | 'sabiduria'

export const STAT_LABEL: Record<StatKey, string> = {
  fuerza: 'Fuerza',
  magia: 'Magia',
  agilidad: 'Agilidad',
  sabiduria: 'Sabiduría',
}

export const STAT_ICON: Record<StatKey, string> = {
  fuerza: '💪',
  magia: '✨',
  agilidad: '🌀',
  sabiduria: '📖',
}

export type Stats = Record<StatKey, number>

// ---------------------------------------------------------------------------
// Sistema de objetos: un objeto es una composición de instancias de efectos.
// Añadir un objeto nuevo = componer efectos existentes (o añadir un efecto
// nuevo al union y tratarlo donde corresponda).
// ---------------------------------------------------------------------------

export type ItemSlot = 'arma' | 'armadura' | 'abalorio' | 'consumible'

export type ItemEffect =
  | { kind: 'statBonus'; stat: StatKey; amount: number } // pasivo equipado
  | { kind: 'weapon'; stat: StatKey; damage: number } // define ataque del arma
  | { kind: 'armor'; amount: number } // reduce probabilidad de ser golpeado
  | { kind: 'luck'; amount: number } // bonus a pruebas y trampas
  | { kind: 'maxHp'; amount: number } // vida máxima extra
  | { kind: 'heal'; amount: number } // consumible: cura
  | { kind: 'bomb'; damage: number } // consumible: daño directo al monstruo
  | { kind: 'sharpen'; amount: number } // consumible: bonus al próximo ataque
  | { kind: 'trapWard'; uses: number } // anula trampas (con usos limitados)
  | { kind: 'reroll' } // consumible: repetir una tirada de prueba

export interface Item {
  id: string
  name: string
  icon: string
  slot: ItemSlot
  effects: ItemEffect[]
  flavor?: string
}

/** Instancia concreta de un objeto (con estado propio, p. ej. usos restantes). */
export interface ItemInstance extends Item {
  uid: number
  usesLeft?: number
}

// ---------------------------------------------------------------------------
// Héroes
// ---------------------------------------------------------------------------

export type HeroModelKind = 'guerrero' | 'maga' | 'picaro' | 'clerigo'

export interface HeroDef {
  id: string
  name: string
  className: string
  color: string
  flavor: string
  baseStats: Stats
  maxHp: number
  classStat: StatKey
  weaponChoices: string[]
  armorChoices: string[]
  model: HeroModelKind
}

export interface HeroInstance {
  def: HeroDef
  hp: number
  equipment: { arma?: ItemInstance; armadura?: ItemInstance; abalorio?: ItemInstance }
  bag: ItemInstance[]
  buffAttack: number
  defending: boolean
  alive: boolean
}

// ---------------------------------------------------------------------------
// Monstruos
// ---------------------------------------------------------------------------

export type MonsterModelKind =
  | 'goblin'
  | 'rata'
  | 'esqueleto'
  | 'arana'
  | 'orco'
  | 'slime'
  | 'murcielago'
  | 'jefe'

export interface MonsterDef {
  id: string
  name: string
  icon: string // retrato para la interfaz de combate
  hp: number
  attack: number // bonus a su tirada de ataque
  defense: number // dificultad para golpearlo
  damage: number
  gold: number
  model: MonsterModelKind
  color: string
  scale: number
  flavor: string
  boss?: boolean
}

export interface MonsterInstance {
  def: MonsterDef
  hp: number
}

// ---------------------------------------------------------------------------
// Mazmorra: baraja de salones
// ---------------------------------------------------------------------------

export type Dir = 'N' | 'S' | 'E' | 'W'

export interface ChallengeDef {
  id: string
  name: string
  stat: StatKey
  difficulty: number
  flavor: string
  rewardTable: string[]
}

export interface TrapDef {
  id: string
  name: string
  stat: StatKey
  difficulty: number
  damage: number
  flavor: string
}

export type RoomEvent =
  | { type: 'nada'; text: string }
  | { type: 'monstruo'; monsterId: string }
  | { type: 'prueba'; challengeId: string }
  | { type: 'trampa'; trapId: string }

/** Carta de salón: no tiene posición hasta que el grupo la "roba" al cruzar una puerta. */
export interface RoomCard {
  id: number
  name: string
  event: RoomEvent
  seed: number
  isBoss?: boolean
}

/** Carta ya materializada en una celda de la rejilla. */
export interface PlacedRoom {
  card: RoomCard
  pos: [number, number]
}

// ---------------------------------------------------------------------------
// Estado global y fases
// ---------------------------------------------------------------------------

export interface LogEntry {
  text: string
  tone: 'info' | 'good' | 'bad' | 'event'
}

export interface CombatState {
  monster: MonsterInstance
  round: number
  acted: number[] // índices de héroes que ya actuaron esta ronda
  // seq crece con cada tirada para que la escena dispare la animación de ataque
  lastRoll?: { heroIdx: number; roll: number; total: number; hit: boolean; damage: number; seq: number }
}

export interface ChallengeAttempt {
  heroIdx: number
  roll: number
  total: number
  success: boolean
}

export interface ChallengeState {
  challenge: ChallengeDef
  attempt?: ChallengeAttempt
}

export interface TrapResult {
  trap: TrapDef
  heroIdx: number
  warded: boolean
  roll?: number
  total?: number
  avoided: boolean
  damage: number
}

export type Phase =
  | { t: 'heroSelect' }
  | { t: 'explore' }
  | { t: 'info'; title: string; text: string }
  | { t: 'combat'; combat: CombatState }
  | { t: 'challenge'; challenge: ChallengeState }
  | { t: 'trapRoll'; trap: TrapDef; heroIdx: number } // esperando la tirada de esquiva del jugador
  | { t: 'trap'; result: TrapResult }
  | { t: 'reward'; options: ItemInstance[]; picked?: number; source: string }
  | { t: 'victory' }
  | { t: 'defeat' }

export interface GameState {
  phase: Phase
  heroes: HeroInstance[]
  deck: RoomCard[] // cartas de salón aún no robadas
  placed: PlacedRoom[] // salones ya materializados en la rejilla
  edges: string[] // aristas abiertas (puertas) entre celdas, ver edgeKey()
  currentPos: [number, number] // celda donde está el grupo
  gold: number
  log: LogEntry[]
}

/** Petición de tirada: la bandeja de dados 3D la resuelve con la cara superior. */
export interface DiceRequest {
  title: string
  detail?: string
  bonus: number
  target?: number
  resolve: (roll: number) => void
}
