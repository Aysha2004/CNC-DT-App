import { createRoot } from 'react-dom/client'
import PolicyPage from './PolicyPage.jsx'
import './styles.css'

const root = createRoot(document.getElementById('root'))
const path = window.location.pathname.replace(/\/+$/, '')
if (path === '/privacy' || path === '/terms') {
  root.render(<PolicyPage kind={path.slice(1)} />)
} else {
  // Public policy pages do not initialize Supabase or the simulation.
  import('./App.jsx').then(({ default: App }) => root.render(<App />))
}
