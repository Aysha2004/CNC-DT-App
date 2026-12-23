import { useEffect, useState } from 'react'
import { API } from './useSimulation.js'

// Ranges seen in the AI4I 2020 training data.
export const CONTROLS = [
  { key: 'Rotational speed', unit: 'rpm', min: 1168, max: 2886, step: 1 },
  { key: 'Torque', unit: 'Nm', min: 3.8, max: 76.6, step: 0.1 },
  { key: 'Air temperature', unit: 'K', min: 295.3, max: 304.5, step: 0.1 },
  { key: 'Process temperature', unit: 'K', min: 305.7, max: 313.8, step: 0.1 },
]

// A scenario is a frozen copy of one live reading plus the user's changes.
// Nothing here writes to the live simulation.
export function useWhatIf(live, active) {
  const [base, setBase] = useState(null) // { step, readings }
  const [changes, setChanges] = useState({})
  const [answer, setAnswer] = useState(null) // { base, changes, baseline, simulated }
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  const copy = (d) => ({ step: d.step, readings: { ...d.readings } })

  // Copy the latest reading when the page is opened, unless a scenario is being edited.
  // The copy then stays frozen, even if the live run continues.
  const ready = Boolean(live)
  useEffect(() => {
    if (active && live && (!base || Object.keys(changes).length === 0)) setBase(copy(live))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, ready])

  useEffect(() => {
    if (!base || !active) return
    const abort = new AbortController()
    // Short wait, so dragging a slider does not send a request for every pixel.
    const timer = setTimeout(() => {
      fetch(`${API}/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ readings: base.readings, changes }),
        signal: abort.signal,
      })
        .then((r) => {
          if (!r.ok) throw new Error(`API returned ${r.status}`)
          return r.json()
        })
        .then((d) => {
          setAnswer({ base, changes, ...d })
          setError(null)
        })
        .catch((e) => {
          if (e.name !== 'AbortError') setError(`Cannot reach the prediction API at ${API}. ${e.message}`)
        })
    }, 200)
    return () => {
      clearTimeout(timer)
      abort.abort()
    }
  }, [base, changes, attempt, active])

  return {
    base,
    changes,
    answer,
    error,
    // True while the shown results belong to older slider values.
    pending: !answer || answer.base !== base || answer.changes !== changes,
    setValue: (key, value) => setChanges((c) => ({ ...c, [key]: value })),
    clear: () => setChanges({}),
    useLatest: () => {
      if (!live) return
      setBase(copy(live))
      setChanges({})
    },
    retry: () => setAttempt((n) => n + 1),
  }
}
