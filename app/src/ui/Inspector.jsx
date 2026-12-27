import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { fmtMs, fmtStamp, metaOf, summarize } from '../data.js'
import { prefersReducedMotion } from '../store.js'

export default function Inspector({ event, onClose }) {
  const panel = useRef(null)
  const [copied, setCopied] = useState(false)
  const id = event ? event.id : null

  useEffect(() => {
    if (!event || !panel.current) return
    setCopied(false)
    if (prefersReducedMotion()) return
    gsap.fromTo(panel.current, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.4, ease: 'power3.out' })
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!event) return null

  const meta = metaOf(event.project_name)
  const json = JSON.stringify(event.raw || stripSpatial(event), null, 2)

  const copy = () => {
    const write = () => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(json).then(() => setCopied(true), () => setCopied(false))
      }
    }
    write()
  }

  return (
    <aside className="inspector pe" ref={panel} aria-label="Selected event">
      <header className="insp-head">
        <span>EVENT {(String(event.id).length > 4 ? String(event.id).slice(-4) : String(event.id).padStart(2, '0'))}</span>
        <button type="button" onClick={onClose} aria-label="Close inspector">
          CLOSE 
        </button>
      </header>

      <div className="insp-title">
        <i style={{ background: meta.color }} aria-hidden="true" />
        <span>{meta.label}</span>
        <span className="dim">{event.event_type}</span>
      </div>

      <div className="insp-figure">
        <strong>{fmtMs(event.latency)}</strong>
        <span className={event.status === 'failure' ? 'red' : 'dim'}>{event.status.toUpperCase()}</span>
      </div>

      <p className="insp-line">{summarize(event)}</p>

      <dl className="insp-kv">
        <dt>STAMP</dt>
        <dd>{fmtStamp(event.timestamp)}</dd>
        <dt>USER</dt>
        <dd>{event.user_id || ' / '}</dd>
        {Object.keys(event.metadata || {}).map((k) => (
          <FragmentRow key={k} label={k} value={String(event.metadata[k])} />
        ))}
      </dl>

      <div className="insp-json">
        <div className="insp-json-head">
          <span>RECORD</span>
          <button type="button" onClick={copy}>
            {copied ? 'COPIED' : 'COPY JSON'}
          </button>
        </div>
        <pre>{json}</pre>
      </div>
    </aside>
  )
}

function FragmentRow({ label, value }) {
  return (
    <>
      <dt>{label.toUpperCase()}</dt>
      <dd>{value}</dd>
    </>
  )
}

function stripSpatial(event) {
  const { meta, x, z, h, latency, ...rest } = event
  return rest
}
