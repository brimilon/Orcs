// Catálogo de objetos. Cada objeto se construye componiendo instancias de
// efectos (`fx.*`), lo que permite crear objetos nuevos combinando efectos
// existentes sin tocar la lógica del juego.

import type { Item, ItemEffect, ItemInstance, ItemSlot, StatKey } from './types'
import { STAT_LABEL } from './types'

// Fábricas de efectos: la base de la composición.
export const fx = {
  stat: (stat: StatKey, amount: number): ItemEffect => ({ kind: 'statBonus', stat, amount }),
  weapon: (stat: StatKey, damage: number): ItemEffect => ({ kind: 'weapon', stat, damage }),
  armor: (amount: number): ItemEffect => ({ kind: 'armor', amount }),
  luck: (amount: number): ItemEffect => ({ kind: 'luck', amount }),
  maxHp: (amount: number): ItemEffect => ({ kind: 'maxHp', amount }),
  heal: (amount: number): ItemEffect => ({ kind: 'heal', amount }),
  bomb: (damage: number): ItemEffect => ({ kind: 'bomb', damage }),
  sharpen: (amount: number): ItemEffect => ({ kind: 'sharpen', amount }),
  trapWard: (uses: number): ItemEffect => ({ kind: 'trapWard', uses }),
  reroll: (): ItemEffect => ({ kind: 'reroll' }),
}

export function defineItem(
  id: string,
  name: string,
  icon: string,
  slot: ItemSlot,
  effects: ItemEffect[],
  flavor?: string,
): Item {
  return { id, name, icon, slot, effects, flavor }
}

const defs: Item[] = [
  // --- Armas ---
  defineItem('espada-corta', 'Espada corta', '🗡️', 'arma', [fx.weapon('fuerza', 2), fx.stat('fuerza', 1)]),
  defineItem('hacha-pesada', 'Hacha pesada', '🪓', 'arma', [fx.weapon('fuerza', 3), fx.stat('fuerza', 1), fx.stat('agilidad', -1)]),
  defineItem('mandoble-runico', 'Mandoble rúnico', '⚔️', 'arma', [fx.weapon('fuerza', 3), fx.stat('fuerza', 2)], 'Forjado en la Era de las Ascuas.'),
  defineItem('baston-arcano', 'Bastón arcano', '🪄', 'arma', [fx.weapon('magia', 2), fx.stat('magia', 1)]),
  defineItem('varita-astral', 'Varita astral', '☄️', 'arma', [fx.weapon('magia', 1), fx.stat('magia', 1), fx.luck(1)]),
  defineItem('orbe-de-ceniza', 'Orbe de ceniza', '🔮', 'arma', [fx.weapon('magia', 3), fx.stat('magia', 2)], 'Susurra nombres olvidados.'),
  defineItem('dagas-gemelas', 'Dagas gemelas', '🔪', 'arma', [fx.weapon('agilidad', 2), fx.stat('agilidad', 1)]),
  defineItem('arco-corto', 'Arco corto', '🏹', 'arma', [fx.weapon('agilidad', 2), fx.stat('agilidad', 1), fx.luck(1)]),
  defineItem('maza-sagrada', 'Maza sagrada', '🔨', 'arma', [fx.weapon('sabiduria', 2), fx.stat('sabiduria', 1)]),
  defineItem('baculo-del-alba', 'Báculo del alba', '🌅', 'arma', [fx.weapon('sabiduria', 2), fx.stat('sabiduria', 2), fx.maxHp(1)]),

  // --- Armaduras ---
  defineItem('cuero-endurecido', 'Cuero endurecido', '🦺', 'armadura', [fx.armor(1)]),
  defineItem('cota-de-mallas', 'Cota de mallas', '⛓️', 'armadura', [fx.armor(2), fx.stat('agilidad', -1)]),
  defineItem('tunica-encantada', 'Túnica encantada', '🧥', 'armadura', [fx.armor(1), fx.stat('magia', 1)]),
  defineItem('habito-bendito', 'Hábito bendito', '🥻', 'armadura', [fx.armor(1), fx.stat('sabiduria', 1)]),
  defineItem('coraza-de-obsidiana', 'Coraza de obsidiana', '🛡️', 'armadura', [fx.armor(3), fx.stat('agilidad', -1)], 'Pesada como una promesa rota.'),

  // --- Abalorios ---
  defineItem('anillo-de-fortuna', 'Anillo de fortuna', '💍', 'abalorio', [fx.luck(2)]),
  defineItem('amuleto-centinela', 'Amuleto centinela', '🧿', 'abalorio', [fx.trapWard(2)], 'Vibra ante el peligro oculto.'),
  defineItem('colgante-de-vitalidad', 'Colgante de vitalidad', '📿', 'abalorio', [fx.maxHp(3)]),
  defineItem('capa-de-sombras', 'Capa de sombras', '🌑', 'abalorio', [fx.stat('agilidad', 1), fx.armor(1)]),
  defineItem('gema-del-sabio', 'Gema del sabio', '💎', 'abalorio', [fx.stat('sabiduria', 1), fx.stat('magia', 1)]),

  // --- Consumibles ---
  defineItem('pocion-vida', 'Poción de vida', '🧪', 'consumible', [fx.heal(4)]),
  defineItem('pocion-mayor', 'Poción mayor', '⚗️', 'consumible', [fx.heal(8)]),
  defineItem('panecillo-de-hierro', 'Panecillo de hierro', '🥖', 'consumible', [fx.heal(2)], 'Duro, pero reconfortante.'),
  defineItem('bomba-de-fuego', 'Bomba de fuego', '💣', 'consumible', [fx.bomb(4)]),
  defineItem('frasco-de-acido', 'Frasco de ácido', '🧫', 'consumible', [fx.bomb(3)]),
  defineItem('piedra-de-afilar', 'Piedra de afilar', '🪨', 'consumible', [fx.sharpen(2)], 'El próximo ataque golpea con +2.'),
  defineItem('reloj-de-arena', 'Reloj de arena', '⏳', 'consumible', [fx.reroll()], 'Permite repetir una tirada de prueba.'),
]

export const ITEMS: Record<string, Item> = Object.fromEntries(defs.map((d) => [d.id, d]))

let uidCounter = 1

/** Crea una instancia viva del objeto (con su propio estado, p. ej. usos). */
export function instantiate(id: string): ItemInstance {
  const base = ITEMS[id]
  if (!base) throw new Error(`Objeto desconocido: ${id}`)
  const ward = base.effects.find((e) => e.kind === 'trapWard')
  return { ...base, effects: [...base.effects], uid: uidCounter++, usesLeft: ward ? ward.uses : undefined }
}

export function describeEffects(item: Item): string {
  return item.effects
    .map((e) => {
      switch (e.kind) {
        case 'statBonus':
          return `${STAT_LABEL[e.stat]} ${e.amount > 0 ? '+' : ''}${e.amount}`
        case 'weapon':
          return `Ataca con ${STAT_LABEL[e.stat]}, daño ${e.damage}`
        case 'armor':
          return `Armadura +${e.amount}`
        case 'luck':
          return `Suerte +${e.amount}`
        case 'maxHp':
          return `Vida máxima +${e.amount}`
        case 'heal':
          return `Cura ${e.amount} PV`
        case 'bomb':
          return `Inflige ${e.damage} de daño`
        case 'sharpen':
          return `Próximo ataque +${e.amount}`
        case 'trapWard':
          return `Anula trampas (${e.uses} usos)`
        case 'reroll':
          return 'Repite una tirada'
      }
    })
    .join(' · ')
}
