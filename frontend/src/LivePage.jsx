import { useState } from 'react'
import { LAST_STEP } from './useSimulation.js'
import Chart from './Chart.jsx'
import Machine3D, { STATUS_COLOR } from './Machine3D.jsx'

function Stat({ label, value, unit }) {
  return (
    <div className="card stat">
      <div className="label">{label}</div>
      <div className="value">
        {value} <small>{unit}</small>
      </div>
    </div>
  )
}

function Level({ label, level }) {
  return (
    <div className="level">
      <span className="muted">{label}</span>
      <b style={{ color: STATUS_COLOR[level] }}>{level?.toUpperCase() ?? '–'}</b>
    </div>
  )
}

export default function LivePage({ sim }) {
  const [part, setPart] = useState('tool')
  const [view, setView] = useState('machine')
  const { data, history, error, running, start, pause, speed, setSpeed, reset } = sim
  const r = data?.readings
  const result = data?.result
  const power = result?.power_w
  const gap = r ? (r['Process temperature'] - r['Air temperature']).toFixed(1) : '–'

  const details = {
    tool: ['Cutting tool', `Wear ${r?.['Tool wear'] ?? '–'} min. Estimated RUL at this speed: ${result?.rul_minutes ?? '–'} min.`],
    spindle: ['Spindle', `${r?.['Rotational speed'] ?? '–'} rpm at ${r?.Torque ?? '–'} Nm, ${power ?? '–'} W. Temperature difference ${gap} K.`],
    table: ['Table and workpiece', 'The cutting path is illustrative. The dataset has no feed data.'],
    beacon: ['Status beacon', result ? `${result.status}: ${result.advice}` : 'Waiting for data.'],
  }[part]

  return (
    <>
      <div className="toolbar">
        <button className="primary" onClick={start} disabled={running || (!error && (!data || data.step >= LAST_STEP))}>
          {error ? 'Resume' : 'Start'}
        </button>
        <button onClick={pause} disabled={!running}>Pause</button>
        <button onClick={reset}>Reset (new tool)</button>
        <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Simulation speed">
          <option value={1}>1x</option>
          <option value={5}>5x</option>
          <option value={10}>10x</option>
        </select>
        <span className="muted">Minute {data?.step ?? 0} of 250</span>
      </div>

      {error && <div className="alert critical">{error}</div>}
      {result && result.status !== 'normal' && (
        <div className={`alert ${result.status}`}>
          <b>{result.status.toUpperCase()}</b> {result.advice} ({result.reasons.join('; ')})
        </div>
      )}

      <div className="live">
        <div className="card viewer">
          <Machine3D readings={r} status={result?.status} running={running} onSelect={setPart} view={view} />
          <button className="view" onClick={() => setView(view === 'cut' ? 'machine' : 'cut')}>
            {view === 'cut' ? 'Full machine' : 'Close-up of cut'}
          </button>
          <div className="overlay">
            <b>{details[0]}</b>
            <span>{details[1]}</span>
          </div>
          <div className="hint">Cutting path is illustrative · drag to rotate · scroll to zoom · click a part</div>
        </div>
        <div className="side">
          <div className="card">
            <div className="label">Overall status</div>
            <div className="value" style={{ color: STATUS_COLOR[result?.status] }}>
              {result?.status.toUpperCase() ?? '–'}
            </div>
            <Level label="Operating risk now" level={result?.operating_status} />
            <Level label="Tool condition (wear)" level={result?.tool_condition} />
          </div>
          <Stat label="Failure risk (XGBoost)" value={result ? (result.failure_risk * 100).toFixed(1) : '–'} unit="%" />
          <Stat label="RUL at current speed (physics estimate)" value={result?.rul_minutes ?? '–'} unit="min" />
          <div className="card">
            <div className="label">Spindle load: {power ?? '–'} W</div>
            <div className="gauge">
              <div style={{ width: `${Math.min(100, ((power ?? 0) / 12000) * 100)}%` }} />
            </div>
            <div className="muted">Normal range 3,500–9,000 W</div>
          </div>
        </div>
      </div>

      <div className="stats">
        <Stat label="Rotational speed" value={r?.['Rotational speed'] ?? '–'} unit="rpm" />
        <Stat label="Torque" value={r?.Torque ?? '–'} unit="Nm" />
        <Stat label="Process temp" value={r?.['Process temperature'] ?? '–'} unit="K" />
        <Stat label="Tool wear" value={r?.['Tool wear'] ?? '–'} unit="min" />
      </div>

      <div className="charts">
        <Chart title="Failure risk" unit="%" max={100} color="#ff7a1a"
          points={history.map((d) => ({ x: d.step, y: d.result.failure_risk * 100 }))} />
        <Chart title="Estimated RUL" unit="min" max={300} color="#ffcc4d"
          points={history.map((d) => ({ x: d.step, y: d.result.rul_minutes }))} />
      </div>
    </>
  )
}
