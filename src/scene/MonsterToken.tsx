// Ficha 3D de un monstruo: cada especie es una composición propia de
// primitivas con extremidades, ojos y atrezo, más animaciones de ataque,
// daño (destello rojo) y muerte (colapso).

import { useEffect, useRef, useState } from 'react'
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

/** Pierna/brazo genérico de dos segmentos. */
function Limb({
  pos,
  rot,
  len = 0.5,
  thick = 0.09,
  material,
}: {
  pos: [number, number, number]
  rot: [number, number, number]
  len?: number
  thick?: number
  material: ReturnType<typeof useMaterial>
}) {
  return (
    <Entity position={pos} rotation={rot}>
      <Entity position={[0, -len / 2, 0]} scale={[thick, len, thick]}>
        <Render type="capsule" material={material} />
      </Entity>
    </Entity>
  )
}

function Body({ monster, hurt }: { monster: MonsterInstance; hurt: boolean }) {
  const def = monster.def
  const emissive = hurt ? '#ff3d2e' : '#000000'
  const main = useMaterial({ diffuse: def.color, emissive })
  const mainDark = useMaterial({ diffuse: '#3d3d3d', emissive })
  const belly = useMaterial({ diffuse: '#c8b98a', emissive })
  const dark = useMaterial({ diffuse: '#212121' })
  const bone = useMaterial({ diffuse: '#e8e4d8', emissive })
  const leather = useMaterial({ diffuse: '#5d4037' })
  const metal = useMaterial({ diffuse: '#8d99a4', metalness: 0.75, useMetalness: true })
  const eye = useMaterial({ diffuse: '#ff1744', emissive: '#d50000' })
  const eyeYellow = useMaterial({ diffuse: '#ffd740', emissive: '#c79100' })
  const slimeMat = useMaterial({ diffuse: def.color, emissive, opacity: 0.72, blendType: BLEND_NORMAL })
  const slimeCore = useMaterial({ diffuse: def.color, emissive: hurt ? '#ff3d2e' : '#4a3b00' })
  const purpleGlow = useMaterial({ diffuse: '#b388ff', emissive: '#651fff' })
  const gold = useMaterial({ diffuse: '#ffd54f', emissive: '#8d6e00' })

  const wingL = useRef<PcEntity>(null)
  const wingR = useRef<PcEntity>(null)
  const orbitRef = useRef<PcEntity>(null)
  const t = useRef(Math.random() * 10)

  useAppEvent('update', (dt) => {
    t.current += dt
    if (def.model === 'murcielago') {
      const a = Math.sin(t.current * 9) * 40
      wingL.current?.setLocalEulerAngles(0, 0, a)
      wingR.current?.setLocalEulerAngles(0, 0, -a)
    }
    if (def.model === 'jefe') {
      orbitRef.current?.setLocalEulerAngles(0, (t.current * 40) % 360, 0)
    }
  })

  switch (def.model) {
    case 'goblin':
      return (
        <>
          {/* torso rechoncho con barriga */}
          <Entity position={[0, 0.52, 0]} scale={[0.6, 0.55, 0.52]}>
            <Render type="capsule" material={main} />
          </Entity>
          <Entity position={[0, 0.45, 0.14]} scale={[0.42, 0.34, 0.3]}>
            <Render type="sphere" material={belly} />
          </Entity>
          {/* taparrabos */}
          <Entity position={[0, 0.3, 0]} scale={[0.5, 0.22, 0.42]}>
            <Render type="box" material={leather} />
          </Entity>
          {/* cabeza con orejotas puntiagudas */}
          <Entity position={[0, 1.02, 0]} scale={[0.46, 0.4, 0.44]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0.32, 1.12, 0]} rotation={[0, 0, -70]} scale={[0.09, 0.4, 0.04]}>
            <Render type="cone" material={main} />
          </Entity>
          <Entity position={[-0.32, 1.12, 0]} rotation={[0, 0, 70]} scale={[0.09, 0.4, 0.04]}>
            <Render type="cone" material={main} />
          </Entity>
          {/* nariz ganchuda y ojos amarillos */}
          <Entity position={[0, 0.98, 0.24]} rotation={[100, 0, 0]} scale={[0.08, 0.18, 0.08]}>
            <Render type="cone" material={main} />
          </Entity>
          <Entity position={[0.12, 1.08, 0.19]} scale={[0.08, 0.08, 0.08]}>
            <Render type="sphere" material={eyeYellow} />
          </Entity>
          <Entity position={[-0.12, 1.08, 0.19]} scale={[0.08, 0.08, 0.08]}>
            <Render type="sphere" material={eyeYellow} />
          </Entity>
          {/* brazos y piernas */}
          <Limb pos={[0.34, 0.72, 0]} rot={[0, 0, -35]} len={0.42} material={main} />
          <Limb pos={[-0.34, 0.72, 0.05]} rot={[45, 0, 30]} len={0.42} material={main} />
          <Limb pos={[0.16, 0.28, 0]} rot={[0, 0, -8]} len={0.3} thick={0.1} material={main} />
          <Limb pos={[-0.16, 0.28, 0]} rot={[0, 0, 8]} len={0.3} thick={0.1} material={main} />
          {/* daga oxidada en la mano izquierda */}
          <Entity position={[-0.48, 0.42, 0.22]} rotation={[40, 0, 20]} scale={[0.05, 0.42, 0.02]}>
            <Render type="box" material={metal} />
          </Entity>
        </>
      )
    case 'rata':
      return (
        <>
          {/* cuerpo alargado con lomo oscuro */}
          <Entity position={[0, 0.36, -0.05]} scale={[0.58, 0.46, 1.15]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0, 0.5, -0.15]} scale={[0.44, 0.3, 0.85]}>
            <Render type="sphere" material={mainDark} />
          </Entity>
          {/* cabeza afilada con hocico */}
          <Entity position={[0, 0.45, 0.62]} scale={[0.36, 0.33, 0.5]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0, 0.4, 0.95]} rotation={[95, 0, 0]} scale={[0.13, 0.3, 0.13]}>
            <Render type="cone" material={main} />
          </Entity>
          {/* orejas redondas y ojos rojos */}
          <Entity position={[0.16, 0.68, 0.5]} scale={[0.14, 0.16, 0.05]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[-0.16, 0.68, 0.5]} scale={[0.14, 0.16, 0.05]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0.12, 0.52, 0.78]} scale={[0.06, 0.06, 0.06]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[-0.12, 0.52, 0.78]} scale={[0.06, 0.06, 0.06]}>
            <Render type="sphere" material={eye} />
          </Entity>
          {/* bigotes */}
          <Entity position={[0.2, 0.42, 0.88]} rotation={[0, -25, 0]} scale={[0.3, 0.015, 0.015]}>
            <Render type="box" material={bone} />
          </Entity>
          <Entity position={[-0.2, 0.42, 0.88]} rotation={[0, 25, 0]} scale={[0.3, 0.015, 0.015]}>
            <Render type="box" material={bone} />
          </Entity>
          {/* patas y cola sinuosa de dos tramos */}
          <Limb pos={[0.25, 0.25, 0.35]} rot={[0, 0, -12]} len={0.24} thick={0.07} material={main} />
          <Limb pos={[-0.25, 0.25, 0.35]} rot={[0, 0, 12]} len={0.24} thick={0.07} material={main} />
          <Limb pos={[0.27, 0.25, -0.4]} rot={[0, 0, -12]} len={0.24} thick={0.08} material={main} />
          <Limb pos={[-0.27, 0.25, -0.4]} rot={[0, 0, 12]} len={0.24} thick={0.08} material={main} />
          <Entity position={[0, 0.3, -0.75]} rotation={[70, 0, 0]} scale={[0.06, 0.55, 0.06]}>
            <Render type="cylinder" material={dark} />
          </Entity>
          <Entity position={[0, 0.18, -1.15]} rotation={[110, 15, 0]} scale={[0.045, 0.5, 0.045]}>
            <Render type="cylinder" material={dark} />
          </Entity>
        </>
      )
    case 'esqueleto':
      return (
        <>
          {/* columna, costillar y pelvis */}
          <Entity position={[0, 0.85, 0]} scale={[0.07, 0.75, 0.07]}>
            <Render type="cylinder" material={bone} />
          </Entity>
          {[1.12, 0.98, 0.84].map((y, i) => (
            <Entity key={i} position={[0, y, 0]} rotation={[90, 0, 0]} scale={[0.42 - i * 0.04, 0.4 - i * 0.04, 0.3]}>
              <Render type="torus" material={bone} />
            </Entity>
          ))}
          <Entity position={[0, 0.52, 0]} scale={[0.34, 0.18, 0.22]}>
            <Render type="box" material={bone} />
          </Entity>
          {/* cráneo con cuencas encendidas y mandíbula */}
          <Entity position={[0, 1.45, 0]} scale={[0.36, 0.36, 0.36]}>
            <Render type="sphere" material={bone} />
          </Entity>
          <Entity position={[0, 1.28, 0.05]} scale={[0.24, 0.12, 0.2]}>
            <Render type="box" material={bone} />
          </Entity>
          <Entity position={[0.1, 1.5, 0.15]} scale={[0.09, 0.09, 0.06]}>
            <Render type="sphere" material={dark} />
          </Entity>
          <Entity position={[-0.1, 1.5, 0.15]} scale={[0.09, 0.09, 0.06]}>
            <Render type="sphere" material={dark} />
          </Entity>
          <Entity position={[0.1, 1.5, 0.17]} scale={[0.045, 0.045, 0.045]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[-0.1, 1.5, 0.17]} scale={[0.045, 0.045, 0.045]}>
            <Render type="sphere" material={eye} />
          </Entity>
          {/* brazos y piernas de hueso */}
          <Limb pos={[0.28, 1.1, 0]} rot={[0, 0, -20]} len={0.42} thick={0.055} material={bone} />
          <Limb pos={[-0.28, 1.1, 0.06]} rot={[55, 0, 25]} len={0.42} thick={0.055} material={bone} />
          <Limb pos={[0.12, 0.45, 0]} rot={[0, 0, -5]} len={0.44} thick={0.06} material={bone} />
          <Limb pos={[-0.12, 0.45, 0]} rot={[0, 0, 5]} len={0.44} thick={0.06} material={bone} />
          {/* espada mellada y escudo con el color del monstruo */}
          <Entity position={[-0.52, 0.95, 0.35]} rotation={[50, 0, 15]} scale={[0.07, 0.75, 0.025]}>
            <Render type="box" material={metal} />
          </Entity>
          <Entity position={[0.45, 0.95, 0.05]} rotation={[0, 15, 0]} scale={[0.06, 0.5, 0.4]}>
            <Render type="box" material={main} />
          </Entity>
        </>
      )
    case 'arana':
      return (
        <>
          {/* abdomen grande con marca, cefalotórax y cabeza */}
          <Entity position={[0, 0.6, -0.45]} scale={[0.75, 0.65, 0.85]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0, 0.85, -0.5]} scale={[0.35, 0.3, 0.45]}>
            <Render type="sphere" material={mainDark} />
          </Entity>
          <Entity position={[0, 0.5, 0.25]} scale={[0.48, 0.42, 0.5]}>
            <Render type="sphere" material={main} />
          </Entity>
          {/* cuatro ojos brillantes y quelíceros */}
          <Entity position={[0.1, 0.6, 0.62]} scale={[0.07, 0.07, 0.07]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[-0.1, 0.6, 0.62]} scale={[0.07, 0.07, 0.07]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[0.22, 0.55, 0.55]} scale={[0.05, 0.05, 0.05]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[-0.22, 0.55, 0.55]} scale={[0.05, 0.05, 0.05]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[0.1, 0.35, 0.62]} rotation={[160, 0, 0]} scale={[0.06, 0.2, 0.06]}>
            <Render type="cone" material={dark} />
          </Entity>
          <Entity position={[-0.1, 0.35, 0.62]} rotation={[160, 0, 0]} scale={[0.06, 0.2, 0.06]}>
            <Render type="cone" material={dark} />
          </Entity>
          {/* ocho patas articuladas en dos segmentos */}
          {[-50, -20, 15, 45].map((a) => (
            <Entity key={a} rotation={[0, a, 0]}>
              {[1, -1].map((side) => (
                <Entity key={side} position={[side * 0.35, 0.6, 0]}>
                  <Entity position={[side * 0.32, 0.18, 0]} rotation={[0, 0, side * -50]} scale={[0.65, 0.055, 0.055]}>
                    <Render type="capsule" material={dark} />
                  </Entity>
                  <Entity position={[side * 0.72, -0.05, 0]} rotation={[0, 0, side * 55]} scale={[0.6, 0.05, 0.05]}>
                    <Render type="capsule" material={dark} />
                  </Entity>
                </Entity>
              ))}
            </Entity>
          ))}
        </>
      )
    case 'orco':
      return (
        <>
          {/* torso macizo, barriga y hombrera de cuero */}
          <Entity position={[0, 0.85, 0]} scale={[0.95, 0.85, 0.72]}>
            <Render type="capsule" material={main} />
          </Entity>
          <Entity position={[0, 0.72, 0.2]} scale={[0.6, 0.5, 0.4]}>
            <Render type="sphere" material={belly} />
          </Entity>
          <Entity position={[0.42, 1.32, 0]} scale={[0.42, 0.24, 0.42]}>
            <Render type="sphere" material={leather} />
          </Entity>
          <Entity position={[0, 0.52, 0]} scale={[0.8, 0.16, 0.6]}>
            <Render type="box" material={leather} />
          </Entity>
          {/* cabezón con mandíbula y colmillos hacia arriba */}
          <Entity position={[0, 1.62, 0.05]} scale={[0.52, 0.46, 0.5]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0, 1.45, 0.18]} scale={[0.4, 0.18, 0.3]}>
            <Render type="box" material={main} />
          </Entity>
          <Entity position={[0.15, 1.56, 0.3]} scale={[0.06, 0.16, 0.06]}>
            <Render type="cone" material={bone} />
          </Entity>
          <Entity position={[-0.15, 1.56, 0.3]} scale={[0.06, 0.16, 0.06]}>
            <Render type="cone" material={bone} />
          </Entity>
          {/* orejas puntiagudas y ojillos furiosos */}
          <Entity position={[0.36, 1.7, 0]} rotation={[0, 0, -75]} scale={[0.07, 0.22, 0.04]}>
            <Render type="cone" material={main} />
          </Entity>
          <Entity position={[-0.36, 1.7, 0]} rotation={[0, 0, 75]} scale={[0.07, 0.22, 0.04]}>
            <Render type="cone" material={main} />
          </Entity>
          <Entity position={[0.13, 1.7, 0.24]} scale={[0.06, 0.06, 0.06]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[-0.13, 1.7, 0.24]} scale={[0.06, 0.06, 0.06]}>
            <Render type="sphere" material={eye} />
          </Entity>
          {/* brazos gruesos y piernas cortas */}
          <Limb pos={[0.52, 1.15, 0]} rot={[0, 0, -30]} len={0.6} thick={0.15} material={main} />
          <Limb pos={[-0.52, 1.15, 0.08]} rot={[40, 0, 28]} len={0.6} thick={0.15} material={main} />
          <Limb pos={[0.24, 0.45, 0]} rot={[0, 0, -6]} len={0.42} thick={0.16} material={main} />
          <Limb pos={[-0.24, 0.45, 0]} rot={[0, 0, 6]} len={0.42} thick={0.16} material={main} />
          {/* garrote con pinchos */}
          <Entity position={[-0.85, 0.85, 0.35]} rotation={[45, 0, 20]}>
            <Entity scale={[0.14, 1.1, 0.14]}>
              <Render type="cylinder" material={leather} />
            </Entity>
            <Entity position={[0, 0.5, 0]} scale={[0.26, 0.34, 0.26]}>
              <Render type="sphere" material={dark} />
            </Entity>
            {[0, 90, 180, 270].map((a) => (
              <Entity key={a} position={[0, 0.5, 0]} rotation={[90, 0, a]}>
                <Entity position={[0, 0.22, 0]} scale={[0.06, 0.18, 0.06]}>
                  <Render type="cone" material={metal} />
                </Entity>
              </Entity>
            ))}
          </Entity>
        </>
      )
    case 'slime':
      return (
        <>
          {/* masa principal translúcida con núcleo visible */}
          <Entity position={[0, 0.48, 0]} scale={[1.15, 0.8, 1.15]}>
            <Render type="sphere" material={slimeMat} />
          </Entity>
          <Entity position={[0, 0.42, 0]} scale={[0.4, 0.34, 0.4]}>
            <Render type="sphere" material={slimeCore} />
          </Entity>
          {/* burbuja secundaria y goterones alrededor */}
          <Entity position={[0.35, 0.85, -0.15]} scale={[0.34, 0.3, 0.34]}>
            <Render type="sphere" material={slimeMat} />
          </Entity>
          {[
            [0.75, 0.35],
            [-0.7, 0.2],
            [0.2, -0.75],
            [-0.4, -0.6],
          ].map(([x, z], i) => (
            <Entity key={i} position={[x, 0.09, z]} scale={[0.16, 0.12, 0.16]}>
              <Render type="sphere" material={slimeMat} />
            </Entity>
          ))}
          {/* ojos hundidos y brillo de superficie */}
          <Entity position={[0.2, 0.62, 0.48]} scale={[0.1, 0.12, 0.06]}>
            <Render type="sphere" material={dark} />
          </Entity>
          <Entity position={[-0.2, 0.62, 0.48]} scale={[0.1, 0.12, 0.06]}>
            <Render type="sphere" material={dark} />
          </Entity>
          <Entity position={[0, 0.42, 0.52]} rotation={[0, 0, 90]} scale={[0.05, 0.3, 0.04]}>
            <Render type="box" material={dark} />
          </Entity>
          <Entity position={[-0.3, 0.92, 0.25]} scale={[0.09, 0.06, 0.09]}>
            <Render type="sphere" material={bone} />
          </Entity>
        </>
      )
    case 'murcielago':
      return (
        <>
          {/* cuerpo peludo y cabeza con orejas largas */}
          <Entity position={[0, 1.25, 0]} scale={[0.42, 0.5, 0.38]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0, 1.62, 0.05]} scale={[0.32, 0.3, 0.3]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0.13, 1.85, 0]} rotation={[0, 0, -12]} scale={[0.09, 0.28, 0.05]}>
            <Render type="cone" material={main} />
          </Entity>
          <Entity position={[-0.13, 1.85, 0]} rotation={[0, 0, 12]} scale={[0.09, 0.28, 0.05]}>
            <Render type="cone" material={main} />
          </Entity>
          {/* ojos y colmillos */}
          <Entity position={[0.09, 1.65, 0.24]} scale={[0.055, 0.055, 0.055]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[-0.09, 1.65, 0.24]} scale={[0.055, 0.055, 0.055]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[0.06, 1.5, 0.24]} rotation={[180, 0, 0]} scale={[0.03, 0.09, 0.03]}>
            <Render type="cone" material={bone} />
          </Entity>
          <Entity position={[-0.06, 1.5, 0.24]} rotation={[180, 0, 0]} scale={[0.03, 0.09, 0.03]}>
            <Render type="cone" material={bone} />
          </Entity>
          {/* alas membranosas de dos segmentos con garra */}
          <Entity ref={wingL} position={[0.2, 1.35, 0]}>
            <Entity position={[0.4, 0.05, 0]} rotation={[0, 0, -12]} scale={[0.8, 0.045, 0.5]}>
              <Render type="box" material={mainDark} />
            </Entity>
            <Entity position={[0.95, -0.08, 0]} rotation={[0, 0, -30]} scale={[0.55, 0.04, 0.38]}>
              <Render type="box" material={mainDark} />
            </Entity>
            <Entity position={[0.75, 0.16, 0.1]} scale={[0.05, 0.12, 0.05]}>
              <Render type="cone" material={bone} />
            </Entity>
          </Entity>
          <Entity ref={wingR} position={[-0.2, 1.35, 0]}>
            <Entity position={[-0.4, 0.05, 0]} rotation={[0, 0, 12]} scale={[0.8, 0.045, 0.5]}>
              <Render type="box" material={mainDark} />
            </Entity>
            <Entity position={[-0.95, -0.08, 0]} rotation={[0, 0, 30]} scale={[0.55, 0.04, 0.38]}>
              <Render type="box" material={mainDark} />
            </Entity>
            <Entity position={[-0.75, 0.16, 0.1]} scale={[0.05, 0.12, 0.05]}>
              <Render type="cone" material={bone} />
            </Entity>
          </Entity>
          {/* patitas recogidas */}
          <Limb pos={[0.1, 1.0, 0]} rot={[20, 0, -8]} len={0.2} thick={0.05} material={mainDark} />
          <Limb pos={[-0.1, 1.0, 0]} rot={[20, 0, 8]} len={0.2} thick={0.05} material={mainDark} />
        </>
      )
    case 'jefe':
      return (
        <>
          {/* túnica en dos capas y coraza */}
          <Entity position={[0, 0.75, 0]} scale={[1.5, 1.5, 1.5]}>
            <Render type="cone" material={mainDark} />
          </Entity>
          <Entity position={[0, 1.05, 0]} scale={[1.15, 1.3, 1.15]}>
            <Render type="cone" material={main} />
          </Entity>
          <Entity position={[0, 1.55, 0.08]} scale={[0.62, 0.5, 0.4]}>
            <Render type="sphere" material={dark} />
          </Entity>
          {/* hombreras y cabeza coronada */}
          <Entity position={[0.55, 1.75, 0]} scale={[0.4, 0.3, 0.4]}>
            <Render type="sphere" material={dark} />
          </Entity>
          <Entity position={[-0.55, 1.75, 0]} scale={[0.4, 0.3, 0.4]}>
            <Render type="sphere" material={dark} />
          </Entity>
          <Entity position={[0, 2.15, 0]} scale={[0.5, 0.48, 0.48]}>
            <Render type="sphere" material={main} />
          </Entity>
          <Entity position={[0, 2.45, 0]} scale={[0.4, 0.16, 0.4]}>
            <Render type="cylinder" material={gold} />
          </Entity>
          {[0, 72, 144, 216, 288].map((a) => (
            <Entity key={a} rotation={[0, a, 0]}>
              <Entity position={[0.18, 2.58, 0]} scale={[0.05, 0.16, 0.05]}>
                <Render type="cone" material={gold} />
              </Entity>
            </Entity>
          ))}
          {/* cuernos curvos en dos tramos */}
          <Entity position={[0.32, 2.42, 0]} rotation={[0, 0, -35]} scale={[0.12, 0.4, 0.12]}>
            <Render type="cone" material={bone} />
          </Entity>
          <Entity position={[0.48, 2.62, 0]} rotation={[0, 0, -70]} scale={[0.08, 0.3, 0.08]}>
            <Render type="cone" material={bone} />
          </Entity>
          <Entity position={[-0.32, 2.42, 0]} rotation={[0, 0, 35]} scale={[0.12, 0.4, 0.12]}>
            <Render type="cone" material={bone} />
          </Entity>
          <Entity position={[-0.48, 2.62, 0]} rotation={[0, 0, 70]} scale={[0.08, 0.3, 0.08]}>
            <Render type="cone" material={bone} />
          </Entity>
          {/* rostro en sombra con ojos ardientes */}
          <Entity position={[0, 2.15, 0.2]} scale={[0.36, 0.3, 0.26]}>
            <Render type="sphere" material={dark} />
          </Entity>
          <Entity position={[0.13, 2.2, 0.38]} scale={[0.09, 0.09, 0.09]}>
            <Render type="sphere" material={eye} />
          </Entity>
          <Entity position={[-0.13, 2.2, 0.38]} scale={[0.09, 0.09, 0.09]}>
            <Render type="sphere" material={eye} />
          </Entity>
          {/* guadaña ceremonial con gema */}
          <Entity position={[0.95, 1.3, 0.1]} rotation={[0, 0, -8]}>
            <Entity scale={[0.09, 2.3, 0.09]}>
              <Render type="cylinder" material={dark} />
            </Entity>
            <Entity position={[-0.25, 1.05, 0]} rotation={[0, 0, -70]} scale={[0.65, 0.12, 0.03]}>
              <Render type="box" material={metal} />
            </Entity>
            <Entity position={[0, 1.2, 0]} scale={[0.16, 0.22, 0.16]}>
              <Render type="sphere" material={purpleGlow} />
            </Entity>
          </Entity>
          {/* cristales rúnicos orbitando */}
          <Entity ref={orbitRef} position={[0, 1.6, 0]}>
            {[0, 120, 240].map((a) => (
              <Entity key={a} rotation={[0, a, 0]}>
                <Entity position={[1.25, Math.sin((a / 180) * Math.PI) * 0.2, 0]} rotation={[0, 0, 15]}>
                  <Entity scale={[0.12, 0.3, 0.12]}>
                    <Render type="cone" material={purpleGlow} />
                  </Entity>
                  <Entity position={[0, -0.28, 0]} rotation={[180, 0, 0]} scale={[0.12, 0.3, 0.12]}>
                    <Render type="cone" material={purpleGlow} />
                  </Entity>
                </Entity>
              </Entity>
            ))}
          </Entity>
        </>
      )
  }
}

export function MonsterToken({
  monster,
  position,
  attackSeq = 0,
  dying = false,
}: {
  monster: MonsterInstance
  position: [number, number, number]
  attackSeq?: number
  dying?: boolean
}) {
  const bobRef = useRef<PcEntity>(null)
  const t = useRef(Math.random() * 10)
  const floats = monster.def.model === 'murcielago' || monster.def.model === 'jefe'
  const anim = useRef<{ kind: 'lunge'; t: number } | null>(null)
  const deathT = useRef(0)
  const prevAttackSeq = useRef(attackSeq)
  const prevHp = useRef(monster.hp)
  const [hurt, setHurt] = useState(false)

  useEffect(() => {
    if (attackSeq > 0 && attackSeq !== prevAttackSeq.current) anim.current = { kind: 'lunge', t: 0 }
    prevAttackSeq.current = attackSeq
  }, [attackSeq])

  // destello rojo al recibir daño
  useEffect(() => {
    if (monster.hp < prevHp.current) {
      setHurt(true)
      const timer = setTimeout(() => setHurt(false), 220)
      prevHp.current = monster.hp
      return () => clearTimeout(timer)
    }
    prevHp.current = monster.hp
  }, [monster.hp])

  useAppEvent('update', (dt) => {
    t.current += dt
    const b = bobRef.current
    if (!b) return
    const s = monster.def.scale
    if (dying) {
      // colapsa: se aplasta y se hunde
      deathT.current = Math.min(1, deathT.current + dt * 1.4)
      const k = 1 - deathT.current
      b.setLocalScale(s * (1 + deathT.current * 0.4), Math.max(0.02, s * k), s * (1 + deathT.current * 0.4))
      b.setLocalPosition(0, -deathT.current * 0.25, 0)
      return
    }
    let oz = 0
    const a = anim.current
    if (a) {
      a.t += dt
      const DUR = 0.4
      // arremete hacia los héroes (−z) y regresa
      oz = -Math.sin(Math.PI * Math.min(a.t / DUR, 1)) * 1.4
      if (a.t >= DUR) anim.current = null
    }
    const amp = floats ? 0.18 : 0.06
    b.setLocalPosition(0, Math.sin(t.current * (floats ? 3 : 2)) * amp + (floats ? 0.15 : 0), oz)
    b.setLocalScale(s, s, s)
  })

  const s = monster.def.scale
  return (
    <Entity name={`monster-${monster.def.id}`} position={position}>
      <Entity ref={bobRef} scale={[s, s, s]}>
        <Body monster={monster} hurt={hurt} />
      </Entity>
      {!dying && (
        <HealthBar
          ratio={monster.hp / monster.def.hp}
          y={monster.def.boss ? 3.2 : 2.3}
          width={monster.def.boss ? 2 : 1.4}
        />
      )}
    </Entity>
  )
}
