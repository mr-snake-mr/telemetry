import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import * as THREE from 'three'
import Scene from './scene/Scene.jsx'
import Chrome from './ui/Chrome.jsx'
import Spine from './ui/Spine.jsx'
import Hero from './ui/Hero.jsx'
import Field from './ui/Field.jsx'
import Latency from './ui/Latency.jsx'
import Projects from './ui/Projects.jsx'
import Ledger from './ui/Ledger.jsx'
import Interface from './ui/Interface.jsx'
import Inspector from './ui/Inspector.jsx'
import { useTelemetry, spatialize } from './data.js'
import { CHAPTERS, scrollState } from './store.js'

gsap.registerPlugin(ScrollToPlugin)

export default function App() {
  const data = useTelemetry()
  const events = useMemo(() => spatialize(data.events), [data.events])

  const [hoveredId, setHoveredId] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [projectFilter, setProjectFilter] = useState(null)
  const [hoverProject, setHoverProject] = useState(null)
  const [latencyRange, setLatencyRange] = useState(null)
  const [chapter, setChapter] = useState(0)
  const focusRef = useRef(null)

  const activeProject = hoverProject || projectFilter

  // What the ledger and the CSV keep: pinned project + latency fence.
  const isVisible = useCallback(
    (ev) => {
      if (projectFilter && ev.project_name !== projectFilter) return false
      if (latencyRange && (ev.latency < latencyRange[0] || ev.latency > latencyRange[1])) return false
      return true
    },
    [projectFilter, latencyRange]
  )

  // Scroll position, measured against the real section boxes so uneven chapters still line up.
  useEffect(() => {
    const measure = () => {
      const nodes = Array.from(document.querySelectorAll('.chapter'))
      if (!nodes.length) return
      const y = window.scrollY
      let pos = 0
      for (let i = 0; i < nodes.length; i++) {
        const top = nodes[i].offsetTop
        const h = nodes[i].offsetHeight
        if (y >= top && y < top + h) {
          pos = i + Math.min(1, Math.max(0, (y - top) / h))
          break
        }
        if (y >= top + h) pos = Math.min(CHAPTERS - 1, i + 1)
      }
      scrollState.progress = pos / (CHAPTERS - 1)
      setChapter(Math.round(pos))
    }

    measure()
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [data.status])

  // Aim the camera a little towards whatever is hovered or pinned.
  const activeId = selectedId != null ? selectedId : hoveredId
  useEffect(() => {
    const ev = activeId != null ? events.find((e) => e.id === activeId) : null
    focusRef.current = ev
      ? new THREE.Vector3(ev.x * 0.6, Math.min(2.8, ev.h * 0.75 + 0.5), ev.z * 0.6)
      : null
  }, [activeId, events])

  const jump = useCallback((i) => {
    const nodes = Array.from(document.querySelectorAll('.chapter'))
    const node = nodes[i]
    const y = node ? node.offsetTop : i * window.innerHeight
    gsap.to(window, { duration: 1.05, ease: 'power3.inOut', scrollTo: { y, autoKill: true } })
  }, [])

  const selectedEvent = useMemo(
    () => (selectedId != null ? events.find((e) => e.id === selectedId) || null : null),
    [selectedId, events]
  )

  return (
    <div className="app">
      <div className="stage">
        <Scene
          events={events}
          isVisible={isVisible}
          hoveredId={hoveredId}
          selectedId={selectedId}
          activeProject={activeProject}
          onHover={setHoveredId}
          onSelect={setSelectedId}
          focusRef={focusRef}
        />
      </div>

      <div className="grid-lines" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <Chrome data={data} chapter={chapter} />
      <Spine chapter={chapter} onJump={jump} />

      <main className="flow">
        <Hero events={events} overview={data.overview} />
        <Field events={events} projectFilter={projectFilter} onFilter={setProjectFilter} />
        <Latency events={events} range={latencyRange} onChange={setLatencyRange} />
        <Projects
          summary={data.summary}
          events={events}
          activeProject={activeProject}
          onHoverProject={setHoverProject}
          projectFilter={projectFilter}
          onPin={setProjectFilter}
        />
        <Ledger
          events={events}
          isVisible={isVisible}
          hoveredId={hoveredId}
          selectedId={selectedId}
          onHover={setHoveredId}
          onSelect={setSelectedId}
        />
        <Interface overview={data.overview} />
      </main>

      <Inspector event={selectedEvent} onClose={() => setSelectedId(null)} />

      {data.status === 'error' && (
        <div className="error-screen">
          <p>THE API DID NOT ANSWER.</p>
          <button type="button" onClick={data.reload}>
            RETRY
          </button>
        </div>
      )}
    </div>
  )
}
