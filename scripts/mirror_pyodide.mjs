// Copies Pyodide into dist/ so the site can run Python without cdn.jsdelivr.net, which some college
// networks block. Run after `npm run build`: node scripts/mirror_pyodide.mjs
//
// - Core (pyodide.js, the WebAssembly binary, the standard library) comes from the pinned `pyodide` npm
//   package, which npm checks against package-lock.json.
// - Packages the challenges import (numpy, pandas, scikit-learn, sqlite3 and their dependencies) are
//   downloaded once at build time and each file is checked against the sha256 in pyodide-lock.json.
// - complete.json is written only when every file is in place; the browser uses the mirror only if it
//   exists, otherwise it falls back to the CDN. A failed download warns but never blocks a deploy.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkgDir = join(root, 'node_modules', 'pyodide')
const version = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8')).version
const out = join(root, 'dist', 'pyodide', `v${version}`)
const source = process.env.PYODIDE_PACKAGES_URL || `https://cdn.jsdelivr.net/pyodide/v${version}/full/`
const WANT = ['numpy', 'pandas', 'scikit-learn', 'sqlite3']
const CORE = ['pyodide.js', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']

const warn = (msg) => { console.log(`::warning::Pyodide mirror skipped: ${msg}. The site will load Python from the CDN.`); process.exit(0) }

if (!existsSync(join(root, 'dist', 'index.html'))) { console.error('Run npm run build first.'); process.exit(1) }
rmSync(join(root, 'dist', 'pyodide'), { recursive: true, force: true })
mkdirSync(out, { recursive: true })
for (const f of CORE) copyFileSync(join(pkgDir, f), join(out, f))

const lock = JSON.parse(readFileSync(join(pkgDir, 'pyodide-lock.json'), 'utf8')).packages
const names = new Set()
const walk = (n) => {
  n = n.toLowerCase()
  if (names.has(n)) return
  if (!lock[n]) warn(`${n} is not in pyodide-lock.json`)
  names.add(n)
  for (const d of lock[n].depends ?? []) walk(d)
}
WANT.forEach(walk)

let bytes = 0
for (const n of names) {
  const { file_name: file, sha256 } = lock[n]
  if (!/^[\w.+-]+$/.test(file)) warn(`unexpected file name ${file}`)
  let buf
  try {
    const res = await fetch(new URL(file, source))
    if (!res.ok) warn(`${file}: HTTP ${res.status}`)
    buf = Buffer.from(await res.arrayBuffer())
  } catch (e) {
    warn(`${file}: ${e.message}`)
  }
  const got = createHash('sha256').update(buf).digest('hex')
  if (got !== sha256) warn(`${file}: sha256 mismatch`)
  writeFileSync(join(out, file), buf)
  bytes += buf.length
}
writeFileSync(join(out, 'complete.json'), JSON.stringify({ version, packages: [...names].sort() }))
console.log(`Pyodide ${version} mirrored to dist/pyodide/v${version}: core + ${names.size} packages (${(bytes / 1e6).toFixed(1)} MB of packages)`)
