import { LANES, PROJECTS, fmtInt } from '../data.js'

export default function Field({ events, projectFilter, onFilter }) {
  const counts = {}
  events.forEach((e) => {
    counts[e.project_name] = (counts[e.project_name] || 0) + 1
  })

  return (
    <section className="chapter field" aria-labelledby="field-title">
      <div className="ch-label">01 / THE FIELD</div>

      <div className="field-top">
        <h2 className="title" id="field-title">
          Every event
          <br />
          keeps its place.
        </h2>
        <p className="axes">
          X - DAY OF MONTH
          <br />
          Z - PROJECT LANE
          <br />
          Y - LATENCY, MS
        </p>
      </div>

      <div className="field-foot">
        <p className="body">
          Move the pointer and the room leans a little. Hover a bar to lift it, click it to open the row behind it.
          The lens below keeps one project lit and lets the other two drop back.
        </p>

        <div className="lens" role="group" aria-label="Lens: focus one project">
          <span className="lens-label">LENS</span>
          <button
            type="button"
            aria-pressed={projectFilter === null}
            onClick={() => onFilter(null)}
          >
            ALL <em>{events.length}</em>
          </button>
          {LANES.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={projectFilter === name}
              onClick={() => onFilter(projectFilter === name ? null : name)}
            >
              <i style={{ background: PROJECTS[name].color }} aria-hidden="true" />
              {PROJECTS[name].label} <em>{fmtInt(counts[name] || 0)}</em>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
