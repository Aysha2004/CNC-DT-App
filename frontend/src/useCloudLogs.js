import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase.js'

// While signed in, copy each new reading of the run to the user's `logs` table.
export function useCloudLogs(user, runId, history) {
  const sent = useRef(new Set()) // readings already saved or on their way
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return
    const key = (d) => `${user.id}/${runId}/${d.step}`
    const fresh = history.filter((d) => !sent.current.has(key(d)))
    if (fresh.length === 0) return
    fresh.forEach((d) => sent.current.add(key(d)))
    supabase
      .from('logs')
      .upsert(
        fresh.map((d) => ({ run_id: runId, step: d.step, readings: d.readings, result: d.result })),
        { onConflict: 'user_id,run_id,step', ignoreDuplicates: true },
      )
      .then(({ error: failed }) => {
        // On failure, forget them so the next reading tries again.
        if (failed) fresh.forEach((d) => sent.current.delete(key(d)))
        setError(failed ? failed.message : null)
      })
  }, [user, runId, history])

  return user ? error : null
}

// The newest saved readings, oldest first, in the same shape as the live history.
export async function loadSavedLogs() {
  const { data, error } = await supabase
    .from('logs')
    .select('id, run_id, step, readings, result, created_at')
    .order('id', { ascending: false })
    .limit(1000)
  if (error) throw new Error(error.message)
  return data.reverse()
}
