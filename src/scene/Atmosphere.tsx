// Luz ambiente y niebla: la mazmorra se pierde en la oscuridad más allá de
// los salones revelados.

import { useEffect } from 'react'
import { useApp } from '@playcanvas/react/hooks'
import { Color, FOG_LINEAR } from 'playcanvas'

export function Atmosphere() {
  const app = useApp()
  useEffect(() => {
    app.scene.ambientLight = new Color(0.16, 0.15, 0.2)
    app.scene.fog.type = FOG_LINEAR
    app.scene.fog.color = new Color(0.03, 0.03, 0.06)
    app.scene.fog.start = 22
    app.scene.fog.end = 48
  }, [app])
  return null
}
