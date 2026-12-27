import { useMemo } from 'react'
import { summarize, metaOf, fmtMs } from '../data.js'

const stamp = (ts) => {
  const s = String(ts || '')
  return s.slice(8, 10) + '.' + s.slice(5, 7) + ' ' + s.slice(11, 16)
}

export default function Ledger({ events, isVisible, hoveredId, selectedId, onHover, onSelect }) {
  const rows = useMemo(() => events.filter(isVisible), [events, isVisible])

  return (
    <section className="chapter ledger" aria-labelledby="ledger-title">
      <div className="ch-label">04 / LEDGER</div>

      <div className="ledger-head">
        <h2 className="title" id="ledger-title">
          The rows behind the room.
        </h2>
        <p className="lede-sm">
          Showing {rows.length} of {events.length}. Hover a row and its bar lights up in the room. Click a row to
          open the whole record.
        </p>
      </div>

      <div className="ledger-wrap pe">
        <div className="ledger-scroll" tabIndex="0" role="region" aria-label="Event rows">
          <table className="ledger-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">STAMP</th>
                <th scope="col">PROJECT</th>
                <th scope="col">EVENT</th>
                <th scope="col">OUTCOME</th>
                <th scope="col" className="ta-r">
                  MS
                </th>
                <th scope="col">DETAIL</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => {
                const meta = metaOf(e.project_name)
                const fail = e.status === 'failure'
                return (
                  <tr
                    key={e.id}
                    className={
                      'ledger-row' +
                      (e.id === hoveredId ? ' is-hover' : '') +
                      (e.id === selectedId ? ' is-selected' : '')
                    }
                    onMouseEnter={() => onHover(e.id)}
                    onMouseLeave={() => onHover(null)}
                    onClick={() => onSelect(e.id)}
                  >
                    <td className="num">{(String(e.id).length > 4 ? String(e.id).slice(-4) : String(e.id).padStart(2, '0'))}</td>
                    <td>{stamp(e.timestamp)}</td>
                    <td>
                      <i className="lane" style={{ background: meta.color }} aria-hidden="true" />
                      {meta.code}
                    </td>
                    <td>{e.event_type}</td>
                    <td className={fail ? 'red' : 'dim'}>{fail ? 'FAILURE' : 'SUCCESS'}</td>
                    <td className="num">{fmtMs(e.latency)}</td>
                    <td className="detail">{summarize(e)}</td>
                  </tr>
                )
              })}
              {!rows.length && (
                <tr>
                  <td colSpan={7} className="empty">
                    Nothing matches the current lens.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
