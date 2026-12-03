// Runs student Python in a Web Worker with Pyodide (CPython compiled to WebAssembly).
// Demo judge: in production this call goes to the API, which runs code in an isolated container.
import harness from './harness.py?raw'

const PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/'
const TIMEOUT_MS = 15000

export interface TestResult { name: string; ok: boolean; hidden: boolean; msg?: string }
export interface RunResult { stdout: string; error: string | null; results: TestResult[]; ms: number }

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

function boot() {
  if (worker) return
  setStatus('loading')
  const url = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' }))
  worker = new Worker(url)
  worker.onmessage = (e) => {
    const m = e.data
    if (m.type === 'ready') setStatus('ready')
    else if (m.type === 'fail') { failMsg = m.error; setStatus('failed') }
    else if (m.type === 'result') { pending.get(m.id)?.(m.out); pending.delete(m.id) }
  }
  worker.onerror = (e) => { failMsg = e.message || 'worker error'; setStatus('failed') }
}

export const runtime = {
  status: () => status,
  failMsg: () => failMsg,
  on: (f: (s: Status) => void) => { listeners.add(f); return () => { listeners.delete(f) } },
  warm: boot,
}

export function runPython(user: string, tests: string, hidden: boolean): Promise<RunResult> {
  boot()
  const id = ++seq
  const t0 = performance.now()
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      // infinite loop or very slow code: kill the worker, start a fresh one next time
      pending.delete(id)
      worker?.terminate(); worker = null; setStatus('idle')
      resolve({ stdout: '', error: `Time limit exceeded: your code ran longer than ${TIMEOUT_MS / 1000} seconds.`, results: [], ms: TIMEOUT_MS })
    }, TIMEOUT_MS + (status === 'ready' ? 0 : 30000))
    pending.set(id, (out) => {
      clearTimeout(timer)
      const r = JSON.parse(out)
      resolve({ ...r, ms: Math.round(performance.now() - t0) })
    })
    worker!.postMessage({ id, user, tests, hidden })
  })
}
