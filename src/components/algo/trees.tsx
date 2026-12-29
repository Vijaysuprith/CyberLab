// Search trees UI: plain BST insert, AVL insert with balance factors and rotations, red-black insert with recolouring.
// Each insert is turned into frames up front (snapshots of the tree), then the shared stepper plays them.
import { useMemo, useState, type ReactElement } from 'react'
import { useStepper, Controls, Pseudo, Note } from './kit'
import { treeFrames, heightOf, LINES, type TreeMode, type Case, type Snap, type TFrame } from './treeModel'
import './trees.css'

/** x by in-order position, y by depth */
function layout(t: Snap | null) {
  const pos = new Map<number, { x: number; y: number }>()
  let i = 0
  let depth = 0
  const walk = (s: Snap | null, d: number) => {
    if (!s) return
    walk(s.l, d + 1)
    pos.set(s.k, { x: i++, y: d })
    depth = Math.max(depth, d)
    walk(s.r, d + 1)
  }
  walk(t, 0)
  return { pos, count: i, depth }
}

const bfOf = (s: Snap) => heightOf(s.l) - heightOf(s.r)

function TreeSvg({ fr, mode }: { fr: TFrame; mode: TreeMode }) {
  const { pos, count, depth } = layout(fr.tree)
  const W = 52, H = 66, R = 18
  const w = Math.max(count, 3) * W + 24, h = (depth + 1) * H + 20
  const edges: ReactElement[] = []
  const nodes: ReactElement[] = []
  const draw = (s: Snap | null) => {
    if (!s) return
    const p = pos.get(s.k)!
    const cx = p.x * W + W / 2 + 4, cy = p.y * H + 30
    for (const ch of [s.l, s.r]) {
      if (!ch) continue
      const q = pos.get(ch.k)!
      edges.push(<line key={`${s.k}-${ch.k}`} x1={cx} y1={cy} x2={q.x * W + W / 2 + 4} y2={q.y * H + 30} className={`tl-edge${fr.path.includes(s.k) && fr.path.includes(ch.k) ? ' on' : ''}`} />)
    }
    const cls = ['tl-node', mode === 'rb' ? (s.c === 'R' ? 'red' : 'black') : '', fr.path.includes(s.k) ? 'path' : '', fr.focus === s.k ? 'focus' : '', fr.bad === s.k ? 'bad' : ''].join(' ')
    const b = bfOf(s)
    nodes.push(
      <g key={s.k} className={cls}>
        <circle cx={cx} cy={cy} r={R} />
        <text x={cx} y={cy + 5} textAnchor="middle">{s.k}</text>
        {mode === 'avl' && <text className={`tl-bf${Math.abs(b) > 1 ? ' off' : ''}`} x={cx + R + 2} y={cy - R + 4}>{b > 0 ? `+${b}` : b}</text>}
      </g>,
    )
    draw(s.l); draw(s.r)
  }
  draw(fr.tree)
  const label = fr.tree ? `Tree with ${count} nodes, height ${depth + 1}` : 'Empty tree'
  return (
    <svg className="tl-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={label}>
      {edges}{nodes}
      {!fr.tree && <text x={w / 2} y={h / 2} textAnchor="middle" className="tl-empty">empty</text>}
    </svg>
  )
}

const PRESETS: Record<TreeMode, [string, string][]> = {
  bst: [['Mixed', '50 30 70 20 40 60 80'], ['Sorted (worst case)', '10 20 30 40 50 60 70'], ['Duplicates', '40 20 60 20 40']],
  avl: [['Sorted', '10 20 30 40 50 60 70'], ['LR case', '30 10 20'], ['RL case', '10 30 20'], ['Mixed', '50 20 80 10 30 25 27']],
  rb: [['Sorted', '10 20 30 40 50 60 70'], ['Recolour', '20 10 30 5'], ['Triangle', '30 10 20'], ['Mixed', '41 38 31 12 19 8']],
}

const parseKeys = (s: string) => s.split(/[\s,]+/).map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 999).slice(0, 15)

export function TreeLab({ mode }: { mode: TreeMode }) {
  const [text, setText] = useState(PRESETS[mode][0][1])
  const keys = useMemo(() => parseKeys(text), [text])
  const frames = useMemo(() => treeFrames(mode, keys), [mode, keys])
  const plainHeight = useMemo(() => heightOf(treeFrames('bst', keys).at(-1)!.tree), [keys])
  const st = useStepper(frames)
  const fr = st.frame
  const [guess, setGuess] = useState<Record<number, Case>>({})
  const random = () => {
    const pool = Array.from({ length: 60 }, (_, i) => i + 1)
    const pick: number[] = []
    while (pick.length < 9) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0])
    setText(pick.join(' ')); setGuess({})
  }
  const final = frames.at(-1)!.tree
  return (
    <div className="sb tl">
      <div className="sb-row">
        <label className="sb-field grow">Keys to insert, in order (up to 15)
          <input className="sb-in mono" value={text} spellCheck={false} onChange={(e) => { setText(e.target.value); setGuess({}) }} aria-label="Keys to insert" />
        </label>
        <div className="sb-chips" role="group" aria-label="Presets">
          {PRESETS[mode].map(([n, v]) => <button key={n} className="btn small" onClick={() => { setText(v); setGuess({}) }}>{n}</button>)}
          <button className="btn small" onClick={random}>Random</button>
        </div>
      </div>
      <Controls s={st}>
        {mode !== 'bst' && <span className="small tl-cmp">Height: <b>{heightOf(final)}</b> here vs <b>{plainHeight}</b> as a plain BST</span>}
      </Controls>
      <div className="tl-stage"><TreeSvg fr={fr} mode={mode} /></div>
      {fr.quiz && (
        <div className="tl-quiz panel" role="group" aria-label="Which case is this?">
          <b className="small">Your turn: which case is this at {fr.quiz.node}?</b>
          <div className="sb-chips">
            {(['LL', 'RR', 'LR', 'RL'] as Case[]).map((c) => (
              <button key={c} className={`btn small${guess[st.i] === c ? (c === fr.quiz!.answer ? ' tl-right' : ' tl-wrong') : ''}`} onClick={() => setGuess({ ...guess, [st.i]: c })}>{c}</button>
            ))}
          </div>
          {guess[st.i] && <span className="small" aria-live="polite">{guess[st.i] === fr.quiz.answer ? 'Right. Step forward to watch the fix.' : `Not quite: follow the new key's path down from ${fr.quiz.node}. Two steps, each left or right.`}</span>}
        </div>
      )}
      <Note>{fr.note}</Note>
      <Pseudo lines={LINES[mode]} active={fr.line} />
      {mode === 'avl' && <p className="small muted">The small number beside each node is its balance factor: height of the left subtree minus height of the right. AVL keeps it at −1, 0 or +1.</p>}
      {mode === 'rb' && <p className="small muted">Rules: every node is red or black; the root is black; empty spots count as black; a red node never has a red child; every path down to an empty spot passes the same number of black nodes.</p>}
    </div>
  )
}

export const BstLab = () => <TreeLab mode="bst" />
export const AvlLab = () => <TreeLab mode="avl" />
export const RbLab = () => <TreeLab mode="rb" />
