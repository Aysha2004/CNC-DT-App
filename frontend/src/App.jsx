import { useEffect, useState } from 'react'
import { SignInPage, VerifyPage, pendingCode } from './AuthPages.jsx'
import AdvisorPage from './AdvisorPage.jsx'
import LivePage from './LivePage.jsx'
import LogsPage from './LogsPage.jsx'
import OverviewPage from './OverviewPage.jsx'
import RulPage from './RulPage.jsx'
import WhatIfPage from './WhatIfPage.jsx'
import { useAccount } from './useAccount.js'
import { useCloudLogs } from './useCloudLogs.js'
import { useSimulation } from './useSimulation.js'
import { useWhatIf } from './useWhatIf.js'

const PAGES = [
  { name: 'Live Twin', subtitle: 'Simulated run of one CNC milling machine', ready: true },
  { name: 'Overview', subtitle: 'Health of the machine in the current run', ready: true },
  { name: 'RUL Prediction', subtitle: 'Remaining useful life of the cutting tool', ready: true },
  { name: 'What-If', subtitle: 'Try different operating conditions on a copy of the machine', ready: true },
  { name: 'Advisor & Explainability', subtitle: 'Advice, and why the model gave that risk', ready: true },
  { name: 'Data & Logs', subtitle: 'Every reading of the current run', ready: true },
]

export default function App() {
  const sim = useSimulation()
  const account = useAccount()
  const saveError = useCloudLogs(account.user, sim.runId, sim.history)
  const [page, setPage] = useState('Live Twin')
  const scenario = useWhatIf(sim.data, page === 'What-If') // kept here so it survives page changes
  const current = PAGES.find((p) => p.name === page)

  // Sign-in ('signin', 'create', 'forgot', 'newpass') and 'verify' are full pages of their own.
  // null means the app itself is showing.
  const [auth, setAuth] = useState(() => (pendingCode.get() ? 'verify' : null))
  const [skipped, setSkipped] = useState(() => sessionStorage.getItem('skipSignIn') === 'yes')
  const shown = auth ?? (!account.user && !skipped ? 'signin' : null)

  useEffect(() => {
    if (!account.ready) return
    const hash = shown === 'verify' ? '#verify' : shown ? '#signin' : ''
    window.history.replaceState(null, '', window.location.pathname + hash)
  }, [account.ready, shown])

  const openApp = () => {
    pendingCode.clear()
    setAuth(null)
  }

  if (!account.ready) return null
  if (shown === 'verify') {
    return (
      <VerifyPage
        pending={pendingCode.get()}
        onVerified={(purpose) => {
          pendingCode.clear()
          setAuth(purpose === 'recovery' ? 'newpass' : null)
        }}
        onDifferentEmail={() => { pendingCode.clear(); setAuth('signin') }}
      />
    )
  }
  if (shown) {
    return (
      <SignInPage
        mode={shown}
        setMode={setAuth}
        account={account}
        onVerify={(pending) => { pendingCode.set(pending); setAuth('verify') }}
        onDone={openApp}
        onSkip={() => {
          sessionStorage.setItem('skipSignIn', 'yes')
          setSkipped(true)
          openApp()
        }}
      />
    )
  }

  return (
    <div className="shell">
      <nav>
        <div className="brand">CNC <span>Twin</span></div>
        {PAGES.map(({ name, ready }) => (
          <button key={name} className={name === page ? 'nav active' : 'nav'} disabled={!ready} onClick={() => setPage(name)}>
            {name} {!ready && <small>soon</small>}
          </button>
        ))}
        <div className="account">
          {account.user ? (
            <>
              <span className="muted">{account.user.email}</span>
              <button
                onClick={() => {
                  sessionStorage.removeItem('skipSignIn')
                  setSkipped(false)
                  account.signOut()
                }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setAuth('signin')}>Sign in</button>
              <span className="muted">Sign in to save logs.</span>
            </>
          )}
          {account.error && <span className="problem">Sign-in failed: {account.error}</span>}
          {saveError && <span className="problem">Logs not saved: {saveError}</span>}
        </div>
      </nav>
      <main>
        <header>
          <div>
            <h1>{page}</h1>
            <p className="muted">{current.subtitle}</p>
          </div>
          <span className="badge">{page === 'What-If' ? 'Hypothetical scenario · CNC-001' : 'Simulated data · CNC-001'}</span>
        </header>
        {page === 'Live Twin' && <LivePage sim={sim} />}
        {page === 'Overview' && <OverviewPage sim={sim} />}
        {page === 'RUL Prediction' && <RulPage sim={sim} />}
        {page === 'Advisor & Explainability' && <AdvisorPage sim={sim} scenario={scenario} />}
        {page === 'Data & Logs' && <LogsPage sim={sim} user={account.user} />}
        {page === 'What-If' && <WhatIfPage scenario={scenario} live={sim.data} />}
      </main>
    </div>
  )
}
