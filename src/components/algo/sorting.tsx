// Sorting visualiser: bubble, insertion, selection, merge and quick sort on a bar chart.
import { useMemo, useState } from 'react'
import { Controls, Note, Pseudo, randomArray, useStepper, type Frame } from './kit'
import './setA.css'

type Alg = 'bubble' | 'insertion' | 'selection' | 'merge' | 'quick'

interface SortFrame extends Frame {
  arr: number[]
  sorted: boolean[]
  cmp: number[] // indices being compared
  act: number[] // indices being swapped / written
  range?: [number, number] // the part of the array being worked on
  pivot?: number
  comps: number
  writes: number
}

const NAMES: Record<Alg, string> = { bubble: 'Bubble', insertion: 'Insertion', selection: 'Selection', merge: 'Merge', quick: 'Quick' }
const WRITE_LABEL: Record<Alg, string> = { bubble: 'swaps', insertion: 'shifts', selection: 'swaps', merge: 'writes', quick: 'swaps' }
const BIG_O: Record<Alg, string> = {
  bubble: 'O(n²) time, O(1) extra space. O(n) on an already sorted array thanks to the early stop.',
  insertion: 'O(n²) time in the worst case, O(n) when the array is nearly sorted, O(1) extra space.',
  selection: 'Always O(n²) comparisons, but at most n - 1 swaps. O(1) extra space.',
  merge: 'O(n log n) time every time, O(n) extra space for the merging.',
  quick: 'O(n log n) on average, O(n²) in the worst case (bad pivots), O(log n) stack space.',
}

const PSEUDO: Record<Alg, string[]> = {
  bubble: [
    'repeat for pass i = 0, 1, 2, ...',
    '  for j from 0 to n-2-i',
    '    if a[j] > a[j+1]',
    '      swap a[j] and a[j+1]',
    '  a[n-1-i] is now in its final place',
    '  if no swaps this pass: stop',
  ],
  insertion: [
    'for i from 1 to n-1',
    '  key = a[i]; j = i',
    '  while j > 0 and a[j-1] > key',
    '    shift a[j-1] right; j = j - 1',
    '  a[j] = key   # first i+1 values in order',
  ],
  selection: [
    'for i from 0 to n-2',
    '  min = i',
    '  for j from i+1 to n-1',
    '    if a[j] < a[min]: min = j',
    '  swap a[i] and a[min]   # a[i] is final',
  ],
  merge: [
    'mergeSort(lo, hi):',
    '  if lo >= hi: return   # one value is sorted',
    '  mid = (lo + hi) // 2',
    '  mergeSort(lo, mid); mergeSort(mid+1, hi)',
    '  merge: compare the front of each half',
    '    write the smaller one into the next slot',
    '  copy any leftovers',
  ],
  quick: [
    'quickSort(lo, hi):',
    '  if lo >= hi: return',
    '  pivot = a[hi]; i = lo',
    '  for j from lo to hi-1',
    '    if a[j] < pivot: swap a[i], a[j]; i = i + 1',
    '  swap a[i] and a[hi]   # pivot is final',
    '  quickSort(lo, i-1); quickSort(i+1, hi)',
  ],
}

function recordSort(alg: Alg, input: number[]): SortFrame[] {
  const a = [...input]
  const n = a.length
  const sorted: boolean[] = new Array(n).fill(false)
  const frames: SortFrame[] = []
  let comps = 0, writes = 0
  const push = (line: number | undefined, note: string, o: { cmp?: number[]; act?: number[]; range?: [number, number]; pivot?: number } = {}) =>
    frames.push({ arr: [...a], sorted: [...sorted], cmp: o.cmp ?? [], act: o.act ?? [], range: o.range, pivot: o.pivot, comps, writes, line, note })
  const swap = (i: number, j: number) => { [a[i], a[j]] = [a[j], a[i]]; writes++ }

  push(undefined, `${NAMES[alg]} sort on ${n} values. Press Play or step forward to watch it work.`)

  if (alg === 'bubble') {
    for (let i = 0; i < n - 1; i++) {
      let swapped = false
      for (let j = 0; j < n - 1 - i; j++) {
        comps++
        const x = a[j], y = a[j + 1]
        if (x > y) {
          push(3, `Compare ${x} and ${y}: ${x} is bigger, so swap them.`, { cmp: [j, j + 1] })
          swap(j, j + 1); swapped = true
          push(4, `Swapped: ${y} now comes before ${x}.`, { act: [j, j + 1] })
        } else {
          push(3, `Compare ${x} and ${y}: already in order, leave them.`, { cmp: [j, j + 1] })
        }
      }
      sorted[n - 1 - i] = true
      push(5, `End of pass ${i + 1}: the biggest remaining value, ${a[n - 1 - i]}, has bubbled to the end.`)
      if (!swapped) {
        sorted.fill(true)
        push(6, 'No swaps in a whole pass, so everything is already in order. Stop early.')
        break
      }
    }
  } else if (alg === 'insertion') {
    for (let i = 1; i < n; i++) {
      const key = a[i]
      let j = i
      push(2, `Pick up ${key}. Everything to its left is already in order; find where ${key} belongs.`, { act: [i] })
      while (j > 0) {
        comps++
        const left = a[j - 1]
        if (left > key) {
          push(3, `Compare ${left} and ${key}: ${left} is bigger, so ${left} shifts right.`, { cmp: [j - 1, j] })
          swap(j - 1, j); j--
          push(4, `${key} moves one place left.`, { act: [j, j + 1] })
        } else {
          push(3, `Compare ${left} and ${key}: ${left} is not bigger, so ${key} stops here.`, { cmp: [j - 1, j] })
          break
        }
      }
      push(5, `${key} is in place. The first ${i + 1} values are now in order.`, { act: [j] })
    }
    sorted.fill(true)
  } else if (alg === 'selection') {
    for (let i = 0; i < n - 1; i++) {
      let min = i
      push(2, `Position ${i}: assume ${a[i]} is the smallest of the unsorted part.`, { act: [i] })
      for (let j = i + 1; j < n; j++) {
        comps++
        const better = a[j] < a[min]
        push(4, `Compare ${a[j]} with the smallest so far, ${a[min]}: ${better ? `${a[j]} is smaller, remember it` : 'not smaller'}.`, { cmp: [j, min] })
        if (better) min = j
      }
      if (min !== i) {
        const v = a[min]
        swap(i, min)
        sorted[i] = true
        push(5, `Swap the smallest value, ${v}, into position ${i}. It is now final.`, { act: [i, min] })
      } else {
        sorted[i] = true
        push(5, `${a[i]} is already the smallest, so it stays at position ${i}. It is now final.`, { act: [i] })
      }
    }
    sorted.fill(true)
  } else if (alg === 'merge') {
    const ms = (lo: number, hi: number) => {
      if (lo >= hi) return
      const mid = (lo + hi) >> 1
      push(3, `Split positions ${lo}-${hi} into ${lo}-${mid} and ${mid + 1}-${hi}, then sort each half.`, { range: [lo, hi] })
      ms(lo, mid)
      ms(mid + 1, hi)
      const L = a.slice(lo, mid + 1), R = a.slice(mid + 1, hi + 1)
      push(5, `Both halves are sorted. Merge [${L.join(', ')}] and [${R.join(', ')}].`, { range: [lo, hi] })
      let i = 0, j = 0, k = lo
      while (i < L.length && j < R.length) {
        comps++
        const takeLeft = L[i] <= R[j]
        const v = takeLeft ? L[i++] : R[j++]
        a[k] = v; writes++
        push(6, `Compare ${takeLeft ? v : L[i]} and ${takeLeft ? R[j] : v}: ${v} is smaller, write it to position ${k}.`, { act: [k], range: [lo, hi] })
        k++
      }
      while (i < L.length) { a[k] = L[i++]; writes++; push(7, `Left half has a leftover: write ${a[k]} to position ${k}.`, { act: [k], range: [lo, hi] }); k++ }
      while (j < R.length) { a[k] = R[j++]; writes++; push(7, `Right half has a leftover: write ${a[k]} to position ${k}.`, { act: [k], range: [lo, hi] }); k++ }
      if (lo === 0 && hi === n - 1) sorted.fill(true)
    }
    ms(0, n - 1)
  } else {
    const qs = (lo: number, hi: number) => {
      if (lo > hi) return
      if (lo === hi) { sorted[lo] = true; push(2, `Only one value (${a[lo]}) in this part, so it is already in its final place.`, { range: [lo, hi], act: [lo] }); return }
      const pivot = a[hi]
      let i = lo
      push(3, `Work on positions ${lo}-${hi}. The pivot is the last value, ${pivot}.`, { range: [lo, hi], pivot: hi })
      for (let j = lo; j < hi; j++) {
        comps++
        const v = a[j]
        if (v < pivot) {
          if (i !== j) {
            push(5, `Compare ${v} with the pivot ${pivot}: smaller, so swap it into the left side.`, { cmp: [j, hi], range: [lo, hi], pivot: hi })
            swap(i, j)
            push(5, `${v} moved to position ${i}. The left side now holds ${i - lo + 1} small value${i - lo ? 's' : ''}.`, { act: [i, j], range: [lo, hi], pivot: hi })
          } else {
            push(5, `Compare ${v} with the pivot ${pivot}: smaller, and it is already on the left side.`, { cmp: [j, hi], range: [lo, hi], pivot: hi })
          }
          i++
        } else {
          push(5, `Compare ${v} with the pivot ${pivot}: not smaller, leave it on the right side.`, { cmp: [j, hi], range: [lo, hi], pivot: hi })
        }
      }
      if (i !== hi) swap(i, hi)
      sorted[i] = true
      push(6, `Put the pivot ${pivot} at position ${i}: everything left of it is smaller, everything right is bigger or equal.`, { act: i !== hi ? [i, hi] : [i], range: [lo, hi] })
      qs(lo, i - 1)
      qs(i + 1, hi)
    }
    qs(0, n - 1)
  }
  sorted.fill(true)
  push(undefined, `Sorted! ${comps} comparisons and ${writes} ${WRITE_LABEL[alg]}. Try another algorithm on the same array and compare the counters.`)
  return frames
}

const nearlySorted = (n: number) => {
  const a = randomArray(n, 8, 99).sort((x, y) => x - y)
  for (let k = 0; k < 2; k++) {
    const i = Math.floor(Math.random() * (n - 1));
    [a[i], a[i + 1]] = [a[i + 1], a[i]]
  }
  return a
}

export function SortingVisual() {
  const [alg, setAlg] = useState<Alg>('bubble')
  const [data, setData] = useState(() => randomArray(12, 8, 99))
  const frames = useMemo(() => recordSort(alg, data), [alg, data])
  const s = useStepper(frames)
  const f = s.frame
  const max = Math.max(...data)

  return (
    <div className="va">
      <div className="va-bar-row">
        <div className="seg va-seg" role="group" aria-label="Sorting algorithm">
          {(Object.keys(NAMES) as Alg[]).map((k) => (
            <button key={k} aria-pressed={alg === k} onClick={() => setAlg(k)}>{NAMES[k]}</button>
          ))}
        </div>
        <div className="va-row">
          <button className="btn small" onClick={() => setData(randomArray(10 + Math.floor(Math.random() * 5), 8, 99))}>New random array</button>
          <button className="btn small" onClick={() => setData(nearlySorted(12))}>Nearly sorted</button>
        </div>
      </div>

      <div className="va-bars" role="img" aria-label={`Array: ${f.arr.join(', ')}`}>
        {f.arr.map((v, k) => {
          const out = f.range && (k < f.range[0] || k > f.range[1])
          const cls = ['va-b',
            f.sorted[k] ? 'sorted' : '',
            f.cmp.includes(k) ? 'cmp' : '',
            f.act.includes(k) ? 'act' : '',
            f.pivot === k ? 'pivot' : '',
            out ? 'out' : ''].filter(Boolean).join(' ')
          return (
            <div key={k} className={cls}>
              <span className="va-b-fill" style={{ height: `${Math.max(6, (v / max) * 100)}%` }} />
              <span className="va-b-v">{v}</span>
            </div>
          )
        })}
      </div>
      <div className="va-legend small">
        <span><i className="cmp" />comparing</span>
        <span><i className="act" />{alg === 'merge' ? 'writing' : 'swapping'}</span>
        {alg === 'quick' && <span><i className="pivot" />pivot</span>}
        <span><i className="sorted" />in final place</span>
      </div>

      <Controls s={s}>
        <span className="va-count"><b>{f.comps}</b> comparisons</span>
        <span className="va-count"><b>{f.writes}</b> {WRITE_LABEL[alg]}</span>
      </Controls>
      <Note>{f.note}</Note>
      <div className="va-split">
        <Pseudo lines={PSEUDO[alg]} active={f.line} />
        <div className="va-side small">
          <p><b>{NAMES[alg]} sort.</b> {BIG_O[alg]}</p>
          <p className="muted">Tip: run Insertion and Bubble on a "nearly sorted" array, then Selection. Watch which counter stays small.</p>
        </div>
      </div>
    </div>
  )
}
