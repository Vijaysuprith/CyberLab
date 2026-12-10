// Runs student Python in a Web Worker with Pyodide (CPython compiled to WebAssembly).
// Demo judge: in production this call goes to the API, which runs code in an isolated container.
import harness from './harness.py?raw'

const VERSION = '0.26.4'
const CDN = `https://cdn.jsdelivr.net/pyodide/v${VERSION}/full/`
// The deploy copies Pyodide and the packages the challenges use next to the site (scripts/mirror_pyodide.mjs),
// so Python still loads on networks that block the CDN. The mirror is tried first; the CDN is the fallback.
const MIRROR = new URL(`pyodide/v${VERSION}/`, document.baseURI).href
const TIMEOUT_MS = 15000

export interface TestResult { name: string; ok: boolean; hidden: boolean; msg?: string }
export interface RunResult { stdout: string; error: string | null; results: TestResult[]; ms: number }
export type Phase = 'packages' | 'running'

const workerSrc = `
let py
// Count downloaded bytes so the page can show progress in MB.
let loaded = 0, lastSent = 0
const realFetch = self.fetch.bind(self)
self.fetch = async (...args) => {
  const res = await realFetch(...args)
  if (!res.body) return res
  const reader = res.body.getReader()
  const body = new ReadableStream({
    async pull(ctrl) {
      const { done, value } = await reader.read()
      if (done) { ctrl.close(); postMessage({ type: 'mb', mb: loaded / 1e6 }); return }
      loaded += value.byteLength
      if (loaded - lastSent > 250000) { lastSent = loaded; postMessage({ type: 'mb', mb: loaded / 1e6 }) }
      ctrl.enqueue(value)
    },
    cancel(r) { reader.cancel(r) },
  })
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers })
}
async function start(base) {
  importScripts(base + 'pyodide.js')
  return await loadPyodide({ indexURL: base })
}
const ready = (async () => {
  let source = 'cdn'
  let useMirror = false
  try {
    const ok = await realFetch('${MIRROR}complete.json', { cache: 'no-cache' })
    const info = ok.ok ? await ok.json().catch(() => ({})) : {}
    useMirror = info.version === '${VERSION}'
  } catch (e) { useMirror = true } // offline: the service worker may still have the mirror cached
  if (useMirror) { try { py = await start('${MIRROR}'); source = 'mirror' } catch (e) { py = undefined } }
  if (!py) py = await start('${CDN}')
  try { await py.loadPackage('sqlite3') } catch (e) {}
  py.runPython(${JSON.stringify(harness)})
  return source
})()
ready.then((source) => postMessage({ type: 'ready', source }), (e) => postMessage({ type: 'fail', error: String(e) }))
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
let mb = 0
let source = ''
const listeners = new Set<(s: Status) => void>()
const setStatus = (s: Status) => { status = s; listeners.forEach((f) => f(s)) }
let seq = 0
const pending = new Map<number, (out: string) => void>()
const phases = new Map<number, (p: Phase) => void>()

function boot() {
  if (worker) return
  setStatus('loading')
  mb = 0
  const url = URL.createObjectURL(new Blob([workerSrc], { type: 'text/javascript' }))
  worker = new Worker(url)
  worker.onmessage = (e) => {
    const m = e.data
    if (m.type === 'mb') { mb = m.mb; listeners.forEach((f) => f(status)) }
    else if (m.type === 'ready') { source = m.source; setStatus('ready') }
    else if (m.type === 'fail') { failMsg = m.error; setStatus('failed') }
    else if (m.type === 'phase') phases.get(m.id)?.(m.phase)
    else if (m.type === 'result') { pending.get(m.id)?.(m.out); pending.delete(m.id); phases.delete(m.id) }
  }
  worker.onerror = (e) => { failMsg = e.message || 'worker error'; setStatus('failed') }
}

export const runtime = {
  status: () => status,
  failMsg: () => failMsg,
  /** megabytes downloaded so far by this tab's Python worker (Python itself and any packages) */
  mb: () => mb,
  /** where Python loaded from: 'mirror' (this site) or 'cdn' */
  source: () => source,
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
