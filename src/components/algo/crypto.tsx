// Cryptography: SHA-256 avalanche effect, Diffie-Hellman key exchange, and a Caesar cipher cracking game.
import { useEffect, useMemo, useState } from 'react'
import { useStepper, Controls, Pseudo, Note, type Frame } from './kit'
import './setB.css'

/* ---------------- Hash avalanche ---------------- */

const hasSubtle = () => typeof globalThis.crypto !== 'undefined' && !!globalThis.crypto.subtle
async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
}
const toHex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
const toBits = (b: Uint8Array) => [...b].flatMap((x) => Array.from({ length: 8 }, (_, k) => (x >> (7 - k)) & 1))

interface Digest { text: string; bytes: Uint8Array; salted: [string, string] }
const SALTS = ['a91f03c7', '5e2db864'] // fixed demo salts; real systems make a new random one per user

function tweak(s: string): { text: string; msg: string } {
  if (!s) return { text: 'a', msg: 'Added the character "a".' }
  const i = Math.floor(Math.random() * s.length)
  const c = s[i]
  let n = 'x'
  if (/[a-y]/i.test(c)) n = String.fromCharCode(c.charCodeAt(0) + 1)
  else if (/[zZ]/.test(c)) n = c === 'z' ? 'a' : 'A'
  else if (/[0-8]/.test(c)) n = String(Number(c) + 1)
  else if (c === '9') n = '0'
  else if (c === 'x') n = 'y'
  return { text: s.slice(0, i) + n + s.slice(i + 1), msg: `Changed character ${i + 1} from "${c}" to "${n}".` }
}

export function HashAvalanche() {
  const [text, setText] = useState('hello world')
  const [h, setH] = useState<{ cur?: Digest; prev?: Digest }>({})
  const [edit, setEdit] = useState('')
  const [err, setErr] = useState(hasSubtle() ? '' : 'Your browser does not expose crypto.subtle here (it needs a secure https:// or localhost page), so the hash cannot be computed.')
  useEffect(() => {
    if (!hasSubtle()) return
    let live = true
    Promise.all([sha256(text), sha256(SALTS[0] + text), sha256(SALTS[1] + text)])
      .then(([b, s1, s2]) => { if (live) setH((old) => ({ prev: old.cur, cur: { text, bytes: b, salted: [toHex(s1), toHex(s2)] } })) })
      .catch((e: unknown) => { if (live) setErr(`Hashing failed: ${String(e)}`) })
    return () => { live = false }
  }, [text])

  const bits = h.cur ? toBits(h.cur.bytes) : []
  const pbits = h.prev ? toBits(h.prev.bytes) : null
  const flips = pbits ? bits.reduce((n, b, k) => n + (b !== pbits[k] ? 1 : 0), 0) : null
  const hex = h.cur ? toHex(h.cur.bytes) : ''
  const phex = h.prev ? toHex(h.prev.bytes) : ''
  return (
    <div className="sb">
      <div className="sb-row">
        <label className="sb-field grow">Text to hash
          <input className="sb-in mono" value={text} maxLength={80} onChange={(e) => { setText(e.target.value); setEdit('') }} aria-label="Text to hash" />
        </label>
        <button className="btn small primary" onClick={() => { const t = tweak(text); setText(t.text); setEdit(t.msg) }}>Change one character</button>
      </div>
      {err ? <p className="sb-badtext" role="alert">{err}</p> : (
        <>
          <div className="sb-hex mono" aria-label="SHA-256 digest in hex">
            {hex.split('').map((c, k) => <span key={k} className={phex && phex[k] !== c ? 'chg' : ''}>{c}</span>)}
          </div>
          <div className="sb-hashgrid-wrap">
            <div className="sb-bits" role="img" aria-label={`256 output bits${flips !== null ? `, ${flips} flipped since the last change` : ''}`}>
              {bits.map((b, k) => <i key={k} className={`${b ? 'on' : ''}${pbits && pbits[k] !== b ? ' flip' : ''}`} />)}
            </div>
            <div className="sb-flipbox">
              <b>{flips ?? '–'}</b>
              <span className="small">of 256 bits flipped{flips !== null ? ` (${Math.round((flips / 256) * 100)}%)` : ''}</span>
              <span className="small muted">{h.prev ? <>from "<span className="mono">{h.prev.text}</span>"</> : 'Change the text to compare.'}</span>
              <span className="small muted">Blue = 1, grey = 0, orange outline = flipped.</span>
            </div>
          </div>
          <Note>{edit ? `${edit} ` : ''}{flips === null ? 'SHA-256 turns any input into 256 bits. Change the text and watch the bits.' : `${flips} bits flipped. A good hash flips about half (around 128) for any change, however small: this is the avalanche effect, so a hash leaks nothing about how close two inputs are.`}</Note>
          <div className="panel">
            <h3>Why salts matter</h3>
            <p className="small">Two users both choose the password above. Without a salt their stored hashes are identical, so cracking one cracks both, and an attacker can look them up in a precomputed table. A random salt per user makes every stored hash different.</p>
            <div className="sb-salt mono small">
              <span>alice, no salt</span><span>{hex.slice(0, 24)}…</span>
              <span>bob, no salt</span><span className="sb-same">{hex.slice(0, 24)}… same!</span>
              <span>alice, salt {SALTS[0]}</span><span>{h.cur?.salted[0].slice(0, 24)}…</span>
              <span>bob, salt {SALTS[1]}</span><span>{h.cur?.salted[1].slice(0, 24)}…</span>
            </div>
            <p className="small muted">Real password storage also uses a deliberately slow hash (Argon2, bcrypt, scrypt or PBKDF2), not one fast SHA-256, so each guess costs the attacker time.</p>
          </div>
        </>
      )}
    </div>
  )
}

/* ---------------- Diffie-Hellman ---------------- */

const PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97]
const modpow = (b: number, e: number, m: number) => { let r = 1n, x = BigInt(b) % BigInt(m), k = BigInt(e); const M = BigInt(m); while (k > 0n) { if (k & 1n) r = (r * x) % M; x = (x * x) % M; k >>= 1n } return Number(r) }
function primitiveRoots(p: number) {
  const n = p - 1, qs: number[] = []
  for (let q = 2, m = n; q <= m; q++) if (m % q === 0) { qs.push(q); while (m % q === 0) m /= q }
  return Array.from({ length: p - 2 }, (_, k) => k + 2).filter((g) => qs.every((q) => modpow(g, n / q, p) !== 1))
}
function arith(b: number, e: number, p: number) {
  const r = modpow(b, e, p)
  const full = BigInt(b) ** BigInt(e)
  const s = full.toString()
  if (s.length <= 12) return `${b}^${e} = ${s} = ${(full / BigInt(p)).toString()}×${p} + ${r}, so ${b}^${e} mod ${p} = ${r}`
  return `${b}^${e} is a ${s.length}-digit number; its remainder mod ${p} is ${r} (computed step by step, never the whole number)`
}

function discreteLog(g: number, A: number, p: number) {
  for (let x = 1; x < p; x++) if (modpow(g, x, p) === A) return x
  return 0
}

interface DFrame extends Frame { step: number }
const D_LINES = [
  'public: prime p and generator g',
  'Alice picks secret a; Bob picks secret b',
  'Alice: A = g^a mod p',
  'Bob:   B = g^b mod p',
  'send A to Bob and B to Alice (in public)',
  'Alice: s = B^a mod p',
  'Bob:   s = A^b mod p',
  'Eve has p, g, A, B: must solve g^x = A (mod p)',
]

function dhFrames(p: number, g: number, a: number, b: number): DFrame[] {
  const A = modpow(g, a, p), B = modpow(g, b, p), sA = modpow(B, a, p)
  const eveX = discreteLog(g, A, p) // Eve tries x = 1, 2, 3, ... until g^x mod p = A, so eveX tries
  return [
    { step: 0, line: 1, note: `Alice and Bob agree in public on p = ${p} (a prime) and g = ${g}. Eve, listening on the channel, sees these too. That is fine.` },
    { step: 1, line: 2, note: `Alice picks a secret a = ${a}. She never sends it anywhere.` },
    { step: 2, line: 2, note: `Bob picks his own secret b = ${b}, also never sent.` },
    { step: 3, line: 3, note: `Alice computes A = ${arith(g, a, p)}.` },
    { step: 4, line: 4, note: `Bob computes B = ${arith(g, b, p)}.` },
    { step: 5, line: 5, note: `They swap: A = ${A} goes to Bob and B = ${B} goes to Alice over the public channel. Eve copies both.` },
    { step: 6, line: 6, note: `Alice combines Bob's public B with her secret: s = ${arith(B, a, p)}.` },
    { step: 7, line: 7, note: `Bob combines Alice's public A with his secret: s = ${arith(A, b, p)}. Same number! Both equal g^(a×b) mod p = g^${a * b} mod ${p} = ${sA}.` },
    { step: 8, line: 8, note: `Eve has p, g, A and B but not a or b. Here p is tiny, so she tries x = 1, 2, 3… and finds g^${eveX} = A after ${eveX} tries. With a 2048-bit p there are more possibilities than atoms in the universe, and no known shortcut is fast enough.` },
  ]
}

export function DiffieHellman() {
  const [p, setP] = useState(23)
  const roots = useMemo(() => primitiveRoots(p), [p])
  const [g0, setG] = useState(5)
  const g = roots.includes(g0) ? g0 : roots[0]
  const [a0, setA] = useState(6)
  const [b0, setB] = useState(15)
  const a = Math.min(Math.max(2, a0), p - 2), b = Math.min(Math.max(2, b0), p - 2)
  const A = modpow(g, a, p), B = modpow(g, b, p), sA = modpow(B, a, p), sB = modpow(A, b, p)
  const eveX = discreteLog(g, A, p) // Eve tries x = 1, 2, 3, ... until g^x mod p = A, so eveX tries

  const frames = useMemo(() => dhFrames(p, g, a, b), [p, g, a, b])
  const st = useStepper(frames)
  const k = st.frame.step
  const sec = (v: number, show: boolean) => (show ? <b className="mono">{v}</b> : <span className="muted">?</span>)
  return (
    <div className="sb">
      <div className="sb-row">
        <label className="sb-field">Prime p
          <select className="sb-in" value={p} onChange={(e) => setP(Number(e.target.value))}>{PRIMES.map((x) => <option key={x} value={x}>{x}</option>)}</select>
        </label>
        <label className="sb-field">Generator g
          <select className="sb-in" value={g} onChange={(e) => setG(Number(e.target.value))} aria-describedby="sb-groots">{roots.map((x) => <option key={x} value={x}>{x}</option>)}</select>
        </label>
        <label className="sb-field">Alice's secret a
          <input className="sb-in sb-num" type="number" min={2} max={p - 2} value={a} onChange={(e) => setA(Number(e.target.value))} />
        </label>
        <label className="sb-field">Bob's secret b
          <input className="sb-in sb-num" type="number" min={2} max={p - 2} value={b} onChange={(e) => setB(Number(e.target.value))} />
        </label>
      </div>
      <p id="sb-groots" className="small muted">Only generators valid for p are listed: powers of g must reach every number from 1 to p−1. Secrets range from 2 to p−2.</p>
      <Controls s={st} />
      <div className="sb-dh">
        <div className="sb-party alice">
          <h3>Alice</h3>
          <div>p = {sec(p, true)}, g = {sec(g, true)}</div>
          <div className="sb-priv">secret a = {sec(a, k >= 1)}</div>
          <div>A = {sec(A, k >= 3)}</div>
          <div>got B = {sec(B, k >= 5)}</div>
          <div className={k >= 6 ? 'sb-key' : ''}>key s = {sec(sA, k >= 6)}</div>
        </div>
        <div className="sb-chan">
          <div className="small muted">public channel</div>
          <div className={`sb-msgline${k === 0 ? ' now' : ''}`}>p = {p}, g = {g}</div>
          <div className={`sb-msgline r${k === 5 ? ' now' : ''}`}>{k >= 5 ? `A = ${A} →` : ' '}</div>
          <div className={`sb-msgline l${k === 5 ? ' now' : ''}`}>{k >= 5 ? `← B = ${B}` : ' '}</div>
          <div className={`sb-eve${k === 8 ? ' now' : ''}`}>
            <b>Eve sees</b>
            <span className="mono small">p={p}, g={g}{k >= 5 ? `, A=${A}, B=${B}` : ''}</span>
            <span className="small">{k >= 8 ? `Brute force: x = ${eveX} after ${eveX} tries` : 'never a, b or s'}</span>
          </div>
        </div>
        <div className="sb-party bob">
          <h3>Bob</h3>
          <div>p = {sec(p, true)}, g = {sec(g, true)}</div>
          <div className="sb-priv">secret b = {sec(b, k >= 2)}</div>
          <div>B = {sec(B, k >= 4)}</div>
          <div>got A = {sec(A, k >= 5)}</div>
          <div className={k >= 7 ? 'sb-key' : ''}>key s = {sec(sB, k >= 7)}</div>
        </div>
      </div>
      <Note>{st.frame.note}</Note>
      <div className="sb-paint" aria-label="Paint mixing analogy">
        <Swatch c="var(--ds)" label="public paint (g)" show />
        <Swatch c="var(--attack)" label="Alice secret" show={k >= 1} />
        <Swatch c="var(--cobalt)" label="Bob secret" show={k >= 2} />
        <Swatch c="color-mix(in oklab, var(--ds), var(--attack))" label="Alice's mix (A)" show={k >= 3} />
        <Swatch c="var(--good)" label="Bob's mix (B)" show={k >= 4} />
        <Swatch c="color-mix(in oklab, var(--attack) 55%, var(--good))" label="shared colour (s)" show={k >= 6} />
      </div>
      <p className="small muted">Paint analogy: each side mixes its secret colour into the public colour and sends the mix. Each then adds its own secret again, so both end with public + Alice + Bob. Mixing is easy; un-mixing a colour to find the secret is hard. That one-way step is what g^a mod p does.</p>
      <Pseudo lines={D_LINES} active={st.frame.line} />
      <p className="small sb-warn">Real systems use 2048-bit or larger groups, or elliptic curves such as X25519 (used in TLS 1.3). Plain Diffie-Hellman also needs authentication (certificates or signatures): otherwise a man in the middle can run one exchange with Alice and another with Bob and read everything.</p>
    </div>
  )
}

const Swatch = ({ c, label, show }: { c: string; label: string; show: boolean }) => (
  <div className={`sb-sw${show ? '' : ' off'}`}><i style={{ background: show ? c : undefined }} /><span className="small">{label}</span></div>
)

/* ---------------- Caesar cracking game ---------------- */

const SENTENCES = [
  'Security is a process, not a product. Attackers only need to find one weakness, but defenders must protect every door.',
  'Never reuse the same password on two websites, because one leak can unlock all of your other accounts.',
  'The firewall logged three thousand failed connections from the same address before midnight.',
  'Julius Caesar shifted every letter in his letters by three places so that his enemies could not read them.',
  'Frequency analysis was described by the Arab scholar Al-Kindi more than eleven hundred years ago.',
  'Only the key should need to stay secret; a good cipher stays safe even when the enemy knows exactly how it works.',
  'Phishing emails often pretend to come from your bank and ask you to confirm your details on a fake website.',
  'Always check the address bar before you type your password, and turn on two factor authentication wherever you can.',
]
const ENGLISH = [8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.77, 4.0, 2.4, 6.7, 7.5, 1.9, 0.095, 6.0, 6.3, 9.1, 2.8, 0.98, 2.4, 0.15, 2.0, 0.074]
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const shift = (s: string, k: number) => s.replace(/[a-z]/gi, (c) => {
  const base = c <= 'Z' ? 65 : 97
  return String.fromCharCode(((c.charCodeAt(0) - base + k + 26 * 2) % 26) + base)
})
function freq(s: string) {
  const n = Array<number>(26).fill(0)
  let tot = 0
  for (const c of s.toUpperCase()) { const k = c.charCodeAt(0) - 65; if (k >= 0 && k < 26) { n[k]++; tot++ } }
  return n.map((x) => (tot ? (x / tot) * 100 : 0))
}
function newPuzzle(prev?: number) {
  let i = Math.floor(Math.random() * SENTENCES.length)
  if (i === prev) i = (i + 1) % SENTENCES.length
  return { i, key: 1 + Math.floor(Math.random() * 25) }
}

export function CaesarCrack() {
  const [pz, setPz] = useState(() => newPuzzle())
  const [guess, setGuess] = useState(0)
  const [tries, setTries] = useState(0)
  const [hint, setHint] = useState(false)
  const cipher = useMemo(() => shift(SENTENCES[pz.i], pz.key), [pz])
  const plain = shift(cipher, -guess)
  const solved = guess === pz.key
  const f = useMemo(() => freq(plain), [plain])
  const cf = useMemo(() => freq(cipher), [cipher])
  const top = cf.indexOf(Math.max(...cf))
  const turn = (g: number) => { const v = ((g % 26) + 26) % 26; if (v !== guess && !solved) setTries((t) => t + 1); if (!solved) setGuess(v) }
  const W = 400, bw = 14, x0 = 18, H = 120
  const maxF = Math.max(14, ...f)
  return (
    <div className="sb">
      <p className="small muted">Ciphertext (every letter moved forward by a secret amount):</p>
      <p className="sb-cipher mono">{cipher}</p>
      <div className="sb-row">
        <div className="sb-dial" role="group" aria-label="Shift dial">
          <button className="btn small" onClick={() => turn(guess - 1)} aria-label="Shift back one less" disabled={solved}>−</button>
          <label className="sb-field">Shift back by: <b className="mono">{guess}</b>
            <input type="range" min={0} max={25} value={guess} onChange={(e) => turn(Number(e.target.value))} disabled={solved} aria-label="Shift amount" />
          </label>
          <button className="btn small" onClick={() => turn(guess + 1)} aria-label="Shift back one more" disabled={solved}>+</button>
        </div>
        <span className="small">Attempts: <b>{tries}</b></span>
        <button className="btn small" onClick={() => setHint(true)} disabled={hint || solved}>Hint</button>
        <button className="btn small" onClick={() => { setPz(newPuzzle(pz.i)); setGuess(0); setTries(0); setHint(false) }}>New puzzle</button>
      </div>
      <div className="sb-alpha mono small" aria-label="Letter mapping">
        {AZ.split('').map((c) => <span key={c}>{c}</span>)}
        {AZ.split('').map((c, k) => <span key={c + 'p'} className="p">{AZ[(k - guess + 26) % 26]}</span>)}
      </div>
      <p className="small muted">Top row: cipher letter. Bottom row: what it becomes with your shift.</p>
      <p className="small muted">Bars: letter counts in your decryption. Short lines: typical English.</p>
      <svg className="sb-svg sb-freq" viewBox={`0 0 ${W} ${H + 34}`} role="img" aria-label="Letter frequencies of your decryption (bars) against typical English (marks)">
        {f.map((v, k) => {
          const x = x0 + k * bw
          const h = (v / maxF) * H, e = (ENGLISH[k] / maxF) * H
          return (
            <g key={k}>
              <rect x={x + 2} y={H - h + 4} width={bw - 4} height={h} rx={2} className={`sb-bar${solved ? ' good' : ''}`} />
              <line x1={x + 1} x2={x + bw - 1} y1={H - e + 4} y2={H - e + 4} className="sb-eng" />
              <text x={x + bw / 2} y={H + 20} fontSize={10} textAnchor="middle" fill="var(--ink-2)" fontFamily="var(--mono)">{AZ[k]}</text>
            </g>
          )
        })}
        <line x1={x0} x2={x0 + 26 * bw} y1={H + 4} y2={H + 4} stroke="var(--rule)" />
      </svg>
      <p className={`sb-plain mono${solved ? ' good' : ''}`} aria-live="polite">{plain}</p>
      {hint && !solved && <p className="small sb-warn">Hint: the most common cipher letter is {AZ[top]}. In English the most common letter is E, so try shifting back by {AZ[top]} − E = {(top - 4 + 26) % 26}.</p>}
      <Note>{solved ? `Cracked in ${tries} attempt${tries === 1 ? '' : 's'}! The key was ${pz.key}. The bars now line up with English: E, T, A and O stand tall, J, Q, X and Z are tiny.` : 'Turn the dial until the bars line up with the English marks and the text reads as a sentence. Watch where E (the tallest mark) is.'}</Note>
      <div className="panel">
        <h3>Frequency analysis</h3>
        <p className="small">A Caesar cipher moves every letter by the same amount, so the shape of the letter counts survives: whatever letter is most common in the ciphertext is probably E. That idea, described by Al-Kindi in the 9th century, breaks any simple substitution cipher. And with only 25 possible shifts, a computer can just try them all.</p>
        <p className="small">Modern ciphers such as AES resist this. They have 2^128 or 2^256 possible keys, mix every bit of the key and the block into every output bit, and are used in modes with a fresh nonce so the same message encrypts differently each time. The ciphertext looks like random noise: every byte value is about equally likely, so there is no shape left to analyse.</p>
      </div>
    </div>
  )
}
