import Chart from './Chart.jsx'
import { RunBar, Stat, Status } from './shared.jsx'

const WATCHED = [
  ['status', 'Overall status'],
  ['operating_status', 'Operating risk'],
  ['tool_condition', 'Tool condition'],
]

// Every change of a status level in the run so far, newest first.
// At 5x or 10x, minutes are skipped, so this is when the change was first seen.
function changesIn(history) {
  const events = []
  history.forEach((d, i) => {
    if (i === 0) return
    for (const [key, name] of WATCHED) {
      const from = history[i - 1].result[key]
      const to = d.result[key]
      if (from !== to) events.push({ id: `${d.step}-${key}`, step: d.step, name, from, to })
    }
  })
  return events.reverse()
}

export default function OverviewPage({ sim }) {
  const { data, history } = sim
  const result = data?.result
  const wear = data?.readings['Tool wear']
  const used = wear === undefined ? 0 : Math.min(100, (wear / 240) * 100)
  const events = changesIn(history)
  const series = (get) => history.map((d) => ({ x: d.step, y: get(d) }))

  return (
    <>
      <RunBar sim={sim} />
      {result && (
        <div className={`alert ${result.status}`}>
          <b>{result.status.toUpperCase()}</b> {result.advice} {result.reasons.join('; ')}
        </div>
      )}
      <div className="stats">
        <Status label="Overall status" level={result?.status} />
        <Status label="Operating risk now" level={result?.operating_status} />
        <Status label="Tool condition (wear)" level={result?.tool_condition} />
        <Stat label="Failure risk (XGBoost)" value={result ? (result.failure_risk * 100).toFixed(1) : '–'} unit="%" />
        <Stat label="RUL at current speed" value={result?.rul_minutes ?? '–'} unit="min" />
        <Stat label="Tool wear" value={wear ?? '–'} unit="min" />
        <Stat label="Spindle power" value={result?.power_w ?? '–'} unit="W" />
        <div className="card">
          <div className="label">Tool life used (of 240 min at 1500 rpm)</div>
          <div className="value">{used.toFixed(0)} <small>%</small></div>
          <div className="gauge"><div style={{ width: `${used}%` }} /></div>
        </div>
      </div>

      <div className="charts three">
        <Chart title="Failure risk" unit="%" max={100} color="#ff7a1a" points={series((d) => d.result.failure_risk * 100)} />
        <Chart title="RUL at current speed" unit="min" max={300} color="#ffcc4d" points={series((d) => d.result.rul_minutes)} />
        <Chart title="Spindle power" unit="W" max={12000} color="#66adae" points={series((d) => d.result.power_w)} />
      </div>

      <div className="card block">
        <div className="label">Status changes in this run (at 5x or 10x, the minute is when the change was first seen)</div>
        {events.length === 0 ? <p className="muted">None yet.</p> : (
          <ul className="events">
            {events.map((e) => (
              <li key={e.id}>
                <span className="muted">Minute {e.step}</span> {e.name}: {e.from} → <b>{e.to}</b>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
