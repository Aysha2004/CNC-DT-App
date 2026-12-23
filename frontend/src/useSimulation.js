import { useCallback, useEffect, useState } from 'react'

export const API = import.meta.env.VITE_API_URL || 'http://localhost:8000'
export const LAST_STEP = 250

// Steps through the backend's simulated run. One step is one minute of tool wear.
export function useSimulation() {
  const [run, setRun] = useState(() => ({ id: crypto.randomUUID(), step: 0 }))
  const [running, setRunning] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [data, setData] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    const abort = new AbortController()
    fetch(`${API}/live/${run.step}`, { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw new Error(`API returned ${r.status}`)
        return r.json()
      })
      .then((d) => {
        setData(d)
        setError(null)
        setHistory((h) => [...h.filter((p) => p.step < d.step), d])
      })
      .catch((e) => {
        if (e.name === 'AbortError') return
        setRunning(false)
        setError(`Cannot reach the prediction API at ${API}. ${e.message}`)
      })
    return () => abort.abort()
  }, [run])

  // Schedule the next step only after the current one has arrived.
  useEffect(() => {
    if (!running || !data || data.step !== run.step) return
    if (data.step >= LAST_STEP) {
      setRunning(false)
      return
    }
    const t = setTimeout(
      () => setRun((r) => ({ ...r, step: Math.min(LAST_STEP, r.step + speed) })),
      800,
    )
    return () => clearTimeout(t)
  }, [running, data, run.step, speed])

  // Start or resume. If the current step never arrived (lost connection),
  // request the same step again. History is kept.
  const start = useCallback(() => {
    setError(null)
    setRunning(true)
    if (data?.step !== run.step) setRun((r) => ({ ...r }))
  }, [data, run.step])

  const pause = useCallback(() => setRunning(false), [])

  const reset = useCallback(() => {
    setRunning(false)
    setData(null)
    setError(null)
    setHistory([])
    setRun({ id: crypto.randomUUID(), step: 0 })
  }, [])

  return { runId: run.id, data, history, error, running, start, pause, speed, setSpeed, reset }
}
