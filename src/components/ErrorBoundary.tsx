// Catches a page that fails to draw, so visitors never see a blank screen. After a new version is deployed, an
// already-open tab may ask for code files that no longer exist; then one automatic reload fetches the new version.
import { Component, type ReactNode } from 'react'

const STALE = /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch|ChunkLoadError|Loading chunk/i
const KEY = 'skilldeck.reloadedForUpdate'

export function reloadForUpdate(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0)
    if (Date.now() - last < 60_000) return false // reloaded a moment ago: do not loop
    sessionStorage.setItem(KEY, String(Date.now()))
  } catch { /* storage blocked: still try once */ }
  location.reload()
  return true
}

export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null }> {
  state: { error: Error | null } = { error: null }
  static getDerivedStateFromError(error: Error) { return { error } }
  componentDidCatch(error: Error) {
    if (STALE.test(String(error?.message ?? error))) reloadForUpdate()
    console.error(error)
  }
  componentDidUpdate(prev: { resetKey?: string }) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null })
  }
  render() {
    if (!this.state.error) return this.props.children
    const stale = STALE.test(String(this.state.error.message))
    return (
      <div className="wrap">
        <div className="gate">
          <h2>{stale ? 'SkillDeck was just updated' : 'This page did not load'}</h2>
          <p className="muted">{stale ? 'Reload to get the new version. Your progress is safe.' : 'Something went wrong while drawing this page. Reload, or go back and try again. Your progress is safe.'}</p>
          <div className="tags" style={{ justifyContent: 'center' }}>
            <button className="btn primary" onClick={() => location.reload()}>Reload</button>
            <a className="btn" href="#problems" onClick={() => this.setState({ error: null })}>Back to problems</a>
          </div>
        </div>
      </div>
    )
  }
}
