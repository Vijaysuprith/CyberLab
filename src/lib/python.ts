// Runs student Python in a Web Worker with Pyodide (CPython compiled to WebAssembly).
// Demo judge: in production this call goes to the API, which runs code in an isolated container.
import harness from './harness.py?raw'

const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'
const TIMEOUT_MS = 15000

export interface TestResult { name: string; ok: boolean; hidden: boolean; msg?: string }
export interface RunResult { stdout: string; error: string | null; results: TestResult[]; ms: number }
export type Phase = 'packages' | 'running'

const workerSrc = `
let py
const ready = (async () => {
  importScripts('${PYODIDE}pyodide.js')
  py = await loadPyodide({ indexURL: '${PYODIDE}' })
  try { await py.loadPackage('sqlite3') } catch (e) {}
  py.runPython(${JSON.stringify(harness)})
})()
ready.then(() => postMessage({ type: 'ready' }), (e) => postMessage({ type: 'fail', error: String(e) }))
onmessage = async (e) => {
  const { id, user, tests, hidden } = e.data
  try {
    await ready
    // fetch pandas, numpy, scikit-learn... only when the code imports them (first time is slow)
    postMessage({ type: 'phase', id, phase: 'packages' })
    try { await py.loadPackagesFromImports([user, tests].join(String.fromCharCode(10))) } catch (e) {}
    postMessage({ type: 'phase', id, phase: 'running' })
    const fn = py.globals.get('__cc_run')
    const out = fn(user, tests, hidden)
    fn.destroy()
    postMessage({ type: 'result', id, out })
  } catch (err) {
    postMessage({ type: 'result', id, out: JSON.stringify({ stdout: '', error: String(err), results: [] }) })
  }
}
`

type Status = 'idle' | 'loading' | 'ready' | 'failed'
let worker: Worker | null = null
let status: Status = 'idle'
let failMsg = ''
const listeners = new Set<(s: Status) => void>()
const setStatus = (s: Status) => { status = s; listeners.forEach((f) => f(s)) }
let seq = 0
const pending = new Map<number, (out: string) => void>()
const phases = new Map<number, (p: Phase) => void>()

function boot() {
  if (worker) return
  setStatus('loading')
  const url = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' }))
  worker = new Worker(url)
  worker.onmessage = (e) => {
    const m = e.data
    if (m.type === 'ready') setStatus('ready')
    else if (m.type === 'fail') { failMsg = m.error; setStatus('failed') }
    else if (m.type === 'phase') phases.get(m.id)?.(m.phase)
    else if (m.type === 'result') { pending.get(m.id)?.(m.out); pending.delete(m.id); phases.delete(m.id) }
  }
  worker.onerror = (e) => { failMsg = e.message || 'worker error'; setStatus('failed') }
}

export const runtime = {
  status: () => status,
  failMsg: () => failMsg,
  on: (f: (s: Status) => void) => { listeners.add(f); return () => { listeners.delete(f) } },
  warm: boot,
}

export function runPython(user: string, tests: string, hidden: boolean, onPhase?: (p: Phase) => void): Promise<RunResult> {
  boot()
  const id = ++seq
  const t0 = performance.now()
  return new Promise((resolve) => {
    let timer: ReturnType<typeof setTimeout>
    const kill = (msg: string, ms: number) => {
      pending.delete(id); phases.delete(id)
      worker?.terminate(); worker = null; setStatus('idle')
      resolve({ stdout: '', error: msg, results: [], ms })
    }
    // generous limit while Python and packages download; the strict limit starts when the code runs
    timer = setTimeout(() => kill('Python or its packages took too long to load. Check your connection and try again.', 0), 180000)
    phases.set(id, (p) => {
      onPhase?.(p)
      if (p === 'running') {
        clearTimeout(timer)
        timer = setTimeout(() => kill(`Time limit exceeded: your code ran longer than ${TIMEOUT_MS / 1000} seconds.`, TIMEOUT_MS), TIMEOUT_MS)
      }
    })
    pending.set(id, (out) => {
      clearTimeout(timer)
      const r = JSON.parse(out)
      resolve({ ...r, ms: Math.round(performance.now() - t0) })
    })
    worker!.postMessage({ id, user, tests, hidden })
  })
}
