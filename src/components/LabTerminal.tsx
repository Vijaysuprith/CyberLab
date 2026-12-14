// The sandboxed lab terminal (src/lib/shell.ts) as a component: used by Industry Projects and by terminal
// challenges written in the editor. Read-only, offline: lab tools reach only the hosts in `lab`.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { complete, run, type Ctx, type Files } from '../lib/shell'
import type { Lab } from '../content/projects/types'
import './projects.css'


type Line = { k: 'in' | 'out' | 'err' | 'sys'; t: string; cwd?: string }
const MAX_LINES = 1500

export interface LabTerminalProps { files: Files; user: string; host: string; lab?: Lab; date?: string; greeting: string }

export default function LabTerminal({ files, user, host, lab, date, greeting }: LabTerminalProps) {
  const ctx = useRef<Ctx>({ files, state: { cwd: `/home/${user}`, history: [] }, user, host, lab, date })
  const [lines, setLines] = useState<Line[]>([{ k: 'sys', t: greeting }])
  const [input, setInput] = useState('')
  const [cwdNow, setCwdNow] = useState(`/home/${user}`)
  const [hi, setHi] = useState<number | null>(null)
  const inputId = useId()
  const box = useRef<HTMLDivElement>(null)
  const inp = useRef<HTMLInputElement>(null)

  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }) }, [lines])
  const prompt = (cwd: string) => `${user}@${host}:${cwd.replace(`/home/${user}`, '~')}$`

  const exec = () => {
    const cmd = input
    const cwd = ctx.current.state.cwd
    const res = run(cmd, ctx.current)
    setInput('')
    setHi(null)
    setCwdNow(ctx.current.state.cwd)
    if (res.clear) { setLines([]); return }
    const out = res.out.replace(/\n$/, '').split('\n')
    const cut = out.length > MAX_LINES
    setLines((ls) => [
      ...ls.slice(-4000),
      { k: 'in', t: cmd, cwd },
      ...(res.out ? (cut ? out.slice(0, MAX_LINES) : out).map((t): Line => ({ k: res.error ? 'err' : 'out', t })) : []),
      ...(cut ? [{ k: 'sys' as const, t: `… ${out.length - MAX_LINES} more lines not shown. Narrow it down with grep, head or tail.` }] : []),
    ])
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const h = ctx.current.state.history
    if (e.key === 'Enter') { e.preventDefault(); exec() }
    else if (e.key === 'Tab') { e.preventDefault(); setInput(complete(input, ctx.current)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (!h.length) return; const i = hi === null ? h.length - 1 : Math.max(0, hi - 1); setHi(i); setInput(h[i]) }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi === null) return; const i = hi + 1; if (i >= h.length) { setHi(null); setInput('') } else { setHi(i); setInput(h[i]) } }
    else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); setLines([]) }
    else if (e.key === 'c' && e.ctrlKey && !window.getSelection()?.toString()) { e.preventDefault(); setLines((ls) => [...ls, { k: 'in', t: input + '^C', cwd: cwdNow }]); setInput('') }
  }

  return (
    <div className="pj-term" onClick={() => { if (!window.getSelection()?.toString()) inp.current?.focus() }}>
      <div className="pj-term-bar"><span /><span /><span /><b>{user}@{host}</b></div>
      <div className="pj-term-out" ref={box} role="log" aria-live="polite" aria-label="Terminal output">
        {lines.map((l, i) => l.k === 'in'
          ? <div key={i} className="pj-l in"><span className="pj-ps">{prompt(l.cwd!)}</span> {l.t}</div>
          : <div key={i} className={`pj-l ${l.k}`}>{l.t || ' '}</div>)}
        <div className="pj-l in pj-live">
          <label htmlFor={inputId} className="pj-ps">{prompt(cwdNow)}</label>
          <input id={inputId} ref={inp} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey}
            autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label="Command" />
        </div>
      </div>
      <div className="pj-term-keys">
        {['|', '"', '-', '/', 'Tab', '↑'].map((k) => (
          <button key={k} type="button" onClick={(e) => {
            e.stopPropagation()
            if (k === 'Tab') setInput((v) => complete(v, ctx.current))
            else if (k === '↑') { const h = ctx.current.state.history; if (h.length) { const i = hi === null ? h.length - 1 : Math.max(0, hi - 1); setHi(i); setInput(h[i]) } }
            else setInput((v) => v + (k === '|' ? ' | ' : k))
            inp.current?.focus()
          }}>{k}</button>
        ))}
      </div>
    </div>
  )
}
