import { useEffect, useState } from 'react'
import { STATUS_COLOR } from './Machine3D.jsx'
import { RunBar } from './shared.jsx'
import { loadSavedLogs } from './useCloudLogs.js'

// [column title, value for one history entry]
const SAVED_AT = ['Saved at', (d) => new Date(d.created_at).toLocaleString()]
const COLUMNS = [
  ['Minute', (d) => d.step],
  ['Speed (rpm)', (d) => d.readings['Rotational speed']],
  ['Torque (Nm)', (d) => d.readings.Torque],
  ['Air temp (K)', (d) => d.readings['Air temperature']],
  ['Process temp (K)', (d) => d.readings['Process temperature']],
  ['Tool wear (min)', (d) => d.readings['Tool wear']],
  ['Failure risk (%)', (d) => (d.result.failure_risk * 100).toFixed(1)],
  ['RUL (min)', (d) => d.result.rul_minutes],
  ['Power (W)', (d) => d.result.power_w],
  ['Operating risk', (d) => d.result.operating_status],
  ['Tool condition', (d) => d.result.tool_condition],
  ['Overall status', (d) => d.result.status],
  ['Reasons', (d) => d.result.reasons.join('; ')],
]
const LEVEL_COLUMNS = ['Operating risk', 'Tool condition', 'Overall status']

const quote = (value) => `"${String(value).replaceAll('"', '""')}"`

function downloadCsv(rows, columns) {
  const lines = [
    [...columns.map(([title]) => title), 'Data source'],
    ...rows.map((d) => [...columns.map(([, get]) => get(d)), 'simulated']),
  ].map((line) => line.map(quote).join(','))
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: 'cnc-twin-log.csv' })
  link.click()
  URL.revokeObjectURL(url)
}

export default function LogsPage({ sim, user }) {
  const [source, setSource] = useState('run')
  const [saved, setSaved] = useState([])
  const [message, setMessage] = useState(null)
  const [refresh, setRefresh] = useState(0)
  const showSaved = Boolean(user) && source === 'saved'

  useEffect(() => {
    if (!showSaved) return
    let current = true
    setSaved([])
    setMessage('Loading saved logs…')
    loadSavedLogs()
      .then((rows) => { if (current) { setSaved(rows); setMessage(null) } })
      .catch((e) => { if (current) setMessage(`Could not load saved logs. ${e.message}`) })
    return () => { current = false }
  }, [showSaved, user?.id, refresh])

  const all = showSaved ? saved : sim.history
  const columns = showSaved ? [SAVED_AT, ...COLUMNS] : COLUMNS
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const words = search.trim().toLowerCase()
  const rows = all
    .filter((d) => status === 'all' || d.result.status === status)
    .filter((d) => !words || columns.some(([title, get]) => `${title === 'Minute' ? 'minute ' : ''}${get(d)}`.toLowerCase().includes(words)))

  return (
    <>
      <RunBar sim={sim} />
      <div className="toolbar">
        <button className={showSaved ? '' : 'primary'} onClick={() => setSource('run')}>This run</button>
        <button className={showSaved ? 'primary' : ''} onClick={() => setSource('saved')} disabled={!user}>
          Saved logs
        </button>
        {showSaved && <button onClick={() => setRefresh(refresh + 1)}>Refresh</button>}
        {!user && <span className="muted">Sign in to keep logs after a refresh.</span>}
        {showSaved && message && <span className="muted">{message}</span>}
      </div>
      <div className="toolbar">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search values or reasons" aria-label="Search the log" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by overall status">
          <option value="all">All statuses</option>
          <option value="normal">Normal</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
        </select>
        <button className="primary" onClick={() => downloadCsv(rows, columns)} disabled={rows.length === 0}>Download CSV</button>
        <span className="muted">{rows.length} of {all.length} readings</span>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>{columns.map(([title]) => <th key={title}>{title}</th>)}</tr>
          </thead>
          <tbody>
            {[...rows].reverse().map((d) => (
              <tr key={d.id ?? d.step}>
                {columns.map(([title, get]) => (
                  <td key={title} style={LEVEL_COLUMNS.includes(title) ? { color: STATUS_COLOR[get(d)] } : undefined}>
                    {get(d)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="muted">No readings match.</p>}
      </div>
      <p className="muted">
        {showSaved
          ? 'The newest 1,000 readings saved to your account.'
          : 'The current run only, cleared by Reset or a page refresh.'}{' '}
        At 5x or 10x, only the minutes shown are logged. All readings are simulated.
      </p>
    </>
  )
}
