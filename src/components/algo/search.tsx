// Binary search visualiser plus a "guess my number" game.
import { useMemo, useState } from 'react'
import { Controls, Note, Pseudo, useStepper, type Frame } from './kit'
import './setA.css'

interface BsFrame extends Frame { lo: number; hi: number; mid?: number; found?: number; checks: number }

const PSEUDO = [
  'lo = 0; hi = n - 1',
  'while lo <= hi',
  '  mid = (lo + hi) // 2',
  '  if a[mid] == target: return mid',
  '  if a[mid] < target: lo = mid + 1   # drop left half',
  '  else: hi = mid - 1                 # drop right half',
  'return "not found"',
]

function sortedArray(n: number) {
  const set = new Set<number>()
  while (set.size < n) set.add(1 + Math.floor(Math.random() * 99))
  return [...set].sort((x, y) => x - y)
}

function recordSearch(a: number[], t: number): BsFrame[] {
  const frames: BsFrame[] = []
  let lo = 0, hi = a.length - 1, checks = 0
  frames.push({ lo, hi, checks, line: 1, note: `Look for ${t}. lo = 0 and hi = ${hi}: at the start, the target could be anywhere.` })
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    checks++
    frames.push({ lo, hi, mid, checks, line: 3, note: `mid = (${lo} + ${hi}) // 2 = ${mid}. Check the middle box: a[${mid}] = ${a[mid]}.` })
    if (a[mid] === t) {
      frames.push({ lo, hi, mid, found: mid, checks, line: 4, note: `${a[mid]} is the target! Found at index ${mid} after only ${checks} check${checks > 1 ? 's' : ''}.` })
      return frames
    }
    if (a[mid] < t) {
      frames.push({ lo: mid + 1, hi, mid, checks, line: 5, note: `${a[mid]} < ${t}, and the array is sorted, so ${t} can only be to the right. Throw away indices ${lo}-${mid}: lo = ${mid + 1}.` })
      lo = mid + 1
    } else {
      frames.push({ lo, hi: mid - 1, mid, checks, line: 6, note: `${a[mid]} > ${t}, so ${t} can only be to the left. Throw away indices ${mid}-${hi}: hi = ${mid - 1}.` })
      hi = mid - 1
    }
  }
  frames.push({ lo, hi, checks, line: 7, note: `lo (${lo}) has passed hi (${hi}): nothing is left to check, so ${t} is not in the array. That took ${checks} checks.` })
  return frames
}

function SearchMode() {
  const [a, setA] = useState(() => sortedArray(21))
  const [target, setTarget] = useState(() => a[13])
  const frames = useMemo(() => recordSearch(a, target), [a, target])
  const s = useStepper(frames)
  const f = s.frame
  const idx = a.indexOf(target)
  const linear = idx >= 0 ? idx + 1 : a.length

  const missing = () => {
    const opts = Array.from({ length: 99 }, (_, k) => k + 1).filter((v) => !a.includes(v))
    setTarget(opts[Math.floor(Math.random() * opts.length)])
  }

  return (
    <>
      <div className="va-row">
        <label className="va-field">Target
          <input type="number" min={1} max={99} value={target} onChange={(e) => setTarget(Number(e.target.value) || 0)} />
        </label>
        <button className="btn small" onClick={missing}>Pick a missing number</button>
        <button className="btn small" onClick={() => { const n = 16 + Math.floor(Math.random() * 16); const b = sortedArray(n); setA(b); setTarget(b[Math.floor(Math.random() * n)]) }}>New array</button>
        <span className="muted small">or tap a box to search for it</span>
      </div>
      <div className="va-boxes" aria-label={`Sorted array of ${a.length} numbers`}>
        {a.map((v, k) => {
          const gone = k < f.lo || k > f.hi
          const cls = ['va-box', gone && f.found === undefined ? 'gone' : '', f.mid === k ? 'mid' : '', f.found === k ? 'found' : '', v === target ? 'target' : ''].filter(Boolean).join(' ')
          return (
            <button key={k} className={cls} onClick={() => setTarget(v)} aria-label={`index ${k}, value ${v}${gone ? ', ruled out' : ''}`}>
              <span className="va-box-v">{v}</span>
              <span className="va-box-i">{k}</span>
              <span className="va-ptrs">
                {k === f.lo && f.lo <= f.hi && <em className="lo">lo</em>}
                {k === f.mid && <em className="mid">mid</em>}
                {k === f.hi && f.lo <= f.hi && <em className="hi">hi</em>}
              </span>
            </button>
          )
        })}
      </div>
      <Controls s={s}>
        <span className="va-count"><b>{f.checks}</b> checks</span>
        <span className="va-count muted">linear search: {linear}</span>
      </Controls>
      <Note>{f.note}</Note>
      <div className="va-split">
        <Pseudo lines={PSEUDO} active={f.line} />
        <div className="va-side small">
          <p>Each check throws away half of what is left. With {a.length} boxes, binary search needs at most <b>{Math.floor(Math.log2(a.length)) + 1}</b> checks. A linear scan from the left would need {linear} for this target.</p>
        </div>
      </div>
    </>
  )
}

/** The guesses binary search makes for a secret in 1..100. */
function botGuesses(secret: number) {
  const out: number[] = []
  let lo = 1, hi = 100
  while (lo <= hi) {
    const m = (lo + hi) >> 1
    out.push(m)
    if (m === secret) break
    if (m < secret) lo = m + 1; else hi = m - 1
  }
  return out
}

function GuessGame() {
  const [secret, setSecret] = useState(() => 1 + Math.floor(Math.random() * 100))
  const [guesses, setGuesses] = useState<number[]>([])
  const [text, setText] = useState('')
  const won = guesses.at(-1) === secret
  let lo = 1, hi = 100
  for (const g of guesses) { if (g < secret) lo = Math.max(lo, g + 1); else if (g > secret) hi = Math.min(hi, g - 1) }
  const bot = botGuesses(secret)

  const guess = () => {
    const g = Math.round(Number(text))
    if (!g || g < 1 || g > 100 || won) return
    setGuesses([...guesses, g]); setText('')
  }
  const reset = () => { setSecret(1 + Math.floor(Math.random() * 100)); setGuesses([]); setText('') }

  return (
    <div className="va-game">
      <p>I am thinking of a whole number from <b>1 to 100</b>. Guess it, and I will tell you if my number is higher or lower.</p>
      <form className="va-row" onSubmit={(e) => { e.preventDefault(); guess() }}>
        <label className="va-field">Your guess
          <input type="number" min={1} max={100} value={text} onChange={(e) => setText(e.target.value)} disabled={won} inputMode="numeric" />
        </label>
        <button className="btn small primary" type="submit" disabled={won}>Guess</button>
        <button className="btn small" type="button" onClick={reset}>New number</button>
        <span className="va-count"><b>{guesses.length}</b> guesses</span>
      </form>
      <div className="va-range" aria-label={`My number is between ${lo} and ${hi}`}>
        <span style={{ left: `${lo - 1}%`, width: `${hi - lo + 1}%` }} />
      </div>
      <div className="va-range-l small muted"><span>1</span><span>still possible: {lo}-{hi}</span><span>100</span></div>
      <ol className="va-guesses">
        {guesses.map((g, k) => (
          <li key={k} className={g === secret ? 'win' : ''}>
            {g} <span>{g === secret ? 'correct!' : g < secret ? 'higher ↑' : 'lower ↓'}</span>
          </li>
        ))}
      </ol>
      {won && (
        <div className="va-win">
          <p><b>You got it in {guesses.length} guess{guesses.length > 1 ? 'es' : ''}.</b> {guesses.length <= 7 ? 'Nice, that is binary-search speed.' : 'Binary search would have been faster.'}</p>
          <p>Binary search always guesses the middle of what is still possible: for {secret} it would guess <span className="mono">{bot.join(' → ')}</span> ({bot.length} guess{bot.length > 1 ? 'es' : ''}).
            It never needs more than <b>7</b>, because each guess at least halves what is left: 100 → 50 → 25 → 12 → 6 → 3 → 1 possible numbers, and 2<sup>7</sup> = 128 ≥ 100.</p>
        </div>
      )}
    </div>
  )
}

export function BinarySearchVisual() {
  const [mode, setMode] = useState<'watch' | 'game'>('watch')
  return (
    <div className="va">
      <div className="seg va-seg" role="group" aria-label="Mode">
        <button aria-pressed={mode === 'watch'} onClick={() => setMode('watch')}>Watch it search</button>
        <button aria-pressed={mode === 'game'} onClick={() => setMode('game')}>Guess my number</button>
      </div>
      {mode === 'watch' ? <SearchMode /> : <GuessGame />}
    </div>
  )
}
