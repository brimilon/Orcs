// Registro de la aventura, con desplazamiento automático a la última entrada.

import { useEffect, useRef } from 'react'
import type { LogEntry } from '../game/types'

export function LogPanel({ log }: { log: LogEntry[] }) {
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [log.length])

  return (
    <div className="log-panel">
      <div className="log-title">📜 Crónica</div>
      <div className="log-entries">
        {log.map((e, i) => (
          <div key={i} className={`log-entry tone-${e.tone}`}>
            {e.text}
          </div>
        ))}
        <div ref={endRef} />
      </div>
    </div>
  )
}
