// Frames for the search-tree visualisers (pure logic, no React): plain BST insert, AVL insert with balance
// factors and rotations, red-black insert with recolouring. Each frame is a snapshot of the whole tree.
import type { Frame } from './kit'

export type TreeMode = 'bst' | 'avl' | 'rb'
export type Case = 'LL' | 'RR' | 'LR' | 'RL'

/** a frozen copy of the tree for one frame */
export interface Snap { k: number; l: Snap | null; r: Snap | null; h: number; c: 'R' | 'B' }

export interface TFrame extends Frame {
  tree: Snap | null
  path: number[] // keys on the search path, highlighted
  focus?: number // the node the note talks about
  bad?: number // an unbalanced node or a red-red violation
  quiz?: { node: number; answer: Case } // AVL: ask which case this is before showing the fix
}

class N {
  l: N | null = null
  r: N | null = null
  p: N | null = null
  h = 1
  c: 'R' | 'B' = 'R'
  k: number
  constructor(k: number) { this.k = k }
}

const snap = (n: N | null): Snap | null => (n ? { k: n.k, l: snap(n.l), r: snap(n.r), h: n.h, c: n.c } : null)
const ht = (n: N | null) => (n ? n.h : 0)
const fix = (n: N) => { n.h = 1 + Math.max(ht(n.l), ht(n.r)) }
const bf = (n: N | null) => (n ? ht(n.l) - ht(n.r) : 0)
export const heightOf = (s: Snap | null): number => (s ? 1 + Math.max(heightOf(s.l), heightOf(s.r)) : 0)

export const LINES: Record<TreeMode, string[]> = {
  bst: [
    'insert(node, key):',
    '  if node is empty: return a new node(key)',
    '  if key < node.key: node.left = insert(node.left, key)',
    '  elif key > node.key: node.right = insert(node.right, key)',
    '  return node   # duplicates are ignored',
  ],
  avl: [
    'insert(node, key):  # plain BST insert first',
    '  ... go left or right, attach a new leaf',
    '  node.height = 1 + max(height(left), height(right))',
    '  bf = height(left) - height(right)',
    '  if bf > 1 and key < node.left.key:  rotate_right(node)            # LL',
    '  if bf < -1 and key > node.right.key: rotate_left(node)            # RR',
    '  if bf > 1 and key > node.left.key:  rotate_left(left), rotate_right(node)   # LR',
    '  if bf < -1 and key < node.right.key: rotate_right(right), rotate_left(node) # RL',
  ],
  rb: [
    'insert key as a RED leaf (plain BST insert)',
    'while parent is RED:',
    '  if uncle is RED: parent, uncle = BLACK; grandparent = RED; move up',
    '  else if node, parent, grandparent bend (triangle): rotate at parent',
    '  else (straight line): recolour parent BLACK, grandparent RED,',
    '       rotate at grandparent',
    'root = BLACK',
  ],
}

/** BST and AVL: recursive insert that records frames */
function bstAvlFrames(keys: number[], avl: boolean): TFrame[] {
  let root: N | null = null
  const f: TFrame[] = [{ tree: null, path: [], line: 1, note: `Empty tree. We will insert ${keys.join(', ')} one at a time.` }]
  const push = (fr: Omit<TFrame, 'tree'>) => f.push({ ...fr, tree: snap(root) })

  const rotR = (y: N) => { const x = y.l!; y.l = x.r; x.r = y; fix(y); fix(x); return x }
  const rotL = (x: N) => { const y = x.r!; x.r = y.l; y.l = x; fix(x); fix(y); return y }

  for (const key of keys) {
    const path: number[] = []
    // walk down first so the frames show each comparison
    let cur = root
    let dup = false
    while (cur) {
      path.push(cur.k)
      if (key === cur.k) { dup = true; break }
      push({ path: [...path], focus: cur.k, line: key < cur.k ? 3 : 4, note: `${key} ${key < cur.k ? '<' : '>'} ${cur.k}, so go ${key < cur.k ? 'left' : 'right'}.` })
      cur = key < cur.k ? cur.l : cur.r
    }
    if (dup) { push({ path, focus: key, line: 5, note: `${key} is already in the tree. A set keeps one copy, so nothing changes.` }); continue }

    // now do the real insert, recursively, rebalancing on the way back up
    const ins = (n: N | null): N => {
      if (!n) return new N(key)
      if (key < n.k) n.l = ins(n.l)
      else n.r = ins(n.r)
      if (!avl) return n
      fix(n)
      const b = bf(n)
      if (Math.abs(b) <= 1) return n
      const c: Case = b > 1 ? (key < n.l!.k ? 'LL' : 'LR') : (key > n.r!.k ? 'RR' : 'RL')
      pending.push({ n, c })
      return n
    }
    const pending: { n: N; c: Case }[] = []
    root = ins(root)
    push({ path: [...path, key], focus: key, line: 2, note: path.length ? `Empty spot found: ${key} becomes a new leaf under ${path[path.length - 1]}.` : `${key} becomes the root.` })

    if (!avl) continue
    // AVL: walk back up the path showing heights and balance factors, fix the lowest unbalanced node
    const up = [...path].reverse()
    for (const k of up) {
      const node = find(root, k)!
      const b = bf(node)
      if (Math.abs(b) <= 1) {
        push({ path: [...path, key], focus: k, line: 4, note: `Back at ${k}: height(left) ${ht(node.l)} − height(right) ${ht(node.r)} = balance factor ${b > 0 ? '+' : ''}${b}. That is within −1..+1, so ${k} is fine.` })
        continue
      }
      const c = pending[0].c
      push({ path: [...path, key], focus: k, bad: k, line: 4, quiz: { node: k, answer: c },
        note: `Back at ${k}: balance factor ${b > 0 ? '+' : ''}${b}. That is outside −1..+1, so ${k} is unbalanced. Follow the new key ${key} down from ${k}: which way did it go, twice? Pick the case below, then step forward.` })
      const parent = parentOf(root, k)
      let sub: N
      if (c === 'LL') sub = rotR(node)
      else if (c === 'RR') sub = rotL(node)
      else if (c === 'LR') {
        node.l = rotL(node.l!)
        root = attach(root, parent, node, node)
        push({ path: [], focus: node.l.k, line: 7, note: `${key} went left then right from ${k}: the LR case. Step 1: rotate left at ${node.l.l!.k}. Now the bend is straight, an LL shape.` })
        sub = rotR(node)
      } else {
        node.r = rotR(node.r!)
        push({ path: [], focus: node.r.k, line: 8, note: `${key} went right then left from ${k}: the RL case. Step 1: rotate right at ${node.r.r!.k}. Now the bend is straight, an RR shape.` })
        sub = rotL(node)
      }
      root = attach(root, parent, node, sub)
      if (parent) refreshUp(root, parent.k)
      const line = { LL: 5, RR: 6, LR: 7, RL: 8 }[c]
      push({ path: [], focus: sub.k, line, note: `${c} case (${key} went ${c[0] === 'L' ? 'left' : 'right'} then ${c[1] === 'L' ? 'left' : 'right'} from ${k}). Rotate ${c === 'LL' || c === 'LR' ? 'right' : 'left'} at ${k}: ${sub.k} moves up and ${k} becomes its ${c === 'LL' || c === 'LR' ? 'right' : 'left'} child. Every balance factor is back within −1..+1, and the in-order order never changed.` })
      break
    }
  }
  f.push({ tree: snap(root), path: [], line: 1, note: `Done. ${keys.length} keys, height ${ht(root)}.` })
  return f
}

const find = (n: N | null, k: number): N | null => (!n ? null : k === n.k ? n : find(k < n.k ? n.l : n.r, k))
const parentOf = (root: N | null, k: number): N | null => {
  let p: N | null = null
  let c = root
  while (c && c.k !== k) { p = c; c = k < c.k ? c.l : c.r }
  return p
}
function attach(root: N | null, parent: N | null, old: N, sub: N): N {
  if (!parent) return sub
  if (parent.l === old) parent.l = sub
  else if (parent.r === old) parent.r = sub
  return root!
}
function refreshUp(root: N | null, k: number) {
  const path: N[] = []
  let c = root
  while (c) { path.push(c); if (c.k === k) break; c = k < c.k ? c.l : c.r }
  for (let i = path.length - 1; i >= 0; i--) fix(path[i])
}

/** red-black insert, CLRS style with parent pointers */
function rbFrames(keys: number[]): TFrame[] {
  let root: N | null = null
  const f: TFrame[] = [{ tree: null, path: [], line: 1, note: `Empty tree. We will insert ${keys.join(', ')} one at a time. New nodes start RED.` }]
  const push = (fr: Omit<TFrame, 'tree'>) => f.push({ ...fr, tree: snap(root) })
  const rotL = (x: N) => {
    const y = x.r!; x.r = y.l; if (y.l) y.l.p = x
    y.p = x.p
    if (!x.p) root = y; else if (x === x.p.l) x.p.l = y; else x.p.r = y
    y.l = x; x.p = y
  }
  const rotR = (x: N) => {
    const y = x.l!; x.l = y.r; if (y.r) y.r.p = x
    y.p = x.p
    if (!x.p) root = y; else if (x === x.p.r) x.p.r = y; else x.p.l = y
    y.r = x; x.p = y
  }
  for (const key of keys) {
    const path: number[] = []
    let parent: N | null = null
    let cur = root
    let dup = false
    while (cur) {
      path.push(cur.k)
      if (key === cur.k) { dup = true; break }
      push({ path: [...path], focus: cur.k, line: 1, note: `${key} ${key < cur.k ? '<' : '>'} ${cur.k}, so go ${key < cur.k ? 'left' : 'right'}.` })
      parent = cur
      cur = key < cur.k ? cur.l : cur.r
    }
    if (dup) { push({ path, focus: key, line: 1, note: `${key} is already in the tree, so nothing changes.` }); continue }
    let z = new N(key)
    z.p = parent
    if (!parent) root = z
    else if (key < parent.k) parent.l = z
    else parent.r = z
    push({ path: [...path, key], focus: key, line: 1, note: parent ? `${key} goes in as a RED leaf under ${parent.k}.` : `${key} goes in as a RED root.` })

    while (z.p && z.p.c === 'R') {
      const p = z.p
      const g = p.p! // a red parent is never the root, so the grandparent exists
      const left = p === g.l
      const u = left ? g.r : g.l
      push({ path: [], focus: z.k, bad: p.k, line: 2, note: `${z.k} and its parent ${p.k} are both RED: a red node may not have a red child. Look at the uncle${u ? ` (${u.k}, ${u.c === 'R' ? 'RED' : 'BLACK'})` : ' (empty, which counts as BLACK)'}.` })
      if (u && u.c === 'R') {
        p.c = 'B'; u.c = 'B'; g.c = 'R'
        push({ path: [], focus: g.k, line: 3, note: `Uncle is RED: recolour. ${p.k} and ${u.k} turn BLACK, ${g.k} turns RED. Black counts on every path stay equal. Now check ${g.k} against its own parent.` })
        z = g
        continue
      }
      if (left ? z === p.r : z === p.l) {
        z = p
        if (left) rotL(z); else rotR(z)
        push({ path: [], focus: z.p!.k, line: 4, note: `${z.p!.k}, ${z.k} and ${g.k} bend like a triangle. Rotate ${left ? 'left' : 'right'} at ${z.k} to straighten them into a line.` })
      }
      const pp = z.p!
      pp.c = 'B'; g.c = 'R'
      if (left) rotR(g); else rotL(g)
      push({ path: [], focus: pp.k, line: 5, note: `Straight line: ${pp.k} turns BLACK, ${g.k} turns RED, then rotate ${left ? 'right' : 'left'} at ${g.k}. ${pp.k} is now on top of ${g.k}, and the red-red problem is gone.` })
    }
    if (root!.c === 'R') { root!.c = 'B'; push({ path: [], focus: root!.k, line: 7, note: `The root must be BLACK, so ${root!.k} turns BLACK. This adds one black node to every path at once, so they stay equal.` }) }
  }
  f.push({ tree: snap(root), path: [], line: 7, note: `Done. ${keys.length} keys, height ${heightOf(snap(root))}. Every path from the root to an empty spot has the same number of BLACK nodes.` })
  return f
}

export function treeFrames(mode: TreeMode, keys: number[]): TFrame[] {
  return mode === 'rb' ? rbFrames(keys) : bstAvlFrames(keys, mode === 'avl')
}

