const CURL = `curl -X POST /log \\
  -H "Content-Type: application/json" \\
  -d '{"project_name":"url_shortener","event_type":"click",\\
"status":"success","latency_ms":42.1,\\
"metadata":{"short_code":"gh7Xp2","country":"IN"}}'`

export default function Interface({ overview }) {
  const eps = (overview && overview.endpoints) || {}
  const rows = Object.keys(eps).map((key) => {
    const bits = key.trim().split(/\s+/)
    const method = (bits.shift() || '').toUpperCase()
    return { method, path: bits.join(' '), desc: eps[key] }
  })

  return (
    <section className="chapter interface" aria-labelledby="interface-title">
      <div className="ch-label">05 / INTERFACE</div>

      <div className="interface-head">
        <h2 className="title" id="interface-title">
          One endpoint
          <br />
          takes the event.
        </h2>
        <p className="body">
          Everything you just looked at came out of the routes listed here. POST one event and it lands in the same
          log as the forty you just walked through.
        </p>
      </div>

      <div className="interface-grid">
        <ul className="endpoints pe">
          {rows.map((r) => (
            <li key={r.method + r.path}>
              <span className={'method' + (r.method === 'POST' ? ' post' : '')}>{r.method}</span>
              <span className="path">{r.path}</span>
              <span className="desc">{r.desc}</span>
            </li>
          ))}
        </ul>

        <div className="ingest">
          <div className="ingest-head">
            <span>INGEST</span>
            <span>APPLICATION/JSON</span>
          </div>
          <pre className="curl">{CURL}</pre>
          <div className="ingest-foot">
            <a href="/docs">OPENAPI DOCS</a>
            <a href="/api">OVERVIEW JSON</a>
            <a href="https://github.com/mr-snake-mr/telemetry">SOURCE CODE</a>
          </div>
        </div>
      </div>

      <p className="colophon">
        Telemetry v2: one HTML document served by FastAPI. The room is React Three Fiber and three.js with the shaders
        written by hand, the movement is GSAP, the latency axis is D3. The numbers come from the forty event seed set
        in <code>data/events.py</code>, so treat this as a fixture and not live traffic. No analytics, no external
        requests.
      </p>
    </section>
  )
}
