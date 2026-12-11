// A small, safe Unix-style shell for Industry Projects. It runs entirely in the page over an in-memory,
// read-only file system: no network, no real processes, nothing outside the project's own files.
// Supports pipes (|) and the everyday text tools an analyst uses on logs.

export type Files = Record<string, string> // absolute path -> file content

export interface ShellState { cwd: string; history: string[] }
export interface Ctx { files: Files; state: ShellState; user: string; host: string }

const HELP = `Commands (pipe them with |):
  ls [-l] [dir]          list files            cd <dir>, pwd     move around
  cat <file>...          print files           head/tail [-n N]  first/last lines
  grep [-i -v -c -o -E -F] <pattern> [file...] lines that match a pattern (regular expression)
  wc [-l -w -c]          count lines/words     sort [-n -r -u -t X -k N]  sort lines
  uniq [-c]              squash repeated lines (sort first)
  cut -d X -f N[,M]      pick columns          awk [-F X] '{print $N, $M}'  print fields
  tr X Y, tr -d X        swap/delete characters
  find [dir] -name PAT   find files            base64 -d          decode base64 text
  echo, date, whoami, hostname, history, clear, help
Example: grep "Failed password" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -nr | head`

// ---------------------------------------------------------------- paths

export function resolve(cwd: string, p: string): string {
  if (!p || p === '~') return '/home/analyst'
  const parts = (p.startsWith('/') ? p : p.startsWith('~/') ? '/home/analyst/' + p.slice(2) : cwd + '/' + p).split('/')
  const out: string[] = []
  for (const s of parts) {
    if (!s || s === '.') continue
    if (s === '..') out.pop()
    else out.push(s)
  }
  return '/' + out.join('/')
}

const isFile = (f: Files, p: string) => Object.prototype.hasOwnProperty.call(f, p)
const isDir = (f: Files, p: string) => p === '/' || Object.keys(f).some((k) => k.startsWith(p + '/'))

function listDir(f: Files, dir: string): { name: string; dir: boolean; size: number }[] {
  const pre = dir === '/' ? '/' : dir + '/'
  const seen = new Map<string, { name: string; dir: boolean; size: number }>()
  for (const k of Object.keys(f)) {
    if (!k.startsWith(pre)) continue
    const rest = k.slice(pre.length)
    const name = rest.split('/')[0]
    const dirEntry = rest.includes('/')
    if (!seen.has(name)) seen.set(name, { name, dir: dirEntry, size: dirEntry ? 0 : f[k].length })
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
}

// ---------------------------------------------------------------- parsing

/** Splits a command line into pipeline stages of argv arrays, honouring '...' and "..." quotes and \ escapes. */
export function parse(line: string): string[][] {
  const stages: string[][] = [[]]
  let cur = '', has = false, q: '"' | "'" | null = null
  const push = () => { if (has) stages[stages.length - 1].push(cur); cur = ''; has = false }
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === q) q = null
      else if (c === '\\' && q === '"' && i + 1 < line.length && '"\\$'.includes(line[i + 1])) cur += line[++i]
      else cur += c
      continue
    }
    if (c === "'" || c === '"') { q = c; has = true }
    else if (c === '\\' && i + 1 < line.length) { cur += line[++i]; has = true }
    else if (c === ' ' || c === '\t') push()
    else if (c === '|') { push(); stages.push([]) }
    else if (c === '>' || c === '<' || c === ';' || c === '&' || c === '`' || c === '$' && line[i + 1] === '(') {
      throw new Error(`'${c}' is not supported here: this lab terminal is read-only and runs one pipeline at a time`)
    }
    else { cur += c; has = true }
  }
  if (q) throw new Error('unclosed quote')
  push()
  if (stages.some((s) => s.length === 0)) throw new Error('syntax error near |')
  return stages
}

/** Splits flags like -nr or -n5 into parts; returns flags and remaining operands. Values for flags in `withValue` are taken from the next token. */
function opts(args: string[], withValue = '') {
  const flags: Record<string, string | true> = {}
  const rest: string[] = []
  for (let i = 0; i < args.length; i++) {
    const a = args[i]
    if (a === '--') { rest.push(...args.slice(i + 1)); break }
    if (/^-\d+$/.test(a)) { flags.n = a.slice(1); continue } // head -5
    if (a.startsWith('-') && a.length > 1) {
      for (let j = 1; j < a.length; j++) {
        const f = a[j]
        if (withValue.includes(f)) {
          const v = a.slice(j + 1) || args[++i]
          if (v === undefined) throw new Error(`option -${f} needs a value`)
          flags[f] = v
          break
        }
        flags[f] = true
      }
    } else rest.push(a)
  }
  return { flags, rest }
}

const lines = (s: string) => (s === '' ? [] : s.replace(/\n$/, '').split('\n'))
const join = (xs: string[]) => (xs.length ? xs.join('\n') + '\n' : '')

function readInputs(ctx: Ctx, cmd: string, paths: string[], stdin: string): string {
  if (paths.length === 0) return stdin
  return paths.map((p) => {
    const abs = resolve(ctx.state.cwd, p)
    if (isFile(ctx.files, abs)) return ctx.files[abs].endsWith('\n') || ctx.files[abs] === '' ? ctx.files[abs] : ctx.files[abs] + '\n'
    if (isDir(ctx.files, abs)) throw new Error(`${cmd}: ${p}: Is a directory`)
    throw new Error(`${cmd}: ${p}: No such file or directory`)
  }).join('')
}

function makeRegex(pat: string, flags: Record<string, string | true>) {
  const src = flags.F ? pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    // basic grep: treat \| \( \) \+ \? as their extended forms, like GNU grep
    : flags.E ? pat : pat.replace(/\\([|()+?{}])/g, '$1')
  try { return new RegExp(src, flags.i ? 'gi' : 'g') } catch { throw new Error(`grep: invalid pattern: ${pat}`) }
}

// ---------------------------------------------------------------- commands

type Cmd = (args: string[], stdin: string, ctx: Ctx) => string

const COMMANDS: Record<string, Cmd> = {
  help: () => HELP + '\n',
  pwd: (_a, _s, c) => c.state.cwd + '\n',
  whoami: (_a, _s, c) => c.user + '\n',
  hostname: (_a, _s, c) => c.host + '\n',
  date: () => 'Fri Dec 11 23:58:02 IST 2026\n',
  echo: (a) => a.join(' ') + '\n',
  history: (_a, _s, c) => join(c.state.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`)),
  cd: (a, _s, c) => {
    const target = resolve(c.state.cwd, a[0] ?? '~')
    if (isFile(c.files, target)) throw new Error(`cd: ${a[0]}: Not a directory`)
    if (!isDir(c.files, target)) throw new Error(`cd: ${a[0]}: No such file or directory`)
    c.state.cwd = target
    return ''
  },
  ls: (args, _s, c) => {
    const { flags, rest } = opts(args)
    const targets = rest.length ? rest : ['.']
    return targets.map((t) => {
      const abs = resolve(c.state.cwd, t)
      if (isFile(c.files, abs)) return flags.l ? `-r--r----- 1 root adm ${String(c.files[abs].length).padStart(7)} ${t}\n` : t + '\n'
      if (!isDir(c.files, abs)) throw new Error(`ls: cannot access '${t}': No such file or directory`)
      const items = listDir(c.files, abs)
      const head = targets.length > 1 ? `${t}:\n` : ''
      if (flags.l) return head + join(items.map((x) => `${x.dir ? 'dr-xr-x---' : '-r--r-----'} 1 root adm ${String(x.size).padStart(7)} ${x.name}${x.dir ? '/' : ''}`))
      return head + (items.length ? items.map((x) => x.name + (x.dir ? '/' : '')).join('  ') + '\n' : '')
    }).join('')
  },
  cat: (args, stdin, c) => readInputs(c, 'cat', args.filter((a) => a !== '-'), stdin),
  less: (args, stdin, c) => readInputs(c, 'less', args, stdin),
  head: (args, stdin, c) => {
    const { flags, rest } = opts(args, 'n')
    const n = Number(flags.n ?? 10)
    if (!Number.isInteger(n) || n < 0) throw new Error('head: invalid number of lines')
    return join(lines(readInputs(c, 'head', rest, stdin)).slice(0, n))
  },
  tail: (args, stdin, c) => {
    const { flags, rest } = opts(args, 'n')
    const raw = String(flags.n ?? '10')
    const all = lines(readInputs(c, 'tail', rest, stdin))
    if (raw.startsWith('+')) return join(all.slice(Math.max(0, Number(raw.slice(1)) - 1)))
    const n = Number(raw)
    if (!Number.isInteger(n) || n < 0) throw new Error('tail: invalid number of lines')
    return join(n === 0 ? [] : all.slice(-n))
  },
  grep: (args, stdin, c) => {
    const { flags, rest } = opts(args, 'e')
    const pat = (flags.e as string | undefined) ?? rest.shift()
    if (pat === undefined) throw new Error('grep: missing pattern. Try: grep "Failed password" /var/log/auth.log')
    const re = makeRegex(pat, flags)
    const files = rest
    const many = files.length > 1
    const out: string[] = []
    let count = 0
    const sources = files.length ? files.map((f) => ({ name: f, text: readInputs(c, 'grep', [f], '') })) : [{ name: '', text: stdin }]
    for (const src of sources) {
      let fileCount = 0
      for (const l of lines(src.text)) {
        re.lastIndex = 0
        const hit = re.test(l)
        if (hit === !flags.v) {
          fileCount++
          if (flags.c) continue
          if (flags.o && !flags.v) {
            re.lastIndex = 0
            for (const m of l.matchAll(re)) if (m[0]) out.push((many ? src.name + ':' : '') + m[0])
          } else out.push((many ? src.name + ':' : '') + l)
        }
      }
      if (flags.c) out.push((many ? src.name + ':' : '') + fileCount)
      count += fileCount
    }
    return join(out)
  },
  wc: (args, stdin, c) => {
    const { flags, rest } = opts(args)
    const count = (text: string) => {
      const l = (text.match(/\n/g) ?? []).length, w = text.split(/\s+/).filter(Boolean).length, ch = text.length
      const pick: number[] = []
      if (flags.l) pick.push(l)
      if (flags.w) pick.push(w)
      if (flags.c) pick.push(ch)
      return pick.length ? pick : [l, w, ch]
    }
    if (rest.length <= 1) return count(readInputs(c, 'wc', rest, stdin)).join(' ') + (rest.length ? ' ' + rest[0] : '') + '\n'
    const rows = rest.map((f) => [count(readInputs(c, 'wc', [f], '')), f] as const)
    const total = rows[0][0].map((_, i) => rows.reduce((t, [n]) => t + n[i], 0))
    return join([...rows.map(([n, f]) => n.join(' ') + ' ' + f), total.join(' ') + ' total'])
  },
  sort: (args, stdin, c) => {
    const { flags, rest } = opts(args, 'tk')
    let xs = lines(readInputs(c, 'sort', rest, stdin))
    const sep = flags.t as string | undefined
    const k = flags.k ? Number(String(flags.k).split(',')[0]) : 0
    const key = (s: string) => {
      if (!k) return s
      const f = sep ? s.split(sep) : s.trim().split(/\s+/)
      return (f[k - 1] ?? '') + (sep ? sep : ' ') + f.slice(k).join(sep ?? ' ')
    }
    const num = (s: string) => { const m = key(s).trim().match(/^-?\d+(\.\d+)?/); return m ? Number(m[0]) : 0 }
    xs = [...xs].sort((a, b) => flags.n ? num(a) - num(b) || a.localeCompare(b) : key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0)
    if (flags.r) xs.reverse()
    if (flags.u) xs = xs.filter((x, i) => i === 0 || x !== xs[i - 1])
    return join(xs)
  },
  uniq: (args, stdin, c) => {
    const { flags, rest } = opts(args)
    const out: [string, number][] = []
    for (const l of lines(readInputs(c, 'uniq', rest, stdin))) {
      if (out.length && out[out.length - 1][0] === l) out[out.length - 1][1]++
      else out.push([l, 1])
    }
    return join(out.map(([l, n]) => (flags.c ? `${String(n).padStart(7)} ${l}` : l)))
  },
  cut: (args, stdin, c) => {
    const { flags, rest } = opts(args, 'df')
    if (!flags.f) throw new Error('cut: you must give a list of fields with -f, e.g. cut -d " " -f 1')
    const d = (flags.d as string | undefined) ?? '\t'
    const want = String(flags.f).split(',').flatMap((r) => {
      const [a, b] = r.split('-').map(Number)
      return r.includes('-') ? Array.from({ length: (b || a) - a + 1 }, (_, i) => a + i) : [a]
    })
    return join(lines(readInputs(c, 'cut', rest, stdin)).map((l) => { const p = l.split(d); return want.map((i) => p[i - 1]).filter((x) => x !== undefined).join(d) }))
  },
  awk: (args, stdin, c) => {
    const { flags, rest } = opts(args, 'F')
    const prog = rest.shift()
    const m = prog?.match(/^\s*(?:\/(.*)\/\s*)?\{\s*print\s*(.*?)\s*;?\s*\}\s*$/)
    if (!m) throw new Error(`awk: only '{print $N, ...}' and '/pattern/ {print ...}' are supported here`)
    const filter = m[1] ? new RegExp(m[1]) : null
    const items = m[2] ? m[2].split(/\s*,\s*/) : ['$0']
    const sep = flags.F as string | undefined
    return join(lines(readInputs(c, 'awk', rest, stdin)).filter((l) => !filter || filter.test(l)).map((l) => {
      const f = sep ? l.split(sep) : l.trim().split(/\s+/)
      return items.map((it) => {
        if (it === '$0') return l
        if (it === 'NF') return String(f.length)
        if (it === '$NF') return f[f.length - 1] ?? ''
        const fm = it.match(/^\$(\d+)$/)
        if (fm) return f[Number(fm[1]) - 1] ?? ''
        const sm = it.match(/^"(.*)"$/)
        if (sm) return sm[1]
        throw new Error(`awk: cannot print ${it} here; use $1, $2, $NF or "text"`)
      }).join(' ')
    }))
  },
  tr: (args, stdin) => {
    const { flags, rest } = opts(args)
    const expand = (s: string) => s.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/(.)-(.)/g, (_, a: string, b: string) => {
      let r = ''
      for (let x = a.charCodeAt(0); x <= b.charCodeAt(0); x++) r += String.fromCharCode(x)
      return r
    })
    if (flags.d) { const set = expand(rest[0] ?? ''); return [...stdin].filter((ch) => !set.includes(ch)).join('') }
    const from = expand(rest[0] ?? ''), to = expand(rest[1] ?? '')
    if (!from || !to) throw new Error('tr: usage: tr SET1 SET2  or  tr -d SET')
    return [...stdin].map((ch) => { const i = from.indexOf(ch); return i < 0 ? ch : to[Math.min(i, to.length - 1)] }).join('')
  },
  find: (args, _s, c) => {
    const dirArg = args[0] && !args[0].startsWith('-') ? args[0] : '.'
    const ni = args.indexOf('-name')
    const pat = ni >= 0 ? args[ni + 1] : '*'
    if (ni >= 0 && pat === undefined) throw new Error('find: -name needs a pattern')
    const re = new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$')
    const base = resolve(c.state.cwd, dirArg)
    if (!isDir(c.files, base)) throw new Error(`find: '${dirArg}': No such file or directory`)
    const pre = base === '/' ? '/' : base + '/'
    const show = (p: string) => (dirArg === '.' ? '.' + p.slice(base === '/' ? 0 : base.length) : p)
    return join(Object.keys(c.files).filter((k) => k.startsWith(pre) && re.test(k.split('/').pop()!)).sort().map(show))
  },
  base64: (args, stdin, c) => {
    const { flags, rest } = opts(args)
    const text = readInputs(c, 'base64', rest, stdin)
    if (!flags.d) return btoa(unescape(encodeURIComponent(text))) + '\n'
    try { return decodeURIComponent(escape(atob(text.replace(/\s+/g, '')))) } catch { throw new Error('base64: invalid input') }
  },
}
COMMANDS.egrep = (a, s, c) => COMMANDS.grep(['-E', ...a], s, c)
COMMANDS.zcat = COMMANDS.cat
COMMANDS.more = COMMANDS.less

export const COMMAND_NAMES = Object.keys(COMMANDS).concat('clear').sort()

/** Runs one command line. Returns the text to print and whether the screen should be cleared. */
export function run(line: string, ctx: Ctx): { out: string; clear?: boolean; error?: boolean } {
  const trimmed = line.trim()
  if (!trimmed) return { out: '' }
  ctx.state.history.push(trimmed)
  if (ctx.state.history.length > 200) ctx.state.history.shift()
  if (trimmed === 'clear') return { out: '', clear: true }
  try {
    let data = ''
    for (const [name, ...args] of parse(trimmed)) {
      const cmd = COMMANDS[name]
      if (!cmd) {
        const hint = name === 'sudo' ? ' (you are a read-only analyst account here)' : name === 'vi' || name === 'nano' || name === 'vim' ? ' (files are read-only evidence)' : ''
        throw new Error(`${name}: command not found${hint}. Type help for the list.`)
      }
      data = cmd(args, data, ctx)
    }
    return { out: data }
  } catch (e) {
    return { out: (e instanceof Error ? e.message : String(e)) + '\n', error: true }
  }
}

/** Tab completion for the last word: command names first, then paths. */
export function complete(line: string, ctx: Ctx): string {
  const m = line.match(/^(.*?)(\S*)$/)!
  const [, before, word] = m
  const isCmd = !before.trim() || /\|\s*$/.test(before)
  if (isCmd) {
    const hits = COMMAND_NAMES.filter((c) => c.startsWith(word))
    return hits.length === 1 ? before + hits[0] + ' ' : line
  }
  const slash = word.lastIndexOf('/')
  const dirPart = slash >= 0 ? word.slice(0, slash + 1) : ''
  const base = resolve(ctx.state.cwd, dirPart || '.')
  const hits = isDir(ctx.files, base) ? listDir(ctx.files, base).filter((x) => x.name.startsWith(word.slice(slash + 1))) : []
  if (hits.length === 1) return before + dirPart + hits[0].name + (hits[0].dir ? '/' : ' ')
  if (hits.length > 1) {
    let p = hits[0].name
    for (const h of hits) while (!h.name.startsWith(p)) p = p.slice(0, -1)
    return before + dirPart + p
  }
  return line
}
