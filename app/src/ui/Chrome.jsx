import { useEffect, useRef, useState } from 'react'
import { cameraReadout, CHAPTERS } from '../store.js'

export default function Chrome({ data, chapter }) {
  const [clock, setClock] = useState('--:--:--')
  const coordsRef = useRef(null)

  useEffect(() => {
    const tick = () => setClock(new Date().toLocaleTimeString('en-GB'))
    tick()
    const clockTimer = setInterval(tick, 1000)

    // camera numbers are polled at 8 fps; they are decoration, not data
    const coordTimer = setInterval(() => {
      const node = coordsRef.current
      if (!node) return
      node.textContent =
        'CAM ' +
        cameraReadout.x.toFixed(1).padStart(6, ' ') +
        '  ' +
        cameraReadout.y.toFixed(1).padStart(5, ' ') +
        '  ' +
        cameraReadout.z.toFixed(1).padStart(5, ' ')
    }, 120)

    return () => {
      clearInterval(clockTimer)
      clearInterval(coordTimer)
    }
  }, [])

  const healthy = data.status === 'ready' ? /health/i.test(String(data.health?.status || 'healthy')) : null
  const statusWord =
    data.status === 'ready' ? (healthy ? 'HEALTHY' : 'DEGRADED') : data.status === 'error' ? 'UNREACHABLE' : 'SYNCING'

  return (
    <>
      <header className="chrome chrome-top">
        <div className="chrome-left">
          <span className="mark" aria-hidden="true" />
          <span>TELEMETRY / UNIFIED INGESTION API</span>
        </div>
        <div className="chrome-right">
          <span className="status">
            <i className={healthy ? '' : 'off'} aria-hidden="true" />
            {statusWord}
          </span>
          <span className="hide-sm">UPTIME {data.health?.uptime || ' / '}</span>
          <span className="hide-sm">{clock}</span>
          <a href="/docs">DOCS</a>
          <a href="/api">JSON</a>
          <a href="https://github.com/mr-snake-mr/telemetry">SRC</a>
        </div>
      </header>

      <footer className="chrome chrome-bottom">
        <span>
          {String(chapter).padStart(2, '0')} / {String(CHAPTERS - 1).padStart(2, '0')}
        </span>
        <span className="coords" ref={coordsRef}>
          CAM  / 
        </span>
        <span className="hide-sm">{data.overview?.version ? 'API v' + data.overview.version : 'API v / '}</span>
      </footer>
    </>
  )
}
