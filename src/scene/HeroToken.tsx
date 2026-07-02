// Ficha 3D de un héroe: figura low-poly construida con primitivas según la
// clase, con animación de balanceo, desplazamiento suave y barra de vida.

import { useEffect, useRef } from 'react'
import { Entity } from '@playcanvas/react'
import { Render } from '@playcanvas/react/components'
import { useAppEvent, useMaterial } from '@playcanvas/react/hooks'
import { Vec3, type Entity as PcEntity } from 'playcanvas'
import type { HeroInstance } from '../game/types'
import { maxHpOf } from '../game/logic'

function HealthBar({ ratio }: { ratio: number }) {
  const bg = useMaterial({ diffuse: '#3a0d0d' })
  const fgColor = ratio > 0.5 ? '#4caf50' : ratio > 0.25 ? '#ff9800' : '#f44336'
  const fg = useMaterial({ diffuse: fgColor, emissive: fgColor })
  const w = 1.1
  return (
    <Entity name="hp" position={[0, 2.15, 0]} rotation={[-35, 0, 0]}>
      <Entity scale={[w, 0.12, 0.03]}>
        <Render type="box" material={bg} />
      </Entity>
      <Entity position={[(-w * (1 - ratio)) / 2, 0, 0.02]} scale={[Math.max(0.01, w * ratio), 0.09, 0.03]}>
        <Render type="box" material={fg} />
      </Entity>
    </Entity>
  )
}

/** Cuerpo según clase; todas comparten cabeza y proporciones de ficha. */
function HeroBody({ hero }: { hero: HeroInstance }) {
  const cloth = useMaterial({ diffuse: hero.def.color })
  const clothDark = useMaterial({ diffuse: '#26262e' })
  const skin = useMaterial({ diffuse: '#e0ac69' })
  const metal = useMaterial({ diffuse: '#b0bec5', metalness: 0.7, useMetalness: true })
  const wood = useMaterial({ diffuse: '#6d4c41' })
  const glow = useMaterial({ diffuse: '#80d8ff', emissive: '#0091ea' })
  const gold = useMaterial({ diffuse: '#ffd54f', emissive: '#8d6e00' })

  const kind = hero.def.model
  return (
    <>
      {/* cuerpo */}
      {kind === 'maga' || kind === 'clerigo' ? (
        <Entity position={[0, 0.55, 0]} scale={[0.75, 1.1, 0.75]}>
          <Render type="cone" material={cloth} />
        </Entity>
      ) : (
        <Entity position={[0, 0.65, 0]} scale={[0.62, 0.62, 0.62]}>
          <Render type="capsule" material={cloth} />
        </Entity>
      )}
      {/* cabeza */}
      <Entity position={[0, 1.35, 0]} scale={[0.42, 0.42, 0.42]}>
        <Render type="sphere" material={skin} />
      </Entity>
      {/* distintivos de clase */}
      {kind === 'guerrero' && (
        <>
          <Entity position={[0, 1.62, 0]} scale={[0.4, 0.22, 0.4]}>
            <Render type="cylinder" material={metal} />
          </Entity>
          <Entity position={[0.5, 0.9, 0.1]} rotation={[0, 0, -15]} scale={[0.1, 0.9, 0.05]}>
            <Render type="box" material={metal} />
          </Entity>
          <Entity position={[-0.5, 0.8, 0.1]} scale={[0.45, 0.55, 0.08]}>
            <Render type="box" material={wood} />
          </Entity>
        </>
      )}
      {kind === 'maga' && (
        <>
          <Entity position={[0, 1.75, 0]} scale={[0.55, 0.55, 0.55]}>
            <Render type="cone" material={cloth} />
          </Entity>
          <Entity position={[0.5, 0.9, 0]} scale={[0.06, 1.5, 0.06]}>
            <Render type="cylinder" material={wood} />
          </Entity>
          <Entity position={[0.5, 1.7, 0]} scale={[0.18, 0.18, 0.18]}>
            <Render type="sphere" material={glow} />
          </Entity>
        </>
      )}
      {kind === 'picaro' && (
        <>
          <Entity position={[0, 1.55, 0]} scale={[0.5, 0.4, 0.5]}>
            <Render type="cone" material={clothDark} />
          </Entity>
          <Entity position={[0.45, 0.8, 0.15]} rotation={[0, 0, -30]} scale={[0.06, 0.45, 0.03]}>
            <Render type="box" material={metal} />
          </Entity>
          <Entity position={[-0.45, 0.8, 0.15]} rotation={[0, 0, 30]} scale={[0.06, 0.45, 0.03]}>
            <Render type="box" material={metal} />
          </Entity>
        </>
      )}
      {kind === 'clerigo' && (
        <>
          <Entity position={[0, 1.85, 0]} rotation={[90, 0, 0]} scale={[0.35, 0.35, 0.35]}>
            <Render type="torus" material={gold} />
          </Entity>
          <Entity position={[0.5, 0.95, 0]} scale={[0.07, 1.1, 0.07]}>
            <Render type="cylinder" material={wood} />
          </Entity>
          <Entity position={[0.5, 1.55, 0]} scale={[0.22, 0.28, 0.22]}>
            <Render type="box" material={metal} />
          </Entity>
        </>
      )}
    </>
  )
}

export function HeroToken({
  hero,
  target,
  attackSeq = 0,
}: {
  hero: HeroInstance
  target: [number, number, number]
  attackSeq?: number
}) {
  const rootRef = useRef<PcEntity>(null)
  const bobRef = useRef<PcEntity>(null)
  const pos = useRef(new Vec3(target[0], 0, target[2]))
  const t = useRef(Math.random() * 10)
  // animación transitoria: embestida al atacar, sacudida al encajar un golpe
  const anim = useRef<{ kind: 'lunge' | 'flinch'; t: number } | null>(null)
  const prevAttackSeq = useRef(attackSeq)
  const prevHp = useRef(hero.hp)

  useEffect(() => {
    if (attackSeq > 0 && attackSeq !== prevAttackSeq.current) anim.current = { kind: 'lunge', t: 0 }
    prevAttackSeq.current = attackSeq
  }, [attackSeq])

  useEffect(() => {
    if (hero.hp < prevHp.current && hero.alive) anim.current = { kind: 'flinch', t: 0 }
    prevHp.current = hero.hp
  }, [hero.hp, hero.alive])

  useAppEvent('update', (dt) => {
    t.current += dt
    const root = rootRef.current
    if (root) {
      const k = Math.min(1, dt * 3)
      pos.current.lerp(pos.current, new Vec3(target[0], 0, target[2]), k)
      root.setPosition(pos.current)
    }
    if (!hero.alive) return
    let ox = 0
    let oz = 0
    const a = anim.current
    if (a) {
      a.t += dt
      if (a.kind === 'lunge') {
        // arremete hacia el monstruo (+z) y vuelve
        const DUR = 0.45
        oz = Math.sin(Math.PI * Math.min(a.t / DUR, 1)) * 1.3
        if (a.t >= DUR) anim.current = null
      } else {
        // tiembla hacia los lados al encajar el golpe
        const DUR = 0.4
        ox = Math.sin(a.t * 42) * 0.16 * (1 - a.t / DUR)
        if (a.t >= DUR) anim.current = null
      }
    }
    bobRef.current?.setLocalPosition(ox, Math.sin(t.current * 2.2) * 0.05, oz)
  })

  return (
    <Entity ref={rootRef} name={`hero-${hero.def.id}`} position={[target[0], 0, target[2]]}>
      <Entity
        ref={bobRef}
        rotation={hero.alive ? [0, 180, 0] : [90, 180, 0]}
        position={hero.alive ? [0, 0, 0] : [0, 0.3, 0]}
      >
        <HeroBody hero={hero} />
      </Entity>
      {hero.alive && <HealthBar ratio={hero.hp / maxHpOf(hero)} />}
    </Entity>
  )
}
