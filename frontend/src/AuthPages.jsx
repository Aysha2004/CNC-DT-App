// Sign-in and Verification pages, laid out as pages 1 and 2 of docs/page-previews.pdf.
import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase.js'

const RESEND_SECONDS = 60

// Where the code step is: which email, and why it was sent ('signup' or 'recovery').
export const pendingCode = {
  get: () => JSON.parse(sessionStorage.getItem('pendingCode') ?? 'null'),
  set: (value) => sessionStorage.setItem('pendingCode', JSON.stringify(value)),
  clear: () => sessionStorage.removeItem('pendingCode'),
}

// The machine drawing from the preview.
function Drawing() {
  return (
    <svg viewBox="140 345 545 400" aria-hidden="true">
      <ellipse cx="411" cy="701" rx="264" ry="36" fill="#08090c" />
      <path d="M176 575 411 692 647 575V617L411 735 176 617Z" fill="#1b1f27" />
      <path d="M411 692 647 575V617L411 735Z" fill="#222731" />
      <path d="M176 575 411 458 647 575 411 692Z" fill="#2a303b" />
      <path d="M259 569 411 493 564 569 411 645Z" fill="#3a414f" />
      <path d="M342 381 405 411V550L342 520Z" fill="#222731" />
      <path d="M467 381 405 411V550L467 520Z" fill="#2a303b" />
      <path d="M342 381 405 350 467 381 405 411Z" fill="#3a414f" />
      <path d="M370 429 411 447V503L370 485Z" fill="#c75a10" />
      <path d="M453 429 411 447V503L453 485Z" fill="#ff7a1a" />
      <path d="M370 429 411 411 453 429 411 447Z" fill="#5c2c0c" />
      <rect x="408" y="503" width="7" height="45" fill="#ffcc4d" />
      <path d="M391 569 411 559 432 569 411 579Z" fill="#8b94a7" />
    </svg>
  )
}

const TITLES = { signin: 'Welcome back', create: 'Create account', forgot: 'Reset password', newpass: 'New password' }
const BUTTONS = { signin: 'Sign in', create: 'Create account', forgot: 'Send code', newpass: 'Save password' }

export function SignInPage({ mode, setMode, account, onVerify, onDone, onSkip }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const change = (next) => {
    setError(null)
    setPassword('')
    setMode(next)
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (mode === 'signin') {
        const { error: failed } = await supabase.auth.signInWithPassword({ email, password })
        // The account exists but the code was never entered: send a new one.
        if (failed?.code === 'email_not_confirmed') {
          const sent = await supabase.auth.resend({ type: 'signup', email })
          if (sent.error) throw sent.error
          return onVerify({ email, purpose: 'signup' })
        }
        if (failed) throw failed
        onDone()
      } else if (mode === 'create') {
        const { data, error: failed } = await supabase.auth.signUp({ email, password })
        if (failed) throw failed
        if (data.session) return onDone()
        // Supabase answers like this, without sending mail, when the email is already registered.
        if (data.user?.identities?.length === 0) {
          throw new Error('This email already has an account. Sign in, or use “Forgot password?”.')
        }
        onVerify({ email, purpose: 'signup' })
      } else if (mode === 'forgot') {
        const { error: failed } = await supabase.auth.resetPasswordForEmail(email)
        if (failed) throw failed
        onVerify({ email, purpose: 'recovery' })
      } else {
        const { error: failed } = await supabase.auth.updateUser({ password })
        if (failed) throw failed
        onDone()
      }
    } catch (failed) {
      setError(failed.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth signin">
      <section className="hero">
        <div className="brand">CNC <span>Twin</span></div>
        <h1>Know when a tool will fail,<br />before it does.</h1>
        <p>AI-powered digital twin for CNC predictive maintenance.</p>
        <Drawing />
      </section>
      <section className="form-side">
        <form onSubmit={submit}>
          <h2>{TITLES[mode]}</h2>
          {mode !== 'newpass' && (
            <label>Email
              <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
          )}
          {mode !== 'forgot' && (
            <label>{mode === 'newpass' ? 'New password' : 'Password'}
              <input type="password" required minLength={mode === 'signin' ? undefined : 6} value={password}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                onChange={(e) => setPassword(e.target.value)} />
            </label>
          )}
          {(error || account.error) && <div className="problem" role="alert">{error || account.error}</div>}
          <button className="primary wide" disabled={busy}>{busy ? 'Please wait…' : BUTTONS[mode]}</button>
          <div className="links">
            {mode === 'signin' ? (
              <>
                <button type="button" onClick={() => change('forgot')}>Forgot password?</button> ·{' '}
                <button type="button" onClick={() => change('create')}>Create account</button>
              </>
            ) : mode !== 'newpass' && <button type="button" onClick={() => change('signin')}>Back to sign in</button>}
          </div>
          {mode === 'signin' && (
            <div className="links extra">
              <button type="button" onClick={account.signIn}>Continue with Google</button> ·{' '}
              <button type="button" onClick={onSkip}>Continue without signing in</button>
            </div>
          )}
          <div className="links policy-links">
            <a href="/privacy">Privacy Policy</a>
            <a href="/terms">Terms of Service</a>
          </div>
        </form>
      </section>
    </div>
  )
}

export function VerifyPage({ pending, onVerified, onDifferentEmail }) {
  const [digits, setDigits] = useState(Array(6).fill(''))
  const [seconds, setSeconds] = useState(RESEND_SECONDS)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const boxes = useRef([])
  const { email, purpose } = pending

  useEffect(() => boxes.current[0].focus(), [])
  useEffect(() => {
    if (seconds === 0) return
    const t = setTimeout(() => setSeconds(seconds - 1), 1000)
    return () => clearTimeout(t)
  }, [seconds])

  // Typing, pasting and phone autofill all arrive here.
  const type = (at, text) => {
    const added = text.replace(/\D/g, '')
    const next = [...digits]
    if (!added) next[at] = ''
    const start = added.length >= 6 ? 0 : at
    added.slice(0, 6 - start).split('').forEach((d, i) => { next[start + i] = d })
    setDigits(next)
    if (added) boxes.current[Math.min(5, start + added.length)].focus()
  }

  const submit = async (e) => {
    e.preventDefault()
    const token = digits.join('')
    if (token.length < 6) return setError('Enter all 6 digits.')
    setBusy(true)
    setError(null)
    const { error: failed } = await supabase.auth.verifyOtp({
      email, token, type: purpose === 'recovery' ? 'recovery' : 'email',
    })
    setBusy(false)
    if (failed) return setError(failed.message)
    onVerified(purpose)
  }

  const resend = async () => {
    setError(null)
    setSeconds(RESEND_SECONDS)
    const { error: failed } = purpose === 'recovery'
      ? await supabase.auth.resetPasswordForEmail(email)
      : await supabase.auth.resend({ type: 'signup', email })
    if (failed) setError(failed.message)
  }

  return (
    <div className="auth verify">
      <form className="panel" onSubmit={submit}>
        <h2>Check your email</h2>
        <p>We sent a 6-digit code to {email}</p>
        <div className="code">
          {digits.map((digit, i) => (
            <input key={i} ref={(el) => { boxes.current[i] = el }} value={digit} inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'} aria-label={`Digit ${i + 1}`}
              onFocus={(e) => e.target.select()}
              onChange={(e) => type(i, e.target.value.length > 1 && digit
                ? e.target.value.replace(digit, '') : e.target.value)}
              onPaste={(e) => { e.preventDefault(); type(i, e.clipboardData.getData('text')) }}
              onKeyDown={(e) => { if (e.key === 'Backspace' && !digit && i > 0) boxes.current[i - 1].focus() }} />
          ))}
        </div>
        {error && <div className="problem" role="alert">{error}</div>}
        <button className="primary wide" disabled={busy}>{busy ? 'Checking…' : 'Verify and continue'}</button>
        <div className="links">
          {seconds > 0
            ? <span>Resend code in 0:{String(seconds).padStart(2, '0')}</span>
            : <button type="button" onClick={resend}>Resend code</button>}
          {' · '}
          <button type="button" onClick={onDifferentEmail}>Use a different email</button>
        </div>
      </form>
    </div>
  )
}
