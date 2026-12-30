import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App'
import { loadPacks, slugDomain, type Domain } from './content/challenges'
import { fieldStore } from './lib/field'
import { reloadForUpdate } from './components/ErrorBoundary'

// a code file from an older version is gone after a deploy: reload once to get the new version
addEventListener('vite:preloadError', (e) => { e.preventDefault(); reloadForUpdate() })

// A shared achievement card links to ?verify=<user>~<id> (LinkedIn drops what follows #): show its check page.
const verify = new URLSearchParams(location.search).get('verify')
if (verify && /^[0-9a-f-]{36}~[a-z0-9-]{3,60}$/.test(verify)) history.replaceState(null, '', location.pathname + '#verify-' + verify)

// Load only the challenge packs the first screen needs (the chosen field, and the field of a linked challenge),
// show the app, then fetch the other fields in the background.
const first = new Set<Domain>()
const f = fieldStore.get()
if (f) first.add(f)
const m = location.hash.match(/^#c-([a-z0-9-]+)/)
if (m) first.add(slugDomain(m[1]))
const render = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
const rest = () => { loadPacks() }
Promise.race([loadPacks([...first]), new Promise((r) => setTimeout(r, 4000))]).then(() => {
  render()
  if ('requestIdleCallback' in window) requestIdleCallback(rest, { timeout: 2500 }); else setTimeout(rest, 300)
})

// installable app + offline lessons (production only, so development never serves stale files)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => { /* not fatal */ }) })
}
