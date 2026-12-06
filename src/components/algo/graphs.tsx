// Graph visualisers: BFS vs DFS on a grid you draw, and Dijkstra on a small router network.
import { useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { Controls, Note, Pseudo, useStepper, type Frame } from './kit'
import './setA.css'

/* ---------------------------------------------------------------- BFS / DFS on a grid */

type GAlg = 'bfs' | 'dfs'
interface GFrame extends Frame { cur: number; n: number; frontier: number[]; path: number[] }
interface GRun { frames: GFrame[]; order: number[]; explored: number; pathLen: number | null }

const G_PSEUDO: Record<GAlg, string[]> = {
  bfs: [
    'queue = [start]; mark start as seen',
    'while queue is not empty',
    '  cell = queue.popFront()   # oldest first',
    '  if cell == goal: return path',
    '  for each open neighbour n of cell',
    '    if n not seen: mark seen; parent[n] = cell',
    '      queue.pushBack(n)',
    'return "no path"',
  ],
  dfs: [
    'stack = [start]',
    'while stack is not empty',
    '  cell = stack.pop()   # newest first',
    '  if cell explored: skip it',
    '  mark explored; if cell == goal: return path',
    '  for each open neighbour n of cell',
    '    if n not explored: parent[n] = cell; stack.push(n)',
    'return "no path"',
  ],
}

function neighbours(i: number, cols: number, rows: number, walls: boolean[]) {
  const r = Math.floor(i / cols), c = i % cols
  const out: number[] = []
  if (r > 0) out.push(i - cols) // up
  if (c < cols - 1) out.push(i + 1) // right
  if (r < rows - 1) out.push(i + cols) // down
  if (c > 0) out.push(i - 1) // left
  return out.filter((n) => !walls[n])
}

function runGrid(alg: GAlg, cols: number, rows: number, walls: boolean[], start: number, goal: number): GRun {
  const lbl = (i: number) => `(${Math.floor(i / cols)},${i % cols})`
  const parent = new Array<number>(cols * rows).fill(-1)
  const order: number[] = []
  const frames: GFrame[] = []
  const pathTo = (g: number) => { const p = [g]; while (p[0] !== start) p.unshift(parent[p[0]]); return p }
  const ds = alg === 'bfs' ? 'queue' : 'stack'
  frames.push({ cur: -1, n: 0, frontier: [start], path: [], line: 1, note: `Put the start cell ${lbl(start)} in the ${ds}.` })
  if (alg === 'bfs') {
    const seen = new Array<boolean>(cols * rows).fill(false)
    seen[start] = true
    const q = [start]
    while (q.length) {
      const cur = q.shift()!
      order.push(cur)
      if (cur === goal) {
        const path = pathTo(goal)
        frames.push({ cur, n: order.length, frontier: [...q], path, line: 4, note: `Reached the goal! The path has ${path.length - 1} steps and BFS explored ${order.length} cells. BFS explores in rings, so this is a shortest path.` })
        return { frames, order, explored: order.length, pathLen: path.length - 1 }
      }
      const added: number[] = []
      for (const nb of neighbours(cur, cols, rows, walls)) {
        if (!seen[nb]) { seen[nb] = true; parent[nb] = cur; q.push(nb); added.push(nb) }
      }
      frames.push({ cur, n: order.length, frontier: [...q], path: [], line: added.length ? 7 : 3, note: `Take ${lbl(cur)} from the front of the queue. ${added.length ? `Add ${added.length} new neighbour${added.length > 1 ? 's' : ''} to the back: ${added.map(lbl).join(' ')}.` : 'No new neighbours.'}` })
    }
  } else {
    const done = new Array<boolean>(cols * rows).fill(false)
    const st = [start]
    while (st.length) {
      const cur = st.pop()!
      if (done[cur]) continue
      done[cur] = true
      order.push(cur)
      if (cur === goal) {
        const path = pathTo(goal)
        frames.push({ cur, n: order.length, frontier: [...st], path, line: 5, note: `Reached the goal! The path has ${path.length - 1} steps and DFS explored ${order.length} cells. DFS takes the first route it finds, which is not always the shortest.` })
        return { frames, order, explored: order.length, pathLen: path.length - 1 }
      }
      const added: number[] = []
      for (const nb of neighbours(cur, cols, rows, walls).reverse()) {
        if (!done[nb]) { parent[nb] = cur; st.push(nb); added.push(nb) }
      }
      frames.push({ cur, n: order.length, frontier: [...st], path: [], line: added.length ? 7 : 3, note: `Pop ${lbl(cur)} off the top of the stack and explore it. ${added.length ? `Push ${added.length} neighbour${added.length > 1 ? 's' : ''}; the last one pushed is explored next, so DFS dives deep.` : 'Dead end: back up to the next cell on the stack.'}` })
    }
  }
  frames.push({ cur: -1, n: order.length, frontier: [], path: [], line: 8, note: `The ${ds} is empty and the goal was never reached: the walls block every route. Erase a wall and try again.` })
  return { frames, order, explored: order.length, pathLen: null }
}

function defaultWalls(cols: number, rows: number) {
  const w = new Array<boolean>(cols * rows).fill(false)
  const c = Math.floor(cols / 2)
  for (let r = 1; r < rows - 1; r++) if (r !== rows - 2) w[r * cols + c] = true
  return w
}

export function BfsDfsVisual() {
  const [dims] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 560 ? { cols: 10, rows: 11 } : { cols: 14, rows: 9 }))
  const { cols, rows } = dims
  const mid = Math.floor(rows / 2)
  const [walls, setWalls] = useState(() => defaultWalls(cols, rows))
  const [start, setStart] = useState(mid * cols + 1)
  const [goal, setGoal] = useState(mid * cols + cols - 2)
  const [alg, setAlg] = useState<GAlg>('bfs')
  const runs = useMemo(() => ({
    bfs: runGrid('bfs', cols, rows, walls, start, goal),
    dfs: runGrid('dfs', cols, rows, walls, start, goal),
  }), [cols, rows, walls, start, goal])
  const run = runs[alg]
  const s = useStepper(run.frames)
  const f = s.frame
  const explored = new Set(run.order.slice(0, f.n))
  const frontier = new Set(f.frontier)
  const path = new Set(f.path)

  const drag = useRef<'wall' | 'clear' | 'start' | 'goal' | null>(null)
  const cellAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-cell]')
    return el ? Number(el.dataset.cell) : null
  }
  const apply = (i: number) => {
    const mode = drag.current
    if (mode === 'start') { if (!walls[i] && i !== goal) setStart(i); return }
    if (mode === 'goal') { if (!walls[i] && i !== start) setGoal(i); return }
    if (i === start || i === goal) return
    const want = mode === 'wall'
    if (walls[i] !== want) setWalls((w) => { const n = [...w]; n[i] = want; return n })
  }
  const down = (e: RPointerEvent) => {
    const i = cellAt(e.clientX, e.clientY)
    if (i === null) return
    e.preventDefault()
    drag.current = i === start ? 'start' : i === goal ? 'goal' : walls[i] ? 'clear' : 'wall'
    apply(i)
  }
  const move = (e: RPointerEvent) => {
    if (!drag.current) return
    const i = cellAt(e.clientX, e.clientY)
    if (i !== null) apply(i)
  }
  const up = () => { drag.current = null }

  const randomMaze = () => {
    for (let tries = 0; tries < 60; tries++) {
      const w = Array.from({ length: cols * rows }, (_, i) => i !== start && i !== goal && Math.random() < 0.32)
      if (runGrid('bfs', cols, rows, w, start, goal).pathLen !== null) { setWalls(w); return }
    }
  }

  const lbl = (i: number) => `${Math.floor(i / cols)},${i % cols}`
  const list = alg === 'bfs' ? f.frontier : [...f.frontier].reverse()
  const challengeDone = runs.dfs.pathLen !== null && runs.bfs.pathLen !== null && runs.dfs.explored > runs.bfs.explored

  return (
    <div className="va">
      <div className="va-bar-row">
        <div className="seg va-seg" role="group" aria-label="Search algorithm">
          <button aria-pressed={alg === 'bfs'} onClick={() => setAlg('bfs')}>BFS (queue)</button>
          <button aria-pressed={alg === 'dfs'} onClick={() => setAlg('dfs')}>DFS (stack)</button>
        </div>
        <div className="va-row">
          <button className="btn small" onClick={randomMaze}>Random maze</button>
          <button className="btn small" onClick={() => setWalls(new Array<boolean>(cols * rows).fill(false))}>Clear walls</button>
        </div>
      </div>
      <p className="small muted va-hint">Click or drag on the grid to draw walls. Drag S or G to move the start or goal.</p>

      <div
        className="va-grid"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}
        role="img"
        aria-label={`${cols} by ${rows} grid. Start at ${lbl(start)}, goal at ${lbl(goal)}. ${f.note}`}
      >
        {walls.map((w, i) => {
          const cls = ['va-cell',
            w ? 'wall' : '',
            explored.has(i) ? 'seen' : '',
            frontier.has(i) ? 'front' : '',
            path.has(i) ? 'path' : '',
            f.cur === i ? 'cur' : '',
            i === start || i === goal ? 'sg' : ''].filter(Boolean).join(' ')
          return <div key={i} data-cell={i} className={cls}>{i === start ? 'S' : i === goal ? 'G' : ''}</div>
        })}
      </div>
      <div className="va-legend small">
        <span><i className="front" />in the {alg === 'bfs' ? 'queue' : 'stack'}</span>
        <span><i className="seen" />explored</span>
        <span><i className="cur" />current</span>
        <span><i className="sorted" />final path</span>
      </div>

      <Controls s={s} />
      <Note>{f.note}</Note>
      <div className="va-split">
        <div>
          <div className="va-ds small">
            <b>{alg === 'bfs' ? 'Queue (front → back)' : 'Stack (top → bottom)'}</b>
            <div className="va-chips">
              {list.length === 0 && <span className="muted">empty</span>}
              {list.slice(0, 10).map((c, k) => <span key={k} className="va-chip">{lbl(c)}</span>)}
              {list.length > 10 && <span className="muted">+{list.length - 10} more</span>}
            </div>
          </div>
          <table className="va-table small">
            <thead><tr><th></th><th>Cells explored</th><th>Path length</th></tr></thead>
            <tbody>
              {(['bfs', 'dfs'] as GAlg[]).map((k) => (
                <tr key={k} className={k === alg ? 'on' : ''}>
                  <th>{k.toUpperCase()}</th>
                  <td>{runs[k].explored}</td>
                  <td>{runs[k].pathLen ?? 'no path'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={`va-challenge small ${challengeDone ? 'done' : ''}`}>
            <b>Challenge:</b> draw walls so that DFS explores more cells than BFS. {challengeDone ? 'Done! DFS wandered off and explored more.' : `Right now DFS explores ${runs.dfs.explored}, BFS ${runs.bfs.explored}.`}
          </p>
        </div>
        <Pseudo lines={G_PSEUDO[alg]} active={f.line} />
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- Dijkstra on routers */

const NODES = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
const POS: [number, number][] = [[60, 180], [200, 70], [200, 290], [340, 180], [480, 70], [480, 290], [590, 180]]
const EDGES: [number, number, number][] = [
  [0, 1, 4], [0, 2, 9], [1, 2, 2], [1, 3, 7], [2, 3, 3], [1, 4, 12],
  [3, 4, 2], [3, 5, 6], [2, 5, 11], [4, 6, 5], [5, 6, 3], [4, 5, 4],
]
const WEIGHT_CYCLE = [1, 2, 3, 5, 8, 12]
const D_PSEUDO = [
  'dist[every router] = ∞; dist[src] = 0; pq = [(src, 0)]',
  'while pq is not empty',
  '  u = router in pq with the smallest distance',
  '  if u is already done: skip this old entry',
  '  mark u done   # its distance is now final',
  '  for each link u–v with latency w',
  '    if dist[u] + w < dist[v]',
  '      dist[v] = dist[u] + w; via[v] = u; pq.add(v)',
]

interface DFrame extends Frame { dist: number[]; prev: number[]; done: boolean[]; cur: number; edge: number; upd: boolean; pq: [number, number][]; final: boolean }

const ms = (d: number) => (d === Infinity ? '∞' : `${d}`)

function runDijkstra(src: number, weights: number[]): DFrame[] {
  const n = NODES.length
  const dist = new Array<number>(n).fill(Infinity)
  const prev = new Array<number>(n).fill(-1)
  const done = new Array<boolean>(n).fill(false)
  let pq: [number, number][] = [[src, 0]]
  dist[src] = 0
  const frames: DFrame[] = []
  const push = (line: number | undefined, note: string, cur = -1, edge = -1, upd = false, final = false) =>
    frames.push({ dist: [...dist], prev: [...prev], done: [...done], pq: pq.map((p) => [p[0], p[1]] as [number, number]), cur, edge, upd, final, line, note })
  push(1, `Start at router ${NODES[src]} with distance 0. Every other router starts at ∞, meaning "no route known yet".`)
  while (pq.length) {
    pq.sort((x, y) => x[1] - y[1] || x[0] - y[0])
    const [u, d] = pq.shift()!
    if (done[u]) { push(4, `Take ${NODES[u]} (${d} ms) from the queue, but ${NODES[u]} is already done with a shorter distance. Skip this old entry.`, u); continue }
    done[u] = true
    push(5, `Take ${NODES[u]} from the queue: it has the smallest distance, ${d} ms. No route can beat that now, so ${NODES[u]} is done.`, u)
    EDGES.forEach(([a, b], e) => {
      if (a !== u && b !== u) return
      const v = a === u ? b : a
      if (done[v]) return
      const w = weights[e], nd = d + w
      const how = u === src ? `${NODES[src]} to ${NODES[v]} directly` : `${NODES[src]} to ${NODES[v]} via ${NODES[u]}`
      if (nd < dist[v]) {
        const old = dist[v]
        dist[v] = nd; prev[v] = u; pq.push([v, nd])
        push(8, `${how} is ${d} + ${w} = ${nd} ms, better than ${ms(old)}. Update ${NODES[v]} and add it to the queue.`, u, e, true)
      } else {
        push(7, `${how} is ${d} + ${w} = ${nd} ms, not better than ${dist[v]}. Keep the old route.`, u, e, false)
      }
    })
  }
  push(undefined, `Done. The green links form the shortest-path tree: each router's fastest route back to ${NODES[src]}. Click a latency to change it and run again.`, -1, -1, false, true)
  return frames
}

export function DijkstraVisual() {
  const [src, setSrc] = useState(0)
  const [weights, setWeights] = useState(() => EDGES.map((e) => e[2]))
  const frames = useMemo(() => runDijkstra(src, weights), [src, weights])
  const s = useStepper(frames)
  const f = s.frame

  const bump = (e: number) => setWeights((w) => {
    const n = [...w]
    n[e] = WEIGHT_CYCLE.find((x) => x > w[e]) ?? WEIGHT_CYCLE[0]
    return n
  })
  const route = (v: number) => {
    if (f.dist[v] === Infinity) return '-'
    const p = [v]
    while (f.prev[p[0]] !== -1) p.unshift(f.prev[p[0]])
    return p.map((k) => NODES[k]).join('→')
  }

  return (
    <div className="va">
      <div className="va-bar-row">
        <div className="seg va-seg" role="group" aria-label="Source router">
          {NODES.map((nm, k) => <button key={nm} aria-pressed={src === k} onClick={() => setSrc(k)}>{nm}</button>)}
        </div>
        <button className="btn small" onClick={() => setWeights(EDGES.map((e) => e[2]))}>Reset latencies</button>
      </div>
      <p className="small muted va-hint">Pick the source router. Click a latency label to change it ({WEIGHT_CYCLE.join(', ')} ms) and watch the routes change.</p>

      <svg className="va-net" viewBox="0 0 650 360" role="group" aria-label={`Network of ${NODES.length} routers with weighted links. ${f.note}`}>
        {EDGES.map(([a, b], e) => {
          const tree = f.prev[b] === a || f.prev[a] === b
          const cls = ['va-e', tree ? (f.final ? 'final' : 'tree') : '', f.edge === e ? (f.upd ? 'relax upd' : 'relax') : ''].filter(Boolean).join(' ')
          return <line key={e} className={cls} x1={POS[a][0]} y1={POS[a][1]} x2={POS[b][0]} y2={POS[b][1]} />
        })}
        {EDGES.map(([a, b], e) => {
          const x = (POS[a][0] + POS[b][0]) / 2, y = (POS[a][1] + POS[b][1]) / 2
          return (
            <g key={e} className={`va-w ${f.edge === e ? 'on' : ''}`} role="button" tabIndex={0}
              aria-label={`Link ${NODES[a]}–${NODES[b]}, ${weights[e]} milliseconds. Activate to change.`}
              onClick={() => bump(e)}
              onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); bump(e) } }}>
              <rect x={x - 22} y={y - 14} width="44" height="28" rx="7" />
              <text x={x} y={y + 6} textAnchor="middle">{weights[e]}</text>
            </g>
          )
        })}
        {NODES.map((nm, k) => {
          const [x, y] = POS[k]
          const dy = y < 120 ? -38 : 50
          const cls = ['va-n', f.done[k] ? 'done' : '', f.cur === k ? 'cur' : '', src === k ? 'src' : ''].filter(Boolean).join(' ')
          return (
            <g key={nm} className={cls} role="button" tabIndex={0} aria-label={`Router ${nm}, distance ${ms(f.dist[k])}. Activate to make it the source.`}
              onClick={() => setSrc(k)} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setSrc(k) } }}>
              <circle cx={x} cy={y} r="26" />
              <text x={x} y={y + 7} textAnchor="middle" className="va-n-l">{nm}</text>
              <text x={x} y={y + dy} textAnchor="middle" className="va-n-d">{ms(f.dist[k])}{f.dist[k] !== Infinity ? ' ms' : ''}</text>
            </g>
          )
        })}
      </svg>

      <Controls s={s} />
      <Note>{f.note}</Note>
      <div className="va-split">
        <div>
          <div className="va-ds small">
            <b>Priority queue (smallest first)</b>
            <div className="va-chips">
              {f.pq.length === 0 && <span className="muted">empty</span>}
              {[...f.pq].sort((x, y) => x[1] - y[1] || x[0] - y[0]).map(([v, d], k) => (
                <span key={k} className={`va-chip ${f.done[v] ? 'stale' : ''}`}>{NODES[v]}: {d}</span>
              ))}
            </div>
          </div>
          <table className="va-table small">
            <thead><tr><th>Router</th><th>Distance</th><th>Via</th><th>Route</th></tr></thead>
            <tbody>
              {NODES.map((nm, k) => (
                <tr key={nm} className={f.cur === k ? 'on' : f.done[k] ? 'fin' : ''}>
                  <th>{nm}{f.done[k] ? ' ✓' : ''}</th>
                  <td>{ms(f.dist[k])}</td>
                  <td>{f.prev[k] === -1 ? '-' : NODES[f.prev[k]]}</td>
                  <td className="mono">{route(k)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pseudo lines={D_PSEUDO} active={f.line} />
      </div>
    </div>
  )
}
