// Cámara isométrica que sigue con suavidad al salón actual.

import { useRef } from 'react'
import { Entity } from '@playcanvas/react'
import { Camera } from '@playcanvas/react/components'
import { useAppEvent } from '@playcanvas/react/hooks'
import { Vec3, type Entity as PcEntity } from 'playcanvas'

const OFFSET = new Vec3(0, 13, -10)

export function CameraRig({ target }: { target: [number, number, number] }) {
  const ref = useRef<PcEntity>(null)
  const pos = useRef(new Vec3(target[0] + OFFSET.x, OFFSET.y, target[2] + OFFSET.z))
  const look = useRef(new Vec3(target[0], 0, target[2]))

  useAppEvent('update', (dt) => {
    const e = ref.current
    if (!e) return
    const k = Math.min(1, dt * 2.5)
    pos.current.lerp(pos.current, new Vec3(target[0] + OFFSET.x, OFFSET.y, target[2] + OFFSET.z), k)
    look.current.lerp(look.current, new Vec3(target[0], 0, target[2] + 1), k)
    e.setPosition(pos.current)
    e.lookAt(look.current)
  })

  return (
    <Entity ref={ref} name="camera" position={[pos.current.x, pos.current.y, pos.current.z]}>
      <Camera clearColor="#07070d" fov={42} farClip={120} />
    </Entity>
  )
}
