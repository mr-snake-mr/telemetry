import { useEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import Num from './Num.jsx'
import { fmtInt, fmtMs, fmtPct } from '../data.js'
import { prefersReducedMotion } from '../store.js'

export default function Hero({ events, overview }) {
  const root = useRef(null)

  useEffect(() => {
    if (!root.current || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('.hero .line', {
        yPercent: 108,
        duration: 1.15,
        ease: 'power4.out',
        stagger: 0.09
      })
      gsap.from('.hero .reveal', {
        autoAlpha: 0,
        y: 14,
        duration: 0.9,
        delay: 0.35,
        ease: 'power2.out',
        stagger: 0.08
      })
    }, root)
    return () => ctx.revert()
  }, [])

  const stats = useMemo(() => {
    const total = events.length
    const ok = events.filter((e) => e.status === 'success').length
    const fail = total - ok
    const lats = events.map((e) => e.latency).sort((a, b) => a - b)
    const p95 = total ? lats[Math.min(total - 1, Math.max(0, Math.ceil(total * 0.95) - 1))] : 0
    const mean = total ? lats.reduce((a, b) => a + b, 0) / total : 0
    return { total, ok, fail, err: total ? (fail / total) * 100 : 0, mean, p95 }
  }, [events])

  return (
    <section className="chapter hero" ref={root} aria-labelledby="hero-title">
      <div className="hero-top reveal">
        <span>00 / OVERTURE</span>
        <span>
          {overview?.collection_period
            ? fmtInt(stats.total) + ' EVENTS / ' + overview.collection_period.start + ' -> ' + overview.collection_period.end
            : fmtInt(stats.total) + ' EVENTS'}
        </span>
      </div>

      <h1 className="display" id="hero-title">
        <span className="line">TELE</span>
        <span className="line line--indent">METRY</span>
      </h1>

      <div className="hero-foot">
        <p className="lede reveal">
          Forty rows from three projects, put in one room. Day of the month runs left to right, each project gets its
          own lane, and latency is how tall a bar stands. Anything that failed burns red, so you can spot it from here.
        </p>

        <dl className="tally reveal">
          <div>
            <dt>EVENTS</dt>
            <dd>
              <Num value={stats.total} />
            </dd>
          </div>
          <div>
            <dt>SUCCESS</dt>
            <dd>
              <Num value={stats.ok} />
            </dd>
          </div>
          <div>
            <dt>FAILURE</dt>
            <dd className="red">
              <Num value={stats.fail} />
            </dd>
          </div>
          <div>
            <dt>ERROR RATE</dt>
            <dd>
              <Num value={stats.err} decimals={1} suffix="%" />
            </dd>
          </div>
          <div>
            <dt>P95</dt>
            <dd title={fmtMs(stats.p95)}>{fmtMs(stats.p95)}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
