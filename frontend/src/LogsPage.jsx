import { useState } from 'react'
import { STATUS_COLOR } from './Machine3D.jsx'
import { RunBar } from './shared.jsx'

// [column title, value for one history entry]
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

function downloadCsv(rows) {
  const lines = [
    [...COLUMNS.map(([title]) => title), 'Data source'],
    ...rows.map((d) => [...COLUMNS.map(([, get]) => get(d)), 'simulated']),
  ].map((line) => line.map(quote).join(','))
  const url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/csv' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: 'cnc-twin-log.csv' })
  link.click()
  URL.revokeObjectURL(url)
}

export default function LogsPage({ sim }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const words = search.trim().toLowerCase()
  const rows = sim.history
    .filter((d) => status === 'all' || d.result.status === status)
    .filter((d) => !words || COLUMNS.some(([title, get]) => `${title === 'Minute' ? 'minute ' : ''}${get(d)}`.toLowerCase().includes(words)))

  return (
    <>
      <RunBar sim={sim} />
      <div className="toolbar">
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search values or reasons" aria-label="Search the log" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by overall status">
          <option value="all">All statuses</option>
          <option value="normal">Normal</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical</option>
        </select>
        <button className="primary" onClick={() => downloadCsv(rows)} disabled={rows.length === 0}>Download CSV</button>
        <span className="muted">{rows.length} of {sim.history.length} readings</span>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>{COLUMNS.map(([title]) => <th key={title}>{title}</th>)}</tr>
          </thead>
          <tbody>
            {[...rows].reverse().map((d) => (
              <tr key={d.step}>
                {COLUMNS.map(([title, get]) => (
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
        This log covers the current run only and is cleared by Reset or a page refresh. At 5x or 10x, only the
        minutes shown are logged. All readings are simulated.
      </p>
    </>
  )
}
