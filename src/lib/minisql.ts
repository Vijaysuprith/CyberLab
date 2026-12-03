// A tiny SQLite-flavoured WHERE-clause engine for the in-browser lab target.
// It supports exactly what a login-bypass lab needs: strings, numbers, columns,
// = == != <>, AND / OR / NOT, parentheses, -- comments and ; terminators,
// and produces SQLite-style error messages.

type Tok = { k: 'str' | 'num' | 'id' | 'kw' | 'op'; v: string; at: number }
export type Row = Record<string, string | number>

export class SqlError extends Error {}

export function tokenize(src: string): { toks: Tok[]; commentAt: number } {
  const toks: Tok[] = []
  let i = 0
  let commentAt = -1
  while (i < src.length) {
    const ch = src[i]
    if (/\s/.test(ch)) { i++; continue }
    if (src.startsWith('--', i)) { commentAt = i; break }
    if (ch === "'") {
      let j = i + 1, s = ''
      for (;;) {
        if (j >= src.length) throw new SqlError(`unrecognized token: "${src.slice(i, i + 20)}"`)
        if (src[j] === "'") {
          if (src[j + 1] === "'") { s += "'"; j += 2; continue }
          break
        }
        s += src[j++]
      }
      toks.push({ k: 'str', v: s, at: i })
      i = j + 1
      continue
    }
    if (/[0-9]/.test(ch)) {
      const m = /^[0-9]+(\.[0-9]+)?/.exec(src.slice(i))!
      toks.push({ k: 'num', v: m[0], at: i }); i += m[0].length; continue
    }
    if (/[A-Za-z_]/.test(ch)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i))!
      const up = m[0].toUpperCase()
      toks.push({ k: ['AND', 'OR', 'NOT'].includes(up) ? 'kw' : 'id', v: ['AND', 'OR', 'NOT'].includes(up) ? up : m[0], at: i })
      i += m[0].length; continue
    }
    const two = src.slice(i, i + 2)
    if (['==', '!=', '<>'].includes(two)) { toks.push({ k: 'op', v: two, at: i }); i += 2; continue }
    if ('=();'.includes(ch)) { toks.push({ k: 'op', v: ch, at: i }); i++; continue }
    throw new SqlError(`unrecognized token: "${ch}"`)
  }
  return { toks, commentAt }
}

const num = (v: string | number) => (typeof v === 'number' ? v : parseFloat(v) || 0)

export function where(src: string, rows: Row[]): Row[] {
  const { toks } = tokenize(src)
  let p = 0
  const peek = () => toks[p]
  const near = () => (peek() ? `near "${peek().v}": syntax error` : 'incomplete input')

  type Ev = (r: Row) => string | number
  const primary = (): Ev => {
    const t = peek()
    if (!t) throw new SqlError('incomplete input')
    p++
    if (t.k === 'str') return () => t.v
    if (t.k === 'num') return () => Number(t.v)
    if (t.k === 'id') {
      const col = t.v.toLowerCase()
      if (!(col in rows[0])) throw new SqlError(`no such column: ${t.v}`)
      return (r) => r[col]
    }
    if (t.v === '(') {
      const e = orExpr()
      if (peek()?.v !== ')') throw new SqlError(near())
      p++
      return e
    }
    p--
    throw new SqlError(near())
  }
  const cmp = (): Ev => {
    const a = primary()
    const op = peek()
    if (op && op.k === 'op' && ['=', '==', '!=', '<>'].includes(op.v)) {
      p++
      const b = primary()
      const eq = (r: Row) => { const x = a(r), y = b(r); return typeof x === typeof y && x === y }
      return op.v === '=' || op.v === '==' ? (r) => (eq(r) ? 1 : 0) : (r) => (eq(r) ? 0 : 1)
    }
    return a
  }
  const notExpr = (): Ev => {
    if (peek()?.v === 'NOT') { p++; const e = notExpr(); return (r) => (num(e(r)) ? 0 : 1) }
    return cmp()
  }
  const andExpr = (): Ev => {
    let e = notExpr()
    while (peek()?.v === 'AND') { p++; const l = e, rr = notExpr(); e = (r) => (num(l(r)) && num(rr(r)) ? 1 : 0) }
    return e
  }
  const orExpr = (): Ev => {
    let e = andExpr()
    while (peek()?.v === 'OR') { p++; const l = e, rr = andExpr(); e = (r) => (num(l(r)) || num(rr(r)) ? 1 : 0) }
    return e
  }

  const e = orExpr()
  if (peek()?.v === ';') {
    p++
    if (peek()) throw new SqlError('You can only execute one statement at a time.')
  }
  if (peek()) throw new SqlError(near())
  return rows.filter((r) => num(e(r)))
}
