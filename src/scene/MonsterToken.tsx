// Ficha 3D de un monstruo: cada especie se compone con primitivas distintas.

import { useRef } from 'react'
import { Entity } from '@playcanvas/react'
import { Render } from '@playcanvas/react/components'
import { useAppEvent, useMaterial } from '@playcanvas/react/hooks'
import { BLEND_NORMAL, type Entity as PcEntity } from 'playcanvas'
import type { MonsterInstance } from '../game/types'

function HealthBar({ ratio, width = 1.4, y = 2.4 }: { ratio: number; width?: number; y?: number }) {
  const bg = useMaterial({ diffuse: '#3a0d0d' })
  const fg = useMaterial({ diffuse: '#e53935', emissive: '#b71c1c' })
  return (
    <Entity name="hp" position={[0, y, 0]} rotation={[-35, 0, 0]}>
      <Entity scale={[width, 0.14, 0.03]}>
        <Render type="box" material={bg} />
      </Entity>
      <Entity position={[(-width * (1 - ratio)) / 2, 0, 0.02]} scale={[Math.max(0.01, width * ratio), 0.1, 0.03]}>
        <Render type="box" material={fg} />
      </Entity>
    </Entity>
  )
}

function Body({ monster }: { monster: MonsterInstance }) {
  const def = monster.def
  const main = useMaterial({ diffuse: def.color })
  const dark = useMaterial({ diffuse: '#212121' })
  const bone = useMaterial({ diffuse: '#e8e4d8' })
  const eye = useMaterial({ diffuse: '#ff1744', emissive: '#d50000' })
  const slimeMat = useMaterial({ diffuse: def.color, opacity: 0.75, blendType: BLEND_NORMAL })
  const wingRef = useRef<PcEntity>(null)
  const wingRef2 = useRef<PcEntity>(null)
  const t = useRef(0)

  useAppEvent('update', (dt) => {
    t.current += dt
    if (def.model === 'murcielago') {
      const a = Math.sin(t.current * 10) * 35
      wingRef.current?.setLocalEulerAngles(0, 0, a)
      wingRef2.current?.setLocalEulerAngles(0, 0, -a)
    }
  })

  switch (def.model) {
    case 'goblin':
      return (
        <>
          <Entity position={[0, 0.5, 0]} scale={[0.55, 0.55, 0.55]}>
            <Render type="capsule" material={main} />
          </Entity>
          <Entity position={[0, 1.05, 0]} scale={[0.45, 0.4, 0.45]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0.3, 1.15, 0]} rotation={[0, 0, -60]} scale={[0.1, 0.35, 0.05]}>
            <Render type="cone" material={main} />
          </Entity>
          <Entity position={[-0.3, 1.15, 0]} rotation={[0, 0, 60]} scale={[0.1, 0.35, 0.05]}>
            <Render type="cone" material={main} />
          </Entity>
          <Entity position={[0.4, 0.6, 0.2]} rotation={[45, 0, 0]} scale={[0.06, 0.5, 0.06]}>
            <Render type="cylinder" material={dark} />
          </Entity>
        </>
      )
    case 'rata':
      return (
        <>
          <Entity position={[0, 0.35, 0]} scale={[0.6, 0.5, 1.1]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0, 0.5, 0.6]} scale={[0.35, 0.35, 0.45]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0, 0.48, 0.9]} rotation={[90, 0, 0]} scale={[0.12, 0.25, 0.12]}>
            <Render type="cone" material={dark} />
          </Entity>
          <Entity position={[0, 0.35, -0.8]} rotation={[75, 0, 0]} scale={[0.06, 0.7, 0.06]}>
            <Render type="cylinder" material={dark} />
          </Entity>
        </>
      )
    case 'esqueleto':
      return (
        <>
          <Entity position={[0, 0.7, 0]} scale={[0.42, 0.8, 0.3]}>
            <Render type="capsule" material={bone} />
          </Entity>
          <Entity position={[0, 1.45, 0]} scale={[0.38, 0.38, 0.38]}>
            <Render type="sphere" material={bone} />
          </Entity>
          <Entity position={[0.1, 1.48, 0.17]} scale={[0.07, 0.07, 0.07]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[-0.1, 1.48, 0.17]} scale={[0.07, 0.07, 0.07]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[0.45, 0.85, 0.1]} rotation={[0, 0, -20]} scale={[0.07, 0.8, 0.05]}>
            <Render type="box" material={main} />
          </Entity>
        </>
      )
    case 'arana':
      return (
        <>
          <Entity position={[0, 0.55, 0]} scale={[0.8, 0.6, 0.9]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0, 0.55, 0.6]} scale={[0.4, 0.35, 0.4]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0.12, 0.65, 0.85]} scale={[0.06, 0.06, 0.06]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[-0.12, 0.65, 0.85]} scale={[0.06, 0.06, 0.06]}>
            <Render type="sphere" material={eye} />
          </Entity>
          {[-40, -15, 15, 40].map((a) => (
            <Entity key={`l${a}`} rotation={[0, a, 0]}>
              <Entity position={[0.75, 0.45, 0]} rotation={[0, 0, -35]} scale={[0.75, 0.06, 0.06]}>
                <Render type="box" material={dark} />
              </Entity>
              <Entity position={[-0.75, 0.45, 0]} rotation={[0, 0, 35]} scale={[0.75, 0.06, 0.06]}>
                <Render type="box" material={dark} />
              </Entity>
            </Entity>
          ))}
        </>
      )
    case 'orco':
      return (
        <>
          <Entity position={[0, 0.8, 0]} scale={[0.9, 0.85, 0.7]}>
            <Render type="capsule" material={main} />
          </Entity>
          <Entity position={[0, 1.65, 0]} scale={[0.5, 0.45, 0.5]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0.12, 1.55, 0.22]} rotation={[15, 0, 0]} scale={[0.07, 0.18, 0.07]}>
            <Render type="cone" material={bone} />
          </Entity>
          <Entity position={[-0.12, 1.55, 0.22]} rotation={[15, 0, 0]} scale={[0.07, 0.18, 0.07]}>
            <Render type="cone" material={bone} />
          </Entity>
          <Entity position={[0.7, 0.9, 0.1]} rotation={[0, 0, -25]} scale={[0.16, 1, 0.16]}>
            <Render type="cylinder" material={dark} />
          </Entity>
        </>
      )
    case 'slime':
      return (
        <>
          <Entity position={[0, 0.45, 0]} scale={[1.1, 0.75, 1.1]}>
            <Render type="sphere" material={slimeMat} />
          </Entity>
          <Entity position={[0.2, 0.6, 0.45]} scale={[0.09, 0.09, 0.09]}>
            <Render type="sphere" material={dark} />
          </Entity>
          <Entity position={[-0.2, 0.6, 0.45]} scale={[0.09, 0.09, 0.09]}>
            <Render type="sphere" material={dark} />
          </Entity>
        </>
      )
    case 'murcielago':
      return (
        <>
          <Entity position={[0, 1.3, 0]} scale={[0.45, 0.4, 0.4]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0.15, 1.6, 0]} rotation={[0, 0, -25]} scale={[0.08, 0.2, 0.05]}>
            <Render type="cone" material={main} />
          </Entity>
          <Entity position={[-0.15, 1.6, 0]} rotation={[0, 0, 25]} scale={[0.08, 0.2, 0.05]}>
            <Render type="cone" material={main} />
          </Entity>
          <Entity ref={wingRef} position={[0.25, 1.3, 0]}>
            <Entity position={[0.45, 0, 0]} scale={[0.9, 0.04, 0.5]}>
              <Render type="box" material={dark} />
            </Entity>
          </Entity>
          <Entity ref={wingRef2} position={[-0.25, 1.3, 0]}>
            <Entity position={[-0.45, 0, 0]} scale={[0.9, 0.04, 0.5]}>
              <Render type="box" material={dark} />
            </Entity>
          </Entity>
        </>
      )
    case 'jefe':
      return (
        <>
          <Entity position={[0, 1, 0]} scale={[1.1, 1.05, 0.9]}>
            <Render type="capsule" material={main} />
          </Entity>
          <Entity position={[0, 2.05, 0]} scale={[0.6, 0.55, 0.6]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0.3, 2.5, 0]} rotation={[0, 0, -30]} scale={[0.14, 0.55, 0.14]}>
            <Render type="cone" material={bone} />
          </Entity>
          <Entity position={[-0.3, 2.5, 0]} rotation={[0, 0, 30]} scale={[0.14, 0.55, 0.14]}>
            <Render type="cone" material={bone} />
          </Entity>
          <Entity position={[0.16, 2.1, 0.27]} scale={[0.1, 0.1, 0.1]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[-0.16, 2.1, 0.27]} scale={[0.1, 0.1, 0.1]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[0.9, 1.2, 0.1]} rotation={[0, 0, -20]} scale={[0.12, 1.6, 0.12]}>
            <Render type="cylinder" material={dark} />
          </Entity>
          <Entity position={[0.9, 2.1, 0.18]} scale={[0.3, 0.4, 0.3]}>
            <Render type="cone" material={eye} />
          </Entity>
        </>
      )
  }
}

export function MonsterToken({ monster, position }: { monster: MonsterInstance; position: [number, number, number] }) {
  const bobRef = useRef<PcEntity>(null)
  const t = useRef(Math.random() * 10)
  const floats = monster.def.model === 'murcielago' || monster.def.model === 'jefe'

  useAppEvent('update', (dt) => {
    t.current += dt
    const amp = floats ? 0.18 : 0.06
    bobRef.current?.setLocalPosition(0, Math.sin(t.current * (floats ? 3 : 2)) * amp + (floats ? 0.15 : 0), 0)
  })

  const s = monster.def.scale
  return (
    <Entity name={`monster-${monster.def.id}`} position={position}>
      <Entity ref={bobRef} rotation={[0, 0, 0]} scale={[s, s, s]}>
        <Body monster={monster} />
      </Entity>
      <HealthBar ratio={monster.hp / monster.def.hp} y={monster.def.boss ? 3.2 : 2.3} width={monster.def.boss ? 2 : 1.4} />
    </Entity>
  )
}
