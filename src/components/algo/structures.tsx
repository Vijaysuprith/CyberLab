// Stacks & queues: bracket matching with a drawn stack, plus a stack-vs-queue toy.
import { useMemo, useState } from 'react'
import { useStepper, Controls, Pseudo, Note, type Frame } from './kit'
import './setB.css'

const OPEN: Record<string, string> = { '(': ')', '[': ']', '{': '}' }
const CLOSE: Record<string, string> = { ')': '(', ']': '[', '}': '{' }

interface BFrame extends Frame {
  at: number // index being scanned, -1 before start, s.length at end
  stack: { ch: string; idx: number }[]
  status: 'run' | 'ok' | 'fail'
  act?: 'push' | 'pop' | 'bad' | 'skip'
}

const LINES = [
  'stack = []',
  'for each char c in s:',
  '  if c is an opener ( [ {: push c',
  '  else if c is a closer ) ] }:',
  '    if stack is empty or top does not match c: return False',
  '    pop the top',
  'return stack is empty',
]

function bracketFrames(s: string): BFrame[] {
  const f: BFrame[] = [{ at: -1, stack: [], status: 'run', line: 1, note: `Start with an empty stack. We will read "${s}" one character at a time.` }]
  const st: { ch: string; idx: number }[] = []
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (OPEN[c]) {
      st.push({ ch: c, idx: i })
      f.push({ at: i, stack: [...st], status: 'run', act: 'push', line: 3, note: `'${c}' opens a group, so push it. The stack now remembers ${st.length} unclosed opener${st.length > 1 ? 's' : ''}; the newest is on top.` })
    } else if (CLOSE[c]) {
      const top = st[st.length - 1]
      if (!top) {
        f.push({ at: i, stack: [], status: 'fail', act: 'bad', line: 5, note: `'${c}' is a closer, but the stack is empty: nothing is open for it to close. Not balanced.` })
        return f
      }
      if (top.ch !== CLOSE[c]) {
        f.push({ at: i, stack: [...st], status: 'fail', act: 'bad', line: 5, note: `'${c}' must close the most recent opener, but the top of the stack is '${top.ch}' (wants '${OPEN[top.ch]}'). Wrong order, so not balanced.` })
        return f
      }
      st.pop()
      f.push({ at: i, stack: [...st], status: 'run', act: 'pop', line: 6, note: `'${c}' matches the top '${top.ch}' (from position ${top.idx + 1}), so pop it. That pair is closed.` })
    } else {
      f.push({ at: i, stack: [...st], status: 'run', act: 'skip', line: 2, note: `'${c}' is not a bracket, so skip it.` })
    }
  }
  if (st.length) f.push({ at: s.length, stack: [...st], status: 'fail', line: 7, note: `End of the string, but ${st.length} opener${st.length > 1 ? 's are' : ' is'} still on the stack (${st.map((x) => x.ch).join(' ')}). Something was never closed: not balanced.` })
  else f.push({ at: s.length, stack: [], status: 'ok', line: 7, note: 'End of the string and the stack is empty: every opener was closed in the right order. Balanced!' })
  return f
}

const PRESETS: [string, string][] = [['Valid', '{[()()]}'], ['Wrong order', '([)]'], ['Unclosed', '{[(())]'], ['Extra closer', '())']]

export function StackBrackets() {
  const [s, setS] = useState('{[()()]}')
  const frames = useMemo(() => bracketFrames(s), [s])
  const st = useStepper(frames)
  const fr = st.frame
  return (
    <div className="sb">
      <div className="sb-row">
        <label className="sb-field">Bracket string
          <input className="sb-in mono" value={s} maxLength={24} spellCheck={false} onChange={(e) => setS(e.target.value.slice(0, 24))} aria-label="Bracket string to check" />
        </label>
        <div className="sb-chips" role="group" aria-label="Presets">
          {PRESETS.map(([n, v]) => <button key={n} className="btn small" onClick={() => setS(v)}>{n}</button>)}
        </div>
      </div>
      <Controls s={st} />
      <div className="sb-split">
        <div>
          <div className="sb-chars" aria-label="Characters">
            {s.split('').map((c, i) => {
              const cls = i === fr.at ? (fr.status === 'fail' ? 'bad' : 'cur') : i < fr.at ? 'done' : ''
              return <span key={i} className={`sb-ch ${cls}`}>{c}</span>
            })}
            {s.length === 0 && <span className="muted small">Type some brackets.</span>}
          </div>
          <div className={`sb-verdict ${fr.status}`} role="status">
            {fr.status === 'ok' ? 'Balanced' : fr.status === 'fail' ? 'Not balanced' : 'Scanning…'}
          </div>
          <Pseudo lines={LINES} active={fr.line} />
        </div>
        <div className="sb-stackwrap">
          <div className="sb-stack" aria-label={`Stack, ${fr.stack.length} items, top is ${fr.stack.at(-1)?.ch ?? 'nothing'}`}>
            {fr.stack.map((x, k) => (
              <div key={`${x.idx}`} className={`sb-plate${k === fr.stack.length - 1 ? ' top' : ''}${k === fr.stack.length - 1 && fr.act === 'bad' ? ' bad' : ''}`}>
                <b className="mono">{x.ch}</b><span className="small muted">pos {x.idx + 1}</span>
              </div>
            )).reverse()}
            {fr.stack.length === 0 && <div className="sb-empty small muted">empty</div>}
          </div>
          <div className="small muted sb-cap">stack (top is up)</div>
        </div>
      </div>
      <Note>{fr.note}</Note>
      <StackVsQueue />
    </div>
  )
}

const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

function StackVsQueue() {
  const [mode, setMode] = useState<'stack' | 'queue'>('stack')
  const [items, setItems] = useState<string[]>(['A', 'B', 'C'])
  const [next, setNext] = useState(3)
  const [msg, setMsg] = useState('Add and remove items to compare. Same items, different exit door.')
  const add = () => {
    const n = NAMES[next % 26]
    setItems((x) => (x.length >= 8 ? x : [...x, n]))
    if (items.length < 8) { setNext(next + 1); setMsg(`${mode === 'stack' ? 'Pushed' : 'Enqueued'} ${n}: it joins at the ${mode === 'stack' ? 'top' : 'back'}.`) } else setMsg('Full (8 items) for this demo. Remove one first.')
  }
  const remove = () => {
    if (!items.length) { setMsg('Empty: nothing to remove.'); return }
    if (mode === 'stack') { setMsg(`Popped ${items.at(-1)}: the LAST one in comes out FIRST (LIFO).`); setItems(items.slice(0, -1)) }
    else { setMsg(`Dequeued ${items[0]}: the FIRST one in comes out FIRST (FIFO).`); setItems(items.slice(1)) }
  }
  return (
    <div className="sb-svq panel">
      <div className="sb-row">
        <h3>Stack vs queue</h3>
        <div className="seg" role="group" aria-label="Structure">
          <button aria-pressed={mode === 'stack'} onClick={() => { setMode('stack'); setMsg('Stack: in and out through the same end (the top).') }}>Stack (LIFO)</button>
          <button aria-pressed={mode === 'queue'} onClick={() => { setMode('queue'); setMsg('Queue: in at the back, out at the front, like a line at a shop.') }}>Queue (FIFO)</button>
        </div>
      </div>
      <div className={`sb-lane ${mode}`} aria-label={`${mode} contents: ${items.join(', ') || 'empty'}`}>
        <span className="sb-door small">{mode === 'stack' ? 'bottom' : 'front: out ←'}</span>
        <div className="sb-items">
          {items.map((x, k) => (
            <span key={x + k} className={`sb-item${(mode === 'stack' ? k === items.length - 1 : k === 0) ? ' next' : ''}`}>{x}</span>
          ))}
          {!items.length && <span className="muted small">empty</span>}
        </div>
        <span className="sb-door small">{mode === 'stack' ? '⇄ top: in & out' : '← in: back'}</span>
      </div>
      <div className="sb-chips">
        <button className="btn small primary" onClick={add}>{mode === 'stack' ? 'Push' : 'Enqueue'}</button>
        <button className="btn small" onClick={remove}>{mode === 'stack' ? 'Pop' : 'Dequeue'}</button>
      </div>
      <p className="small muted sb-msg" aria-live="polite">{msg} The highlighted item leaves next.</p>
    </div>
  )
}
