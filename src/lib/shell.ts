// A small, safe Unix-style shell for Industry Projects. It runs entirely in the page over an in-memory,
// read-only file system: no network, no real processes, nothing outside the project's own files.
// Supports pipes (|) and the everyday text tools an analyst uses on logs.

export type Files = Record<string, string> // absolute path -> file content

export interface ShellState { cwd: string; history: string[] }
import type { Lab, HttpResp } from '../content/projects/types'

export interface Ctx { files: Files; state: ShellState; user: string; host: string; lab?: Lab; date?: string }
const home = (c: Ctx) => '/home/' + c.user

const HELP = `Commands (pipe them with |):
  ls [-l] [dir]          list files            cd <dir>, pwd     move around
  cat <file>...          print files           head/tail [-n N]  first/last lines
  grep [-i -v -c -o -E -F] <pattern> [file...] lines that match a pattern (regular expression)
  wc [-l -w -c]          count lines/words     sort [-n -r -u -t X -k N]  sort lines
  uniq [-c]              squash repeated lines (sort first)
  cut -d X -f N[,M]      pick columns          awk [-F X] '{print $N, $M}'  print fields
  tr X Y, tr -d X        swap/delete characters
  find [dir] -name PAT   find files            base64 -d          decode base64 text
  grep -n -l -r -A N -B N  line numbers, file names, search folders, context lines
  sed -n 'A,Bp'          print lines A to B    sed 's/old/new/g'  replace text
  diff a b               compare two files     strings, xxd, file, sha256sum   look inside files
  nmap, curl, dig        lab network tools (only the lab's own hosts exist)
  echo, date, whoami, hostname, history, clear, help
Example: grep "Failed password" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -nr | head`

// ---------------------------------------------------------------- paths

export function resolve(cwd: string, p: string, home = '/home/analyst'): string {
  if (!p || p === '~') return home
  const parts = (p.startsWith('/') ? p : p.startsWith('~/') ? home + '/' + p.slice(2) : cwd + '/' + p).split('/')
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
    const abs = resolve(ctx.state.cwd, p, home(ctx))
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
  date: (_a, _s, c) => (c.date ?? 'Fri Dec 11 23:58:02 IST 2026') + '\n',
  echo: (a) => a.join(' ') + '\n',
  history: (_a, _s, c) => join(c.state.history.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`)),
  cd: (a, _s, c) => {
    const target = resolve(c.state.cwd, a[0] ?? '~', home(c))
    if (isFile(c.files, target)) throw new Error(`cd: ${a[0]}: Not a directory`)
    if (!isDir(c.files, target)) throw new Error(`cd: ${a[0]}: No such file or directory`)
    c.state.cwd = target
    return ''
  },
  ls: (args, _s, c) => {
    const { flags, rest } = opts(args)
    const targets = rest.length ? rest : ['.']
    return targets.map((t) => {
      const abs = resolve(c.state.cwd, t, home(c))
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
    const { flags, rest } = opts(args, 'eABC')
    const pat = (flags.e as string | undefined) ?? rest.shift()
    if (pat === undefined) throw new Error('grep: missing pattern. Try: grep "Failed password" /var/log/auth.log')
    const re = makeRegex(pat, flags)
    const num = (k: string) => { const v = flags[k] ?? flags.C; if (v === undefined) return 0; const n = Number(v); if (!Number.isInteger(n) || n < 0) throw new Error(`grep: invalid context length: ${v}`); return n }
    const after = num('A'), before = num('B')
    let files = rest
    if (flags.r) {
      files = (files.length ? files : ['.']).flatMap((f) => {
        const abs = resolve(c.state.cwd, f, home(c))
        if (isFile(c.files, abs)) return [f]
        if (!isDir(c.files, abs)) throw new Error(`grep: ${f}: No such file or directory`)
        const pre = abs === '/' ? '/' : abs + '/'
        return Object.keys(c.files).filter((k) => k.startsWith(pre)).sort()
      })
    }
    const many = files.length > 1 || !!flags.r
    const out: string[] = []
    const sources = files.length ? files.map((f) => ({ name: f, text: readInputs(c, 'grep', [f], '') })) : [{ name: '', text: stdin }]
    for (const src of sources) {
      let fileCount = 0
      const ls = lines(src.text)
      const tag = (i: number, sep: string) => (many ? src.name + sep : '') + (flags.n ? `${i + 1}${sep}` : '')
      let lastShown = -1
      for (let i = 0; i < ls.length; i++) {
        const l = ls[i]
        re.lastIndex = 0
        const hit = re.test(l)
        if (hit !== !flags.v) continue
        fileCount++
        if (flags.c || flags.l) continue
        if (flags.o && !flags.v) {
          re.lastIndex = 0
          for (const m of l.matchAll(re)) if (m[0]) out.push(tag(i, ':') + m[0])
          continue
        }
        if (before || after) {
          const from = Math.max(lastShown + 1, i - before)
          if (lastShown >= 0 && from > lastShown + 1) out.push('--')
          for (let j = from; j < i; j++) out.push(tag(j, '-') + ls[j])
          out.push(tag(i, ':') + l)
          lastShown = i
          let j = i + 1
          for (; j <= Math.min(ls.length - 1, i + after); j++) {
            re.lastIndex = 0
            if (re.test(ls[j]) === !flags.v) break
            out.push(tag(j, '-') + ls[j]); lastShown = j
          }
          continue
        }
        out.push(tag(i, ':') + l)
      }
      if (flags.l && fileCount) out.push(src.name || '(standard input)')
      else if (flags.c) out.push((many ? src.name + ':' : '') + fileCount)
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
    return join(out.filter(([, n]) => !flags.d || n > 1).map(([l, n]) => (flags.c ? `${String(n).padStart(7)} ${l}` : l)))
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
    const base = resolve(c.state.cwd, dirArg, home(c))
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
// ---------------------------------------------------------------- forensics and lab-network tools

/** Bytes of a file: files holding only characters 0-255 are treated as raw bytes (binary evidence), anything else as UTF-8 text. */
export function bytesOf(s: string): Uint8Array {
  if (/[^\x00-\xff]/.test(s)) return new TextEncoder().encode(s)
  const b = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i)
  return b
}

/** SHA-256 of bytes, as lower-case hex (FIPS 180-4). Small and synchronous so the lab works offline. */
export function sha256(data: Uint8Array): string {
  const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d,
    0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2])
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const len = data.length, total = Math.ceil((len + 9) / 64) * 64
  const m = new Uint8Array(total)
  m.set(data); m[len] = 0x80
  const bits = len * 8
  const dv = new DataView(m.buffer)
  dv.setUint32(total - 8, Math.floor(bits / 0x100000000)); dv.setUint32(total - 4, bits >>> 0)
  const w = new Uint32Array(64)
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0
    }
    let [a, b, cc, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & cc) ^ (b & cc))) | 0
      h = g; g = f; f = e; e = (d + t1) | 0; d = cc; cc = b; b = a; a = (t1 + t2) | 0
    }
    H[0] += a; H[1] += b; H[2] += cc; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h
  }
  return [...H].map((x) => x.toString(16).padStart(8, '0')).join('')
}

function fileType(b: Uint8Array, text: string): string {
  const starts = (...xs: number[]) => xs.every((x, i) => b[i] === x)
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'PNG image data'
  if (starts(0xff, 0xd8, 0xff)) return 'JPEG image data' + (text.slice(6, 10) === 'Exif' ? ', Exif standard' : ', JFIF standard')
  if (starts(0x47, 0x49, 0x46, 0x38)) return 'GIF image data'
  if (starts(0x25, 0x50, 0x44, 0x46)) return 'PDF document'
  if (starts(0x50, 0x4b, 0x03, 0x04)) return /word\//.test(text) ? 'Microsoft Word 2007+' : /xl\//.test(text) ? 'Microsoft Excel 2007+' : 'Zip archive data'
  if (starts(0x7f, 0x45, 0x4c, 0x46)) return 'ELF 64-bit LSB executable'
  if (starts(0x4d, 0x5a)) return 'PE32+ executable (Windows)'
  if (starts(0x1f, 0x8b)) return 'gzip compressed data'
  if (text.startsWith('SQLite format 3\0')) return 'SQLite 3.x database'
  if (starts(0xd4, 0xc3, 0xb2, 0xa1) || starts(0x0a, 0x0d, 0x0d, 0x0a)) return 'pcap capture file'
  if (text.startsWith('#!')) return `${text.slice(2).split(/[\s\n]/)[0].split('/').pop()} script, ASCII text executable`
  if (!/[^\x09\x0a\x0d\x20-\x7e]/.test(text)) return text.length ? 'ASCII text' : 'empty'
  if (!/[\x00-\x08\x0e-\x1f]/.test(text)) return 'UTF-8 Unicode text'
  return 'data'
}

function lcsDiff(a: string[], b: string[]): string[] {
  if (a.length * b.length > 4_000_000) throw new Error('diff: files too large for this lab terminal')
  const n = a.length, m = b.length
  const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const out: string[] = []
  let i = 0, j = 0
  const range = (s: number, e: number) => (e - s <= 1 ? String(s + 1) : `${s + 1},${e}`)
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { i++; j++; continue }
    const i0 = i, j0 = j
    while ((i < n || j < m) && !(i < n && j < m && a[i] === b[j])) {
      if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) i++
      else j++
    }
    const del = a.slice(i0, i), add = b.slice(j0, j)
    out.push(del.length && add.length ? `${range(i0, i)}c${range(j0, j)}` : del.length ? `${range(i0, i)}d${j0}` : `${i0}a${range(j0, j)}`)
    out.push(...del.map((x) => '< ' + x))
    if (del.length && add.length) out.push('---')
    out.push(...add.map((x) => '> ' + x))
  }
  return out
}

const labHosts = (lab?: Lab) => new Set(Object.keys(lab?.http ?? {}).map((k) => { try { return new URL(k.replace(/^[A-Z]+ /, '').replace(/\*$/, '')).host } catch { return '' } }))
const OUT_OF_LAB = 'is not part of this lab. In a real engagement you only touch hosts named in the written scope: anything else is unauthorised access.'

const EXTRA: Record<string, Cmd> = {
  sed: (args, stdin, c) => {
    const { flags, rest } = opts(args)
    const prog = rest.shift() ?? ''
    const text = lines(readInputs(c, 'sed', rest, stdin))
    const pm = prog.match(/^(\d+|\$)(?:,(\d+|\$))?p$/)
    if (flags.n && pm) {
      const at = (x: string) => (x === '$' ? text.length : Number(x))
      const a = at(pm[1]), b = pm[2] ? at(pm[2]) : a
      return join(text.slice(a - 1, b))
    }
    const sm = prog.match(/^s(.)(.*?)\1(.*?)\1(g?)$/)
    if (sm && !flags.n) {
      let re: RegExp
      try { re = new RegExp(sm[2], sm[4] ? 'g' : '') } catch { throw new Error(`sed: invalid pattern: ${sm[2]}`) }
      return join(text.map((l) => l.replace(re, sm[3].replace(/\\(\d)/g, '$$$1').replace(/&/g, '$$&'))))
    }
    throw new Error(`sed: only sed -n 'A,Bp' and sed 's/old/new/g' are supported here`)
  },
  diff: (args, _s, c) => {
    const { rest } = opts(args)
    if (rest.length !== 2) throw new Error('diff: usage: diff FILE1 FILE2')
    return join(lcsDiff(lines(readInputs(c, 'diff', [rest[0]], '')), lines(readInputs(c, 'diff', [rest[1]], ''))))
  },
  strings: (args, stdin, c) => {
    const { flags, rest } = opts(args, 'n')
    const min = Number(flags.n ?? 4)
    const t = readInputs(c, 'strings', rest, stdin)
    return join([...t.matchAll(new RegExp(`[\\x20-\\x7e\\t]{${Math.max(1, min)},}`, 'g'))].map((m) => m[0]))
  },
  xxd: (args, stdin, c) => {
    const { flags, rest } = opts(args, 'ls')
    const b = bytesOf(readInputs(c, 'xxd', rest, stdin).replace(rest.length ? /\n$/ : /$^/, ''))
    const from = Number(flags.s ?? 0), len = flags.l !== undefined ? Number(flags.l) : b.length
    const view = b.slice(from, from + len)
    const out: string[] = []
    for (let o = 0; o < view.length; o += 16) {
      const row = [...view.slice(o, o + 16)]
      const hex = row.map((x) => x.toString(16).padStart(2, '0')).join('').replace(/(.{4})/g, '$1 ').trimEnd()
      out.push(`${(from + o).toString(16).padStart(8, '0')}: ${hex.padEnd(39)}  ${row.map((x) => (x >= 0x20 && x < 0x7f ? String.fromCharCode(x) : '.')).join('')}`)
    }
    return join(out)
  },
  file: (args, _s, c) => join(args.map((f) => {
    const abs = resolve(c.state.cwd, f, home(c))
    if (isDir(c.files, abs) && !isFile(c.files, abs)) return `${f}: directory`
    if (!isFile(c.files, abs)) return `${f}: cannot open (No such file or directory)`
    return `${f}: ${fileType(bytesOf(c.files[abs]), c.files[abs])}`
  })),
  sha256sum: (args, stdin, c) => {
    if (!args.length) return sha256(bytesOf(stdin)) + '  -\n'
    return join(args.map((f) => {
      const abs = resolve(c.state.cwd, f, home(c))
      if (!isFile(c.files, abs)) throw new Error(`sha256sum: ${f}: No such file or directory`)
      return `${sha256(bytesOf(c.files[abs]))}  ${f}`
    }))
  },
  nmap: (args, _s, c) => {
    // --exclude a,b takes hosts out of the results, as real nmap does
    const excl: string[] = []
    const plain: string[] = []
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--exclude') { excl.push(...(args[++i] ?? '').split(',').filter(Boolean)); continue }
      if (args[i].startsWith('--exclude=')) { excl.push(...args[i].slice(10).split(',').filter(Boolean)); continue }
      plain.push(args[i])
    }
    const { rest } = opts(plain.filter((a) => !a.startsWith('--')), 'po')
    const target = rest[rest.length - 1]
    if (!target) throw new Error('nmap: give a target, e.g. nmap -sV 10.10.5.20')
    const head = `Starting Nmap 7.95 (lab simulation) at ${c.date ?? 'today'}`
    const scan = c.lab?.scan?.[target]
    if (scan === undefined) {
      if (!c.lab?.scan) throw new Error('nmap: this project has no lab network; work with the evidence files instead')
      return `${head}\nNote: ${target} ${OUT_OF_LAB}\nNmap done: 0 hosts scanned\n`
    }
    let body = scan.replace(/\n$/, '')
    if (excl.length) {
      const blocks = body.split(/\n(?=Nmap scan report|Nmap done)/)
      const kept = blocks.filter((b) => !(b.startsWith('Nmap scan report') && excl.some((x) => new RegExp(`(^|[ (])${x.replace(/\./g, '\\.')}([) ]|$)`, 'm').test(b.split('\n')[0]))))
      const up = kept.filter((b) => b.startsWith('Nmap scan report') && /Host is up/.test(b)).length
      body = kept.join('\n').replace(/\((\d+) hosts? up\)/, `(${up} host${up === 1 ? '' : 's'} up)`)
    }
    return `${head}\n${body}\n`
  },
  curl: (args, _s, c) => {
    const { flags, rest } = opts(args, 'XHdAbo')
    if (flags.o) throw new Error('curl: -o is not available: this lab terminal cannot write files')
    // opts() keeps only the last -H; collect them all
    const headers: string[] = []
    for (let i = 0; i < args.length; i++) if (args[i] === '-H' && args[i + 1]) headers.push(args[++i])
    const raw = rest[rest.length - 1]
    if (!raw) throw new Error('curl: give a URL, e.g. curl -i http://10.10.5.20/')
    const url = /^https?:\/\//.test(raw) ? raw : 'http://' + raw
    let host = ''
    try { host = new URL(url).host } catch { throw new Error(`curl: (3) URL rejected: ${raw}`) }
    if (!labHosts(c.lab).has(host)) throw new Error(`curl: (6) Could not resolve host: ${host} (${host} ${OUT_OF_LAB})`)
    const method = String(flags.X ?? (flags.I ? 'HEAD' : flags.d ? 'POST' : 'GET')).toUpperCase()
    const data = flags.d ? String(flags.d) : ''
    const req = [method, url, ...headers, flags.b ? 'Cookie: ' + flags.b : '', data].join('\n')
    const routes = c.lab!.http!
    const isGet = method === 'GET' || method === 'HEAD'
    // exact key first; then the longest key ending in * whose prefix matches (lets a route accept any query value)
    const wild = () => {
      const keys = Object.keys(routes).filter((k) => k.endsWith('*') && (`${method} ${url}`.startsWith(k.slice(0, -1)) || (isGet && url.startsWith(k.slice(0, -1)))))
      return keys.sort((a, b) => b.length - a.length)[0]
    }
    const exact = routes[`${method} ${url}`] ?? (isGet ? routes[url] : undefined)
    const wk = exact === undefined ? wild() : undefined
    const route = exact ?? (wk ? routes[wk] : undefined)
    const variants: HttpResp[] = route === undefined ? [] : Array.isArray(route) ? route : [route]
    const res: HttpResp = variants.find((v) => !v.if || req.includes(v.if)) ?? { status: 404, headers: { 'Content-Type': 'text/html' }, body: '<html><body><h1>404 Not Found</h1></body></html>' }
    const reason: Record<number, string> = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 429: 'Too Many Requests', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable' }
    const head = [`HTTP/1.1 ${res.status} ${reason[res.status] ?? ''}`.trimEnd(), ...Object.entries(res.headers ?? {}).map(([k, v]) => `${k}: ${v}`)].join('\n') + '\n\n'
    if (method === 'HEAD' || flags.I) return head
    const body = res.body.endsWith('\n') || !res.body ? res.body : res.body + '\n'
    return (flags.i ? head : '') + body
  },
  dig: (args, _s, c) => {
    const words = args.filter((a) => !a.startsWith('@') && !a.startsWith('+') && !a.startsWith('-'))
    const short = args.includes('+short')
    const type = (words.find((w) => /^(A|AAAA|MX|TXT|NS|CNAME|PTR|SOA|SRV|CAA)$/i.test(w)) ?? 'A').toUpperCase()
    const name = words.find((w) => !/^(A|AAAA|MX|TXT|NS|CNAME|PTR|SOA|SRV|CAA)$/i.test(w))
    if (!name) throw new Error('dig: give a name, e.g. dig +short mail.example TXT')
    if (!c.lab?.dns) throw new Error('dig: this project has no lab DNS; work with the evidence files instead')
    const recs = c.lab.dns[`${name} ${type}`] ?? (type === 'A' ? c.lab.dns[name] : undefined)
    if (short) return recs ? join(lines(recs)) : ''
    const status = recs ? 'NOERROR' : 'NXDOMAIN'
    return `; <<>> DiG 9.18 (lab simulation) <<>> ${name} ${type}\n;; status: ${status}\n\n;; ANSWER SECTION:\n${recs ? join(lines(recs).map((r) => `${name}.\t300\tIN\t${type}\t${r}`)) : ''}`
  },
}

Object.assign(COMMANDS, EXTRA)
COMMANDS.egrep = (a, s, c) => COMMANDS.grep(['-E', ...a], s, c)
COMMANDS.zcat = COMMANDS.cat
COMMANDS.nslookup = (a, s, c) => COMMANDS.dig(['+short', ...a], s, c)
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
        const hint = /^(rm|mv|cp|touch|chmod|chown|kill|ssh|scp|wget|nc|ncat|python3?|bash|sh)$/.test(name) ? ' (this lab terminal is read-only: it inspects evidence and lab hosts, it does not change or attack anything)' : name === 'sudo' ? ' (you are a read-only analyst account here)' : name === 'vi' || name === 'nano' || name === 'vim' ? ' (files are read-only evidence)' : ''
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
  const base = resolve(ctx.state.cwd, dirPart || '.', home(ctx))
  const hits = isDir(ctx.files, base) ? listDir(ctx.files, base).filter((x) => x.name.startsWith(word.slice(slash + 1))) : []
  if (hits.length === 1) return before + dirPart + hits[0].name + (hits[0].dir ? '/' : ' ')
  if (hits.length > 1) {
    let p = hits[0].name
    for (const h of hits) while (!h.name.startsWith(p)) p = p.slice(0, -1)
    return before + dirPart + p
  }
  return line
}

