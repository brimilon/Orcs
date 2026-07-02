// Bandeja de dados 3D con física: mantén pulsado para cargar fuerza y suelta
// para lanzar. El impulso y el giro dependen de la fuerza cargada, y la cara
// que queda hacia arriba cuando el dado se detiene es la jugada.

import { useCallback, useEffect, useRef, useState } from 'react'
import { Application, Entity } from '@playcanvas/react'
import { Camera, Collision, Light, Render, RigidBody } from '@playcanvas/react/components'
import { useAppEvent, useMaterial, usePhysics } from '@playcanvas/react/hooks'
import { Quat, Vec3, type Entity as PcEntity } from 'playcanvas'
import type { DiceRequest } from '../game/types'

const rand = (a: number, b: number) => a + Math.random() * (b - a)

// Disposición clásica de pips por cara (caras opuestas suman 7):
// +Y=1, -Y=6, +X=2, -X=5, +Z=3, -Z=4
const PIP_OFFSET = 0.26
const PIP_LAYOUT: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-PIP_OFFSET, -PIP_OFFSET], [PIP_OFFSET, PIP_OFFSET]],
  3: [[-PIP_OFFSET, -PIP_OFFSET], [0, 0], [PIP_OFFSET, PIP_OFFSET]],
  4: [[-PIP_OFFSET, -PIP_OFFSET], [-PIP_OFFSET, PIP_OFFSET], [PIP_OFFSET, -PIP_OFFSET], [PIP_OFFSET, PIP_OFFSET]],
  5: [[-PIP_OFFSET, -PIP_OFFSET], [-PIP_OFFSET, PIP_OFFSET], [0, 0], [PIP_OFFSET, -PIP_OFFSET], [PIP_OFFSET, PIP_OFFSET]],
  6: [[-PIP_OFFSET, -PIP_OFFSET], [-PIP_OFFSET, 0], [-PIP_OFFSET, PIP_OFFSET], [PIP_OFFSET, -PIP_OFFSET], [PIP_OFFSET, 0], [PIP_OFFSET, PIP_OFFSET]],
}

interface FaceSpec {
  value: number
  normal: [number, number, number]
  // convierte offsets 2D (u, v) de la cara a coordenadas locales del dado
  place: (u: number, v: number) => [number, number, number]
  rot: [number, number, number]
}

const F = 0.502 // media arista + epsilon para que el pip no z-pelee
const FACES: FaceSpec[] = [
  { value: 1, normal: [0, 1, 0], place: (u, v) => [u, F, v], rot: [0, 0, 0] },
  { value: 6, normal: [0, -1, 0], place: (u, v) => [u, -F, v], rot: [180, 0, 0] },
  { value: 2, normal: [1, 0, 0], place: (u, v) => [F, u, v], rot: [0, 0, -90] },
  { value: 5, normal: [-1, 0, 0], place: (u, v) => [-F, u, v], rot: [0, 0, 90] },
  { value: 3, normal: [0, 0, 1], place: (u, v) => [u, v, F], rot: [90, 0, 0] },
  { value: 4, normal: [0, 0, -1], place: (u, v) => [u, v, -F], rot: [-90, 0, 0] },
]

/** Cara superior actual del dado (y cuán "plana" está apoyado, 0..1). */
function readTopFace(die: PcEntity): { value: number; flat: number } {
  const m = die.getWorldTransform()
  let best = { value: 1, flat: -1 }
  const tmp = new Vec3()
  for (const f of FACES) {
    tmp.set(f.normal[0], f.normal[1], f.normal[2])
    const world = m.transformVector(tmp, new Vec3()).normalize()
    if (world.y > best.flat) best = { value: f.value, flat: world.y }
  }
  return best
}

function Die({ dieRef }: { dieRef: React.RefObject<PcEntity | null> }) {
  const ivory = useMaterial({ diffuse: '#f2ecdc' })
  const pip = useMaterial({ diffuse: '#1d1a26' })
  return (
    <Entity ref={dieRef} name="die" position={[0, 0.65, -1.2]} scale={[0.95, 0.95, 0.95]}>
      <Render type="box" material={ivory} />
      <Collision type="box" halfExtents={[0.475, 0.475, 0.475]} />
      <RigidBody type="dynamic" mass={1} friction={0.55} restitution={0.42} angularDamping={0.08} linearDamping={0.02} />
      {FACES.flatMap((f) =>
        PIP_LAYOUT[f.value].map(([u, v], i) => (
          <Entity key={`${f.value}-${i}`} position={f.place(u, v)} rotation={f.rot} scale={[0.17, 0.03, 0.17]}>
            <Render type="cylinder" material={pip} />
          </Entity>
        )),
      )}
    </Entity>
  )
}

function Tray() {
  const felt = useMaterial({ diffuse: '#254032' })
  const wood = useMaterial({ diffuse: '#4e342e' })
  const wallH = 1.5
  const W = 7 // ancho interior
  const D = 5.4 // fondo interior
  return (
    <Entity name="tray">
      <Entity position={[0, -0.25, 0]} scale={[W, 0.5, D]}>
        <Render type="box" material={felt} />
        <Collision type="box" halfExtents={[W / 2, 0.25, D / 2]} />
        <RigidBody type="static" friction={0.6} restitution={0.3} />
      </Entity>
      {(
        [
          { pos: [0, wallH / 2 - 0.2, D / 2 + 0.2] as [number, number, number], scale: [W + 0.9, wallH, 0.4] as [number, number, number] },
          { pos: [0, wallH / 2 - 0.2, -D / 2 - 0.2] as [number, number, number], scale: [W + 0.9, wallH, 0.4] as [number, number, number] },
          { pos: [W / 2 + 0.2, wallH / 2 - 0.2, 0] as [number, number, number], scale: [0.4, wallH, D + 0.9] as [number, number, number] },
          { pos: [-W / 2 - 0.2, wallH / 2 - 0.2, 0] as [number, number, number], scale: [0.4, wallH, D + 0.9] as [number, number, number] },
        ]
      ).map((w, i) => (
        <Entity key={i} position={w.pos} scale={w.scale}>
          <Render type="box" material={wood} />
          <Collision type="box" halfExtents={[w.scale[0] / 2, w.scale[1] / 2, w.scale[2] / 2]} />
          <RigidBody type="static" friction={0.5} restitution={0.5} />
        </Entity>
      ))}
      {/* techo invisible para que el dado no salga volando de la bandeja */}
      <Entity position={[0, 4, 0]}>
        <Collision type="box" halfExtents={[W / 2 + 1, 0.25, D / 2 + 1]} />
        <RigidBody type="static" restitution={0.1} />
      </Entity>
    </Entity>
  )
}

function TrayCamera() {
  const ref = useRef<PcEntity>(null)
  useEffect(() => {
    ref.current?.lookAt(0, -0.4, 0.4)
  }, [])
  return (
    <Entity ref={ref} name="dice-cam" position={[0, 7.6, -5]}>
      <Camera clearColor="#141020" fov={38} />
    </Entity>
  )
}

/**
 * Corre dentro de la <Application>: detecta cuándo el dado lanzado queda en
 * reposo, lo endereza si quedó apoyado contra una pared y lee la cara.
 */
function DieWatcher({
  dieRef,
  thrown,
  onResult,
}: {
  dieRef: React.RefObject<PcEntity | null>
  thrown: boolean
  onResult: (value: number) => void
}) {
  const restT = useRef(0)
  const totalT = useRef(0)
  const nudges = useRef(0)
  const done = useRef(false)
  const { isPhysicsLoaded } = usePhysics()

  useEffect(() => {
    if (thrown) {
      restT.current = 0
      totalT.current = 0
      nudges.current = 0
      done.current = false
    }
  }, [thrown])

  useAppEvent('update', (dt) => {
    if (!thrown || done.current || !isPhysicsLoaded) return
    const die = dieRef.current
    const rb = die?.rigidbody
    if (!die || !rb) return
    totalT.current += dt
    const speed = rb.linearVelocity.length() + rb.angularVelocity.length()
    if (speed < 0.12) restT.current += dt
    else restT.current = 0

    const settled = restT.current > 0.4
    const timedOut = totalT.current > 8
    if (!settled && !timedOut) return

    const face = readTopFace(die)
    if (face.flat < 0.82 && nudges.current < 2 && !timedOut) {
      // quedó de canto contra una pared: un empujón y a seguir rodando
      nudges.current += 1
      restT.current = 0
      rb.applyImpulse(new Vec3(rand(-0.8, 0.8), 2.6, rand(-0.8, 0.8)))
      rb.applyTorqueImpulse(new Vec3(rand(-0.4, 0.4), rand(-0.4, 0.4), rand(-0.4, 0.4)))
      return
    }
    done.current = true
    onResult(face.value)
  })

  return null
}

function PhysicsProbe({ onReady }: { onReady: () => void }) {
  const { isPhysicsLoaded, physicsError } = usePhysics()
  useEffect(() => {
    if (isPhysicsLoaded) onReady()
  }, [isPhysicsLoaded, onReady])
  useEffect(() => {
    if (physicsError) console.error('[dados] física no disponible:', physicsError)
  }, [physicsError])
  return null
}

export function DiceTray({ request }: { request: DiceRequest }) {
  const dieRef = useRef<PcEntity>(null)
  const [ready, setReady] = useState(false)
  const [thrown, setThrown] = useState(false)
  const [result, setResult] = useState<number | null>(null)
  const [charging, setCharging] = useState(false)
  const [power, setPower] = useState(0)
  const raf = useRef(0)
  const chargeStart = useRef(0)

  // medidor de fuerza: onda triangular mientras se mantiene pulsado
  useEffect(() => {
    if (!charging) return
    const tick = (now: number) => {
      const t = (now - chargeStart.current) / 1000
      const tri = 1 - Math.abs(1 - ((t * 1.4) % 2)) // 0→1→0
      setPower(tri)
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [charging])

  const startCharge = useCallback(() => {
    if (!ready || thrown) return
    chargeStart.current = performance.now()
    setCharging(true)
  }, [ready, thrown])

  const releaseThrow = useCallback(() => {
    if (!charging) return
    setCharging(false)
    const die = dieRef.current
    const rb = die?.rigidbody
    if (!rb) return
    const p = power
    rb.teleport(
      new Vec3(rand(-1.6, 1.6), 2.1, -1.7),
      new Quat().setFromEulerAngles(rand(0, 360), rand(0, 360), rand(0, 360)),
    )
    rb.linearVelocity = new Vec3(rand(-1, 1) * (0.6 + p * 1.6), 0.6 + p * 1.6, 2.6 + p * 7.5)
    rb.angularVelocity = new Vec3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().mulScalar(4 + p * 26)
    setThrown(true)
  }, [charging, power])

  const handleResult = useCallback(
    (value: number) => {
      setResult(value)
      setTimeout(() => request.resolve(value), 1200)
    },
    [request],
  )

  const total = result !== null ? result + request.bonus : null

  return (
    <div className="dice-overlay">
      <div className="dice-modal">
        <div className="dice-header">
          <div className="dice-title">🎲 {request.title}</div>
          {request.detail && <div className="dice-detail">{request.detail}</div>}
          <div className="dice-numbers">
            <span>
              Bono <strong>{request.bonus >= 0 ? `+${request.bonus}` : request.bonus}</strong>
            </span>
            {request.target !== undefined && (
              <span>
                Objetivo <strong>{request.target}</strong>
              </span>
            )}
          </div>
        </div>
        <div
          className="dice-canvas"
          onPointerDown={startCharge}
          onPointerUp={releaseThrow}
          onPointerLeave={releaseThrow}
        >
          <Application graphicsDeviceOptions={{ antialias: true }} usePhysics>
            <PhysicsProbe onReady={() => setReady(true)} />
            <Entity name="dice-light" rotation={[-60, 25, 0]}>
              <Light type="directional" color="#fff3dd" intensity={1.1} castShadows />
            </Entity>
            <Entity name="dice-fill" position={[0, 3, -3]}>
              <Light type="omni" color="#6688ff" intensity={0.5} range={14} />
            </Entity>
            <TrayCamera />
            <Tray />
            <Die dieRef={dieRef} />
            <DieWatcher dieRef={dieRef} thrown={thrown} onResult={handleResult} />
          </Application>
          {result !== null && (
            <div className="dice-result">
              <span className="dice-face">{result}</span>
              <span className="dice-sum">
                {result} + {request.bonus} = <strong>{total}</strong>
                {request.target !== undefined && (
                  <em className={total! >= request.target ? 'good' : 'bad'}>
                    {total! >= request.target ? ' ¡Lo logras!' : ' No basta...'}
                  </em>
                )}
              </span>
            </div>
          )}
          {!thrown && (
            <div className="dice-hint">
              {ready ? (charging ? '¡Suelta para lanzar!' : 'Mantén pulsado para cargar fuerza') : 'Preparando los dados...'}
            </div>
          )}
        </div>
        <div className="power-meter">
          <div className="power-fill" style={{ width: `${power * 100}%` }} />
        </div>
      </div>
    </div>
  )
}
