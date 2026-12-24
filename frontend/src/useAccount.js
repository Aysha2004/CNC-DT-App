import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'

// Google sign-in is optional: the app works without it, only logs are not saved.
export function useAccount() {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false) // true once any saved session has been read
  // Google sends errors back in the address bar.
  const [error, setError] = useState(() =>
    new URLSearchParams(window.location.hash.slice(1) || window.location.search).get('error_description'))

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setReady(true)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const signIn = async () => {
    setError(null)
    const { error: failed } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (failed) setError(failed.message)
  }
  const signOut = () => supabase.auth.signOut()

  return { user, ready, error, signIn, signOut }
}
