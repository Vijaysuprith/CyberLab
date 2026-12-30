// Shared building blocks for the Algorithm Lab visualisers.
// A visualiser computes a list of frames up front (pure data), then the player steps through them.
import { useEffect, useState, type ReactNode } from 'react'

export interface Frame { line?: number; note: string }

/** Step through precomputed frames: play, pause, step, speed. Resets when frames change. */
export function useStepper<F extends Frame>(frames: F[]) {
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1) // steps per second multiplier
  useEffect(() => { setI(0); setPlaying(false) }, [frames])
  useEffect(() => {
    if (!playing) return
    if (i >= frames.length - 1) { setPlaying(false); return }
    const t = setTimeout(() => setI((x) => Math.min(x + 1, frames.length - 1)), 700 / speed)
    return () => clearTimeout(t)
  }, [playing, i, frames.length, speed])
  return {
    i, frame: frames[Math.min(i, frames.length - 1)], total: frames.length, playing, speed,
    setSpeed, setI: (n: number) => { setPlaying(false); setI(Math.max(0, Math.min(n, frames.length - 1))) },
    toggle: () => { if (i >= frames.length - 1) setI(0); setPlaying((p) => !p) },
  }
}

export function Controls({ s, children }: { s: ReturnType<typeof useStepper>; children?: ReactNode }) {
  return (
    <div className="algo-ctl">
      <button className="btn small" onClick={() => s.setI(0)} aria-label="Back to start">⏮</button>
      <button className="btn small" onClick={() => s.setI(s.i - 1)} disabled={s.i === 0} aria-label="Step back">◀</button>
      <button className="btn small primary" onClick={s.toggle}>{s.playing ? 'Pause' : s.i >= s.total - 1 ? 'Replay' : 'Play'}</button>
      <button className="btn small" onClick={() => s.setI(s.i + 1)} disabled={s.i >= s.total - 1} aria-label="Step forward">▶</button>
      <label className="algo-speed">Speed
        <select value={s.speed} onChange={(e) => s.setSpeed(Number(e.target.value))}>
          <option value={0.5}>0.5x</option><option value={1}>1x</option><option value={2}>2x</option><option value={4}>4x</option>
        </select>
      </label>
      <span className="muted small">step {s.i + 1} of {s.total}</span>
      {children}
    </div>
  )
}

/** Pseudocode with the active line highlighted. Lines are 1-based. */
export function Pseudo({ lines, active }: { lines: string[]; active?: number }) {
  return (
    <ol className="pseudo" aria-label="Pseudocode">
      {lines.map((l, k) => <li key={k} className={active === k + 1 ? 'on' : ''}><code>{l}</code></li>)}
    </ol>
  )
}

/** The narration line under a visualiser. */
export const Note = ({ children }: { children: ReactNode }) => <p className="algo-note" aria-live="polite">{children}</p>

export const randomArray = (n: number, lo = 5, hi = 99) => Array.from({ length: n }, () => lo + Math.floor(Math.random() * (hi - lo + 1)))

/** One entry in the Algorithm Lab. Each visualiser file exports an array of these. */
export interface Visual {
  id: string // kebab-case, used in the URL: #algo-<id>
  title: string
  field: 'dsa' | 'cyber' | 'data' | 'cloud'
  group: string // e.g. 'Sorting', 'Searching', 'Graphs', 'Stacks & queues', 'Hashing', 'Dynamic programming', 'Cryptography'
  summary: string // one sentence for the card
  how: string[] // 2-4 short plain-English paragraphs: how it works, step by step
  complexity?: { time: string; space: string }
  uses?: string[] // where it is used in the real world
  practise?: string[] // challenge slugs that use this idea
  Component: () => ReactNode
}
