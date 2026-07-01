// Definiciones de héroes jugables.

import type { HeroDef, HeroInstance } from './types'
import { instantiate } from './items'

export const HEROES: HeroDef[] = [
  {
    id: 'bruno',
    name: 'Bruno',
    className: 'Guerrero',
    color: '#c0392b',
    flavor: 'Un veterano de mil asedios que golpea primero y pregunta después.',
    baseStats: { fuerza: 3, magia: 0, agilidad: 1, sabiduria: 1 },
    maxHp: 12,
    classStat: 'fuerza',
    weaponChoices: ['espada-corta', 'hacha-pesada'],
    armorChoices: ['cota-de-mallas', 'cuero-endurecido'],
    model: 'guerrero',
  },
  {
    id: 'lyra',
    name: 'Lyra',
    className: 'Maga',
    color: '#8e44ad',
    flavor: 'Estudió en la Torre Índigo hasta que la torre decidió estudiarla a ella.',
    baseStats: { fuerza: 0, magia: 3, agilidad: 1, sabiduria: 2 },
    maxHp: 8,
    classStat: 'magia',
    weaponChoices: ['baston-arcano', 'varita-astral'],
    armorChoices: ['tunica-encantada', 'cuero-endurecido'],
    model: 'maga',
  },
  {
    id: 'sombra',
    name: 'Sombra',
    className: 'Pícaro',
    color: '#2c3e50',
    flavor: 'Nadie recuerda su cara; todos recuerdan su factura.',
    baseStats: { fuerza: 1, magia: 0, agilidad: 3, sabiduria: 1 },
    maxHp: 9,
    classStat: 'agilidad',
    weaponChoices: ['dagas-gemelas', 'arco-corto'],
    armorChoices: ['cuero-endurecido', 'tunica-encantada'],
    model: 'picaro',
  },
  {
    id: 'elara',
    name: 'Elara',
    className: 'Clériga',
    color: '#d4a017',
    flavor: 'Su fe ilumina la mazmorra... y abolla cráneos con elegancia.',
    baseStats: { fuerza: 1, magia: 1, agilidad: 0, sabiduria: 3 },
    maxHp: 10,
    classStat: 'sabiduria',
    weaponChoices: ['maza-sagrada', 'baculo-del-alba'],
    armorChoices: ['habito-bendito', 'cota-de-mallas'],
    model: 'clerigo',
  },
]

export function createHero(def: HeroDef, weaponId: string, armorId: string): HeroInstance {
  return {
    def,
    hp: def.maxHp,
    equipment: { arma: instantiate(weaponId), armadura: instantiate(armorId) },
    bag: [instantiate('pocion-vida')],
    buffAttack: 0,
    defending: false,
    alive: true,
  }
}
