import { useEffect, useState } from 'react'

export const PROJECTS = {
  url_shortener: { label: 'URL SHORTENER', code: 'SHR', color: '#EDE8DC', lane: -2.7 },
  freshness_indicator: { label: 'FRESHNESS INDICATOR', code: 'FRS', color: '#F2A33C', lane: 0 },
  rag_qa: { label: 'RAG QA', code: 'RAG', color: '#5C7CFA', lane: 2.7 }
}

export const LANES = Object.keys(PROJECTS)

export const metaOf = (name) =>
  PROJECTS[name] || { label: String(name).toUpperCase(), code: '--', color: '#8B8B8B', lane: 6 }

export const fmtInt = (n) => Number(n || 0).toLocaleString('en-US')

export const fmtMs = (n) => {
  const v = Number(n || 0)
  return (v >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1)) + ' ms'
}

export const fmtPct = (n) => (Math.round(Number(n || 0) * 10) / 10).toFixed(1) + '%'

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

export const fmtStamp = (ts) => {
  const s = String(ts || '')
  const d = s.slice(0, 10).split('-')
  if (d.length !== 3) return s
  return d[2] + ' ' + MONTHS[Number(d[1]) - 1] + ' ' + d[0] + ' ' + s.slice(11, 19)
}

export const hourOf = (ts) => {
  const h = parseInt(String(ts || '').slice(11, 13), 10)
  return Number.isNaN(h) ? 0 : h
}

export const dayOf = (ts) => {
  const d = parseInt(String(ts || '').slice(8, 10), 10)
  return Number.isNaN(d) ? 1 : d
}

// One line that says what each event is, without the raw object.
export function summarize(e) {
  const m = e.metadata || {}
  const bits = []
  if (m.error) bits.push('error: ' + m.error)
  if (m.short_code) bits.push(m.short_code + ' -> ' + String(m.original_url || '').replace(/^https?:\/\//, ''))
  if (m.predicted_label != null) {
    bits.push(String(m.predicted_label) + (m.confidence_score != null ? ' / conf ' + Number(m.confidence_score).toFixed(2) : ''))
  }
  if (m.question) {
    const q = String(m.question)
    bits.push('"' + q.slice(0, 58) + (q.length > 58 ? '...' : '') + '"')
  }
  if (m.num_chunks_retrieved != null) bits.push(m.num_chunks_retrieved + ' chunks')
  if (m.filename) bits.push(m.filename)
  if (m.country) bits.push([m.country, m.browser, m.device].filter(Boolean).join(' / '))
  if (m.model_version) bits.push(m.model_version)
  if (!bits.length) {
    return Object.keys(m)
      .slice(0, 2)
      .map((k) => k + ': ' + String(m[k]).slice(0, 32))
      .join(' / ')
  }
  return bits.join(' / ')
}

// Place each event in the scene: X = day of the month, Z = project lane, Y = latency.
const EXTRA_COLORS = ['#F2A33C', '#5C7CFA', '#9B8CFF', '#3DDC84', '#FF6B6B']
const EXTRA_LANES = [5.4, 8.1, 10.8, 13.5, 16.2]

let extraCount = 0

export function registerProject(name) {
  if (PROJECTS[name]) return PROJECTS[name]
  const slot = extraCount % EXTRA_COLORS.length
  extraCount += 1
  PROJECTS[name] = {
    label: String(name).replace(/_/g, ' ').toUpperCase(),
    code: String(name).slice(0, 3).toUpperCase(),
    color: EXTRA_COLORS[slot],
    lane: EXTRA_LANES[slot]
  }
  return PROJECTS[name]
}

export function spatialize(events) {
  const slots = {}
  return events.map((e) => {
    const meta = registerProject(e.project_name)
    const day = dayOf(e.timestamp)
    const key = e.project_name + ':' + day
    const slot = (slots[key] = (slots[key] || 0) + 1) - 1
    const spread = slot === 0 ? 0 : (slot % 2 ? -1 : 1) * 0.46
    const latency = Math.max(0, Number(e.latency_ms) || 0)
    const height = 0.32 + Math.sqrt(latency / 3300) * 3.5

    return {
      ...e,
      meta,
      latency,
      h: height,
      x: (day - 16) * 0.78 + spread,
      z: meta.lane
    }
  })
}

async function getJSON(path) {
  const res = await fetch(path, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(path + ' returned ' + res.status)
  return res.json()
}

export function useTelemetry() {
  const [state, setState] = useState({
    status: 'loading',
    events: [],
    summary: [],
    projects: [],
    health: null,
    overview: null
  })
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let alive = true
    const grab = (p) => getJSON(p).catch(() => null)

    setState((s) => ({ ...s, status: 'loading' }))

    Promise.all([
      grab('/api'),
      grab('/health'),
      grab('/projects'),
      grab('/summary'),
      grab('/events?limit=1000')
    ]).then(([overview, health, projects, summary, events]) => {
      if (!alive) return
      if (!events || !Array.isArray(events.events)) {
        setState((s) => ({ ...s, status: 'error' }))
        return
      }
      setState({
        status: 'ready',
        overview,
        health,
        projects: (projects && projects.connected_projects) || [],
        summary: (summary && summary.projects) || [],
        events: events.events
      })
    })

    return () => {
      alive = false
    }
  }, [nonce])

  return { ...state, reload: () => setNonce((n) => n + 1) }
}
