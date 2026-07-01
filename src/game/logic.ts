// Cálculos derivados y tiradas: todo lo que combina héroe + equipo + dados.

import type { HeroInstance, ItemEffect, ItemInstance, StatKey } from './types'

export const rollD6 = (): number => 1 + Math.floor(Math.random() * 6)

function equippedEffects(hero: HeroInstance): ItemEffect[] {
  const items = [hero.equipment.arma, hero.equipment.armadura, hero.equipment.abalorio]
  return items.filter((i): i is ItemInstance => Boolean(i)).flatMap((i) => i.effects)
}

/** Valor efectivo de una característica: base + bonus de equipo. */
export function statOf(hero: HeroInstance, stat: StatKey): number {
  return (
    hero.def.baseStats[stat] +
    equippedEffects(hero)
      .filter((e) => e.kind === 'statBonus' && e.stat === stat)
      .reduce((sum, e) => sum + (e.kind === 'statBonus' ? e.amount : 0), 0)
  )
}

export function armorOf(hero: HeroInstance): number {
  return equippedEffects(hero).reduce((sum, e) => (e.kind === 'armor' ? sum + e.amount : sum), 0)
}

export function luckOf(hero: HeroInstance): number {
  return equippedEffects(hero).reduce((sum, e) => (e.kind === 'luck' ? sum + e.amount : sum), 0)
}

export function maxHpOf(hero: HeroInstance): number {
  return hero.def.maxHp + equippedEffects(hero).reduce((sum, e) => (e.kind === 'maxHp' ? sum + e.amount : sum), 0)
}

/** Perfil de ataque del arma equipada (o los puños, si no hay arma). */
export function weaponOf(hero: HeroInstance): { stat: StatKey; damage: number; name: string } {
  const arma = hero.equipment.arma
  const w = arma?.effects.find((e) => e.kind === 'weapon')
  if (arma && w && w.kind === 'weapon') return { stat: w.stat, damage: w.damage, name: arma.name }
  return { stat: 'fuerza', damage: 1, name: 'Puños' }
}

/** Abalorio con protección antitrampas y usos restantes, si lo hay. */
export function trapWardOf(hero: HeroInstance): ItemInstance | undefined {
  const a = hero.equipment.abalorio
  if (a && a.effects.some((e) => e.kind === 'trapWard') && (a.usesLeft ?? 0) > 0) return a
  return undefined
}

export const livingHeroes = (heroes: HeroInstance[]): number[] =>
  heroes.map((h, i) => (h.alive ? i : -1)).filter((i) => i >= 0)

export const randomLivingHero = (heroes: HeroInstance[]): number => {
  const alive = livingHeroes(heroes)
  return alive[Math.floor(Math.random() * alive.length)]
}
