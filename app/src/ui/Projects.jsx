import { useMemo } from 'react'
import { PROJECTS, fmtInt, fmtPct, metaOf } from '../data.js'

export default function Projects({ summary, events, activeProject, onHoverProject, projectFilter, onPin }) {
  const rows = useMemo(() => {
    if (summary && summary.length) {
      return summary.slice().sort((a, b) => b.total_events - a.total_events)
    }
    const map = {}
    events.forEach((e) => {
      if (!map[e.project_name]) {
        map[e.project_name] = {
          project_name: e.project_name,
          total_events: 0,
          successes: 0,
          failures: 0,
          latency: 0
        }
      }
      const r = map[e.project_name]
      r.total_events += 1
      if (e.status === 'success') r.successes += 1
      else r.failures += 1
      r.latency += e.latency
    })
    return Object.values(map).map((r) => ({
      ...r,
      'error_rate_%': r.total_events ? (r.failures / r.total_events) * 100 : 0,
      avg_latency_ms: r.total_events ? r.latency / r.total_events : 0
    }))
  }, [summary, events])

  return (
    <section className="chapter projects" aria-labelledby="projects-title">
      <div className="ch-label">03 / PROJECTS</div>

      <div className="projects-head">
        <h2 className="title" id="projects-title">
          Three lanes,
          <br />
          one endpoint.
        </h2>
        <p className="body">
          Hover a lane and the other two drop back in the room. Click it to keep it that way, so the ledger further
          down only shows that project.
        </p>
      </div>

      <div className="proj-table" role="table" aria-label="Per-project rollup">
        <div className="proj-row proj-row--head" role="row">
          <span role="columnheader">NO.</span>
          <span role="columnheader">PROJECT</span>
          <span role="columnheader">EVENTS</span>
          <span role="columnheader">OK</span>
          <span role="columnheader">FAIL</span>
          <span role="columnheader">ERR</span>
          <span role="columnheader">MEAN</span>
        </div>

        {rows.map((r, i) => {
          const meta = metaOf(r.project_name)
          const pinned = projectFilter === r.project_name
          const hot = activeProject === r.project_name
          const err = r['error_rate_%'] != null ? r['error_rate_%'] : 0
          return (
            <button
              key={r.project_name}
              type="button"
              role="row"
              className={'proj-row proj-row--data' + (pinned ? ' is-pinned' : '') + (hot ? ' is-hot' : '')}
              aria-pressed={pinned}
              onMouseEnter={() => onHoverProject(r.project_name)}
              onMouseLeave={() => onHoverProject(null)}
              onFocus={() => onHoverProject(r.project_name)}
              onBlur={() => onHoverProject(null)}
              onClick={() => onPin(pinned ? null : r.project_name)}
            >
              <span role="cell" className="proj-idx">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span role="cell" className="proj-name">
                <i style={{ background: meta.color }} aria-hidden="true" />
                {PROJECTS[r.project_name] ? PROJECTS[r.project_name].label : meta.label}
              </span>
              <span role="cell" className="proj-num">
                {fmtInt(r.total_events)}
              </span>
              <span role="cell" className="proj-num">
                {fmtInt(r.successes)}
              </span>
              <span role="cell" className="proj-num proj-num--fail">
                {fmtInt(r.failures)}
              </span>
              <span role="cell" className="proj-num">
                {fmtPct(err)}
              </span>
              <span role="cell" className="proj-num">
                {Number(r.avg_latency_ms || 0).toFixed(0)} ms
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
