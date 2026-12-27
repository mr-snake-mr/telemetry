import { useEffect, useMemo, useRef, useState } from 'react'
import { scaleLog } from 'd3-scale'
import { fmtMs } from '../data.js'

const DOMAIN = [8, 4000]
const TICKS = [10, 100, 1000, 3000]
const PRESETS = [
  { label: '<= 100 ms', range: [8, 100] },
  { label: '100 - 1000', range: [100, 1000] },
  { label: '>= 1000', range: [1000, 4000] }
]

export default function Latency({ events, range, onChange }) {
  const wrap = useRef(null)
  const svgRef = useRef(null)
  const [width, setWidth] = useState(900)
  const [drag, setDrag] = useState(null)

  useEffect(() => {
    const node = wrap.current
    if (!node) return
    const measure = () => setWidth(node.getBoundingClientRect().width)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(node)
    return () => ro.disconnect()
  }, [])

  const x = useMemo(
    () =>
      scaleLog()
        .domain(DOMAIN)
        .range([0, Math.max(140, width)])
        .clamp(true),
    [width]
  )

  const inside = (e) => !range || (e.latency >= range[0] && e.latency <= range[1])
  const count = events.filter(inside).length

  const pxOf = (ev) => x(Math.max(DOMAIN[0], Math.min(DOMAIN[1], ev.latency)))

  const selection = useMemo(() => {
    if (drag) {
      const a = Math.min(drag.start, drag.cur)
      const b = Math.max(drag.start, drag.cur)
      return [a, b]
    }
    if (range) return [x(range[0]), x(range[1])]
    return null
  }, [drag, range, x])

  const toPx = (e) => {
    const rect = svgRef.current.getBoundingClientRect()
    return Math.max(0, Math.min(width, e.clientX - rect.left))
  }

  const onDown = (e) => {
    if (e.button !== undefined && e.button !== 0) return
    e.currentTarget.setPointerCapture?.(e.pointerId)
    const px = toPx(e)
    setDrag({ start: px, cur: px })
  }

  const onMove = (e) => {
    if (!drag) return
    setDrag({ ...drag, cur: toPx(e) })
  }

  const commit = () => {
    if (!drag) return
    const a = Math.min(drag.start, drag.cur)
    const b = Math.max(drag.start, drag.cur)
    if (b - a < 7) onChange(null)
    else onChange([Math.round(x.invert(a)), Math.round(x.invert(b))])
    setDrag(null)
  }

  return (
    <section className="chapter latency" aria-labelledby="latency-title">
      <div className="ch-label">02 / LATENCY</div>

      <div className="latency-copy">
        <h2 className="title" id="latency-title">
          Slow is still data.
        </h2>
        <p className="body">
          One tick per event, on a log axis, because the slowest call is a few thousand milliseconds and the fastest
          is forty. Drag across the axis to pick a range: the room dims outside it and the ledger below keeps only
          what is left. Double click clears it.
        </p>
      </div>

      <div className="presets" role="group" aria-label="Latency presets">
        <button type="button" aria-pressed={range === null} onClick={() => onChange(null)}>
          ALL
        </button>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            aria-pressed={Boolean(range) && range[0] === p.range[0] && range[1] === p.range[1]}
            onClick={() => onChange(p.range)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="brush" ref={wrap}>
        <div className="brush-head">
          <span className="brush-range">{range ? fmtMs(range[0]) + ' -> ' + fmtMs(range[1]) : 'ALL LATENCIES'}</span>
          <span className="brush-count">
            {count} / {events.length} EVENTS IN RANGE
          </span>
        </div>

        <svg
          ref={svgRef}
          className="brush-svg"
          width={width}
          height={104}
          role="img"
          aria-label={
            range
              ? 'Latency axis, filtered from ' + fmtMs(range[0]) + ' to ' + fmtMs(range[1])
              : 'Latency axis with every event plotted on a log scale'
          }
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={commit}
          onPointerCancel={() => setDrag(null)}
          onDoubleClick={() => onChange(null)}
        >
          {/* axis rule */}
          <line x1="0" y1="68" x2={width} y2="68" stroke="rgba(237,232,220,.28)" strokeWidth="1" />

          {/* ticks */}
          {TICKS.map((t) => (
            <g key={t}>
              <line x1={x(t)} y1="68" x2={x(t)} y2="76" stroke="rgba(237,232,220,.35)" strokeWidth="1" />
              <text x={x(t)} y="92" className="tick-label" textAnchor="middle">
                {t >= 1000 ? t / 1000 + 's' : t + 'ms'}
              </text>
            </g>
          ))}

          {/* stems: one per event */}
          {events.map((ev) => {
            const px = pxOf(ev)
            const on = inside(ev)
            const fail = ev.status === 'failure'
            return (
              <line
                key={ev.id}
                x1={px}
                y1="68"
                x2={px}
                y2={fail ? 26 : 44}
                stroke={fail ? '#FF3B00' : ev.meta.color}
                strokeWidth="1.5"
                opacity={on ? 0.95 : 0.16}
              />
            )
          })}

          {selection && (
            <>
              <rect
                x={selection[0]}
                y="20"
                width={Math.max(1, selection[1] - selection[0])}
                height="56"
                fill="rgba(255,59,0,.12)"
                stroke="#FF3B00"
                strokeWidth="1"
              />
              <rect x={selection[0] - 1} y="14" width="2" height="68" fill="#FF3B00" />
              <rect x={selection[1] - 1} y="14" width="2" height="68" fill="#FF3B00" />
            </>
          )}
        </svg>
      </div>
    </section>
  )
}
