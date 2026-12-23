import { useEffect, useState } from 'react'
import { STATUS_COLOR } from './Machine3D.jsx'
import { RunBar } from './shared.jsx'
import { API } from './useSimulation.js'

const NAMES = {
  Type: 'Product type', 'Air temperature': 'Air temperature', 'Process temperature': 'Process temperature',
  'Rotational speed': 'Rotational speed', Torque: 'Torque', 'Tool wear': 'Tool wear',
  temp_diff: 'Temperature difference', power: 'Spindle power',
}
const UNITS = {
  'Air temperature': 'K', 'Process temperature': 'K', 'Rotational speed': 'rpm', Torque: 'Nm',
  'Tool wear': 'min', temp_diff: 'K', power: 'W',
}
const show = (p) => (p.feature === 'Type' ? ['L', 'M', 'H'][p.value] : `${p.value} ${UNITS[p.feature]}`)

// Fetch JSON; `body` makes it a POST. Keeps the last answer while the next one loads.
function useApi(path, body, attempt) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    if (body === null) return
    const abort = new AbortController()
    const options = body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }
    fetch(`${API}${path}`, { ...options, signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`API returned ${r.status}`)
        return r.json()
      })
      .then((d) => { setData(d); setError(null) })
      .catch((e) => {
        if (e.name !== 'AbortError') setError(`Cannot get the explanation from ${API}. ${e.message}`)
      })
    return () => abort.abort()
  }, [path, body, attempt])
  return [data, error]
}

export default function AdvisorPage({ sim, scenario }) {
  const [source, setSource] = useState('live')
  const [attempt, setAttempt] = useState(0)
  const { base, changes } = scenario
  const readings = source === 'live' ? sim.data?.readings : base && { ...base.readings, ...changes }
  const [local, localError] = useApi('/explain', readings ? JSON.stringify(readings) : null, attempt)
  const [global, globalError] = useApi('/explain/global', undefined, attempt)

  const result = local?.result
  const biggest = Math.max(0.001, ...(local?.contributions.map((p) => Math.abs(p.shap)) ?? []))
  const top = Math.max(0.001, ...(global?.map((p) => p.importance) ?? []))
  const error = localError || globalError

  return (
    <>
      <RunBar sim={sim} />
      <div className="toolbar">
        <span className="muted">Explain:</span>
        <button className={source === 'live' ? 'primary' : ''} onClick={() => setSource('live')}>Live reading</button>
        <button className={source === 'whatif' ? 'primary' : ''} onClick={() => setSource('whatif')} disabled={!base}>
          What-If scenario
        </button>
        {!base && <span className="muted">Open What-If once to create a scenario.</span>}
      </div>
      {error && <div className="alert critical">{error} <button onClick={() => setAttempt(attempt + 1)}>Retry</button></div>}

      <div className="card">
        <div className="label">Advice</div>
        <div className="value" style={{ color: STATUS_COLOR[result?.status] }}>{result?.status.toUpperCase() ?? '–'}</div>
        <p>{result?.advice}</p>
        <div className="charts">
          <div>
            <div className="label">Why</div>
            <ul>{result && (result.reasons.length ? result.reasons : ['No warning reasons.']).map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
          <div>
            <div className="label">Suggested actions (rule-based)</div>
            <ul>{result && (result.actions?.length ? result.actions : ['Continue monitoring.']).map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </div>
      </div>

      <div className="charts">
        <div className="card">
          <div className="label">This reading: what moves the model’s risk (local SHAP)</div>
          <p className="muted">
            Failure risk {result ? (result.failure_risk * 100).toFixed(1) : '–'} %. Orange raises it, blue lowers it.
          </p>
          {local?.contributions.map((p) => (
            <div key={p.feature} className="shap-row">
              <span>{NAMES[p.feature]} <span className="muted">{show(p)}</span></span>
              <div className="diverge">
                <div style={{
                  width: `${(Math.abs(p.shap) / biggest) * 50}%`,
                  left: p.shap >= 0 ? '50%' : `${50 - (Math.abs(p.shap) / biggest) * 50}%`,
                  background: p.shap >= 0 ? '#ff7a1a' : '#4ea8de',
                }} />
              </div>
              <b>{p.shap > 0 ? '+' : ''}{p.shap.toFixed(2)}</b>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="label">Model overall: most influential features (global SHAP)</div>
          <p className="muted">Average effect over the 2,000 test rows, in either direction.</p>
          {global?.map((p) => (
            <div key={p.feature} className="shap-row">
              <span>{NAMES[p.feature]}</span>
              <div className="bar"><div style={{ width: `${(p.importance / top) * 100}%`, background: '#66adae' }} /></div>
              <b>{p.importance.toFixed(2)}</b>
            </div>
          ))}
        </div>
      </div>
      <p className="muted">
        SHAP values are in log-odds, not percentage points. They explain how the model reached its answer, not what
        physically causes a failure. Speed, torque and power are related, so their shares overlap. The model was
        trained on synthetic data.
      </p>
    </>
  )
}
