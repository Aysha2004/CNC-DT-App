import LivePage from './LivePage.jsx'
import { useSimulation } from './useSimulation.js'

const LATER = ['Overview', 'RUL Prediction', 'What-If', 'Advisor & Explainability', 'Data & Logs']

export default function App() {
  const sim = useSimulation()
  return (
    <div className="shell">
      <nav>
        <div className="brand">CNC <span>Twin</span></div>
        <button className="nav active">Live Twin</button>
        {LATER.map((name) => (
          <button key={name} className="nav" disabled>
            {name} <small>soon</small>
          </button>
        ))}
      </nav>
      <main>
        <header>
          <div>
            <h1>Live Twin</h1>
            <p className="muted">Simulated run of one CNC milling machine</p>
          </div>
          <span className="badge">Simulated data · CNC-001</span>
        </header>
        <LivePage sim={sim} />
      </main>
    </div>
  )
}
