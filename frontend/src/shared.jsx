// Small pieces used by several pages.
import { STATUS_COLOR } from './Machine3D.jsx'
import { LAST_STEP } from './useSimulation.js'

export function Stat({ label, value, unit }) {
  return (
    <div className="card stat">
      <div className="label">{label}</div>
      <div className="value">
        {value} <small>{unit}</small>
      </div>
    </div>
  )
}

export function Status({ label, level }) {
  return (
    <div className="card">
      <div className="label">{label}</div>
      <div className="value" style={{ color: STATUS_COLOR[level] }}>{level?.toUpperCase() ?? '–'}</div>
    </div>
  )
}

// Start or pause the same live run without going back to Live Twin.
export function RunBar({ sim }) {
  const { data, error, running, start, pause } = sim
  return (
    <>
      <div className="toolbar">
        <button className="primary" onClick={start} disabled={running || (!error && (!data || data.step >= LAST_STEP))}>
          {error ? 'Resume' : 'Start'}
        </button>
        <button onClick={pause} disabled={!running}>Pause</button>
        <span className="muted">Minute {data?.step ?? 0} of {LAST_STEP}</span>
      </div>
      {error && <div className="alert critical">{error}</div>}
    </>
  )
}
