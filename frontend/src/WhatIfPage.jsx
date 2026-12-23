import { useState } from 'react'
import Machine3D, { STATUS_COLOR } from './Machine3D.jsx'
import { CONTROLS } from './useWhatIf.js'

const upper = (s) => s?.toUpperCase() ?? '–'

// Two bars on one scale, so the two scenarios can be compared by eye.
function Compare({ title, unit, before, after, max, digits = 0 }) {
  const diff = after - before
  const rows = [['Original', before, '#8fc4c2'], ['Modified', after, '#ff7a1a']]
  return (
    <div className="card">
      <div className="label">{title}</div>
      {rows.map(([name, value, color]) => (
        <div key={name} className="bar-row">
          <span className="muted">{name}</span>
          <div className="bar"><div style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color }} /></div>
          <b>{value.toFixed(digits)} {unit}</b>
        </div>
      ))}
      <div className="muted">Change: {diff > 0 ? '+' : ''}{diff.toFixed(digits)} {unit}</div>
    </div>
  )
}

function Condition({ title, result }) {
  return (
    <div className="card">
      <div className="label">{title}</div>
      <div className="value" style={{ color: STATUS_COLOR[result.status] }}>{upper(result.status)}</div>
      <div className="level">
        <span className="muted">Operating risk</span>
        <b style={{ color: STATUS_COLOR[result.operating_status] }}>{upper(result.operating_status)}</b>
      </div>
      <div className="level">
        <span className="muted">Tool condition (wear)</span>
        <b style={{ color: STATUS_COLOR[result.tool_condition] }}>{upper(result.tool_condition)}</b>
      </div>
      <p className="advice">{result.advice}</p>
      <div className="muted">{result.reasons.join('; ') || 'No warning reasons.'}</div>
    </div>
  )
}

export default function WhatIfPage({ scenario, live }) {
  const { base, changes, answer, error, pending, setValue, clear, useLatest, retry } = scenario
  const [shown, setShown] = useState('modified')
  const [moving, setMoving] = useState(true)
  const [view, setView] = useState('machine')
  const [part, setPart] = useState('tool')

  if (!base) return <div className="card">Waiting for a live reading. Check that the backend is running, then open Live Twin and press Resume.</div>

  const readings = { ...base.readings, ...(shown === 'modified' ? changes : {}) }
  const result = shown === 'modified' ? answer?.simulated : answer?.baseline
  const gap = readings['Process temperature'] - readings['Air temperature']
  const details = {
    tool: ['Cutting tool', `Wear ${readings['Tool wear']} min. RUL at this speed: ${result?.rul_minutes ?? '–'} min.`],
    spindle: ['Spindle', `${readings['Rotational speed']} rpm at ${readings.Torque} Nm, ${result?.power_w ?? '–'} W.`],
    table: ['Table and workpiece', 'The cutting path is illustrative.'],
    beacon: ['Status lamp', result ? `${result.status}: ${result.advice}` : 'Waiting for the result.'],
  }[part]

  return (
    <>
      <div className="toolbar">
        <button onClick={clear}>Reset changes</button>
        <button onClick={useLatest} disabled={!live}>Copy latest live reading</button>
        <span className="muted">
          Based on a copy of live minute {base.step}. Changes here never affect the live machine.
        </span>
      </div>

      {error && <div className="alert critical">{error} <button onClick={retry}>Retry</button></div>}

      <div className="live">
        <div className="card viewer">
          <Machine3D readings={readings} status={result?.status} running={moving} onSelect={setPart} view={view} />
          <div className="overlay">
            <b>{details[0]}</b>
            <span>{details[1]}</span>
          </div>
          <div className="view switch">
            <button className={shown === 'original' ? 'primary' : ''} onClick={() => setShown('original')}>Original</button>
            <button className={shown === 'modified' ? 'primary' : ''} onClick={() => setShown('modified')}>Modified</button>
            <button onClick={() => setMoving(!moving)}>{moving ? 'Stop motion' : 'Run motion'}</button>
            <button onClick={() => setView(view === 'cut' ? 'machine' : 'cut')}>{view === 'cut' ? 'Full machine' : 'Close-up'}</button>
          </div>
          <div className="hint">Showing the {shown} scenario · cutting path is illustrative</div>
        </div>

        <div className="side">
          {CONTROLS.map(({ key, unit, min, max, step }) => {
            const value = changes[key] ?? base.readings[key]
            return (
              <label key={key} className="card">
                <div className="label">{key}</div>
                <b>{value} {unit}</b> <span className="muted">was {base.readings[key]}</span>
                <input type="range" min={min} max={max} step={step} value={value}
                  onChange={(e) => setValue(key, Number(e.target.value))} />
              </label>
            )
          })}
          {(gap < 7.6 || gap > 12.1) && (
            <div className="alert warning">
              Temperature difference {gap.toFixed(1)} K is outside the training data (7.6–12.1 K), so the risk is less reliable.
            </div>
          )}
        </div>
      </div>

      {answer && (
        <div className={pending ? 'results stale' : 'results'}>
          <div className="charts three">
            <Compare title="Failure risk (XGBoost)" unit="%" max={100} digits={1}
              before={answer.baseline.failure_risk * 100} after={answer.simulated.failure_risk * 100} />
            <Compare title="RUL at that speed (physics estimate)" unit="min"
              max={Math.max(answer.baseline.rul_minutes, answer.simulated.rul_minutes, 1)}
              before={answer.baseline.rul_minutes} after={answer.simulated.rul_minutes} />
            <Compare title="Spindle power (normal 3,500–9,000 W)" unit="W"
              max={Math.max(12000, answer.baseline.power_w, answer.simulated.power_w)}
              before={answer.baseline.power_w} after={answer.simulated.power_w} />
          </div>
          <div className="charts">
            <Condition title="Original condition" result={answer.baseline} />
            <Condition title="Modified condition" result={answer.simulated} />
          </div>
          <p className="muted">
            RUL depends only on speed and tool wear. Torque and temperature affect the model’s risk. Tool wear is not
            changed here. The model was trained on synthetic data, so these are estimates, not measured outcomes.
          </p>
        </div>
      )}
    </>
  )
}
