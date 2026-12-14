// Checks every Industry Project: each ticket's `solve` command, run in the lab shell over the project's files,
// must print the accepted answer; choice tickets need exactly one right option; links must point somewhere real.
// Also unit-tests the shell itself. Run: npx tsx scripts/check_projects.ts (part of npm run check).
import { PROJECTS as ALL } from '../src/content/projects'
import type { Project } from '../src/content/projects'
import { run, parse, complete, resolve, sha256, type Ctx } from '../src/lib/shell'
import { pathToFileURL } from 'node:url'
import { resolve as resolvePath } from 'node:path'
import { readFileSync, readdirSync } from 'node:fs'
import { GLOSSARY } from '../src/content/glossary'
import { CATALOG, loadProject } from '../src/content/projects/catalog'

let fail = 0
// challenges.ts uses Vite's import.meta.glob, so find live challenge slugs in the source text instead
const srcText = ['src/content/challenges.ts', 'src/content/data.ts', 'src/content/dsa.ts', ...readdirSync('src/content/packs').map((f) => 'src/content/packs/' + f)]
  .map((f) => readFileSync(f, 'utf8')).join('\n')
const isChallenge = (slug: string) => srcText.includes(`slug: '${slug}'`)
const ok = (name: string, cond: boolean, extra = '') => { if (!cond) fail++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${!cond && extra ? '\n     ' + extra : ''}`) }
const ctxOf = (files: Record<string, string>, p?: Project): Ctx => ({ files, state: { cwd: `/home/${p?.user ?? 'analyst'}`, history: [] }, user: p?.user ?? 'analyst', host: 'lab', lab: p?.lab, date: p?.date })

// `npx tsx scripts/check_projects.ts src/content/projects/foo.ts` checks only the projects exported by that file
// (handy while writing one); with no argument every registered project is checked.
const only = process.argv[2]
let PROJECTS: Project[] = ALL
if (only) {
  const mod = await import(pathToFileURL(resolvePath(only)).href)
  PROJECTS = Object.values(mod).filter((v): v is Project => !!v && typeof v === 'object' && 'tickets' in v)
  if (!PROJECTS.length) { console.log(`No project exported by ${only}`); process.exit(1) }
} else {
  const files = readdirSync('src/content/projects').filter((f) => !['index.ts', 'types.ts'].includes(f) && f.endsWith('.ts'))
  ok(`every project file is registered in index.ts (${files.length - 1} files, ${ALL.length} projects)`, files.length - 1 === ALL.length)
  for (const p of ALL) {
    const m = CATALOG.find((c) => c.id === p.id)
    const same = !!m && m.category === p.category && m.role === p.role && m.company === p.company && m.title === p.title && m.summary === p.summary && m.minutes === p.minutes && m.tickets === p.tickets.length
    ok(`${p.id}: catalog.ts entry matches the project`, same)
  }
  ok('catalog.ts lists no extra projects', CATALOG.length === ALL.length)
  for (const m of CATALOG) ok(`${m.id}: catalog loader returns this project`, (await loadProject(m.id))?.id === m.id)
}

// ---------------------------------------------------------------- shell unit tests
const F = { '/home/analyst/a.txt': 'b 2\na 10\nb 2\nc 1\n', '/home/analyst/sub/x.log': 'one\ntwo\n', '/etc/hosts': '127.0.0.1 localhost\n' }
const sh = (line: string, files = F) => run(line, ctxOf(files)).out
ok('shell: pipes, sort, uniq -c', sh('cat a.txt | sort | uniq -c') === '      1 a 10\n      2 b 2\n      1 c 1\n')
ok('shell: sort -n -k 2 -r', sh('sort -nr -k 2 a.txt') === 'a 10\nb 2\nb 2\nc 1\n')
ok('shell: grep -c, -v, -i, -o', sh('grep -c b a.txt') === '2\n' && sh('grep -v b a.txt') === 'a 10\nc 1\n' && sh('grep -i A a.txt') === 'a 10\n' && sh('grep -oE "[0-9]+" a.txt') === '2\n10\n2\n1\n')
ok('shell: basic grep \\| alternation', sh('grep "a\\|c" a.txt') === 'a 10\nc 1\n')
ok('shell: head/tail -n', sh('head -n 2 a.txt') === 'b 2\na 10\n' && sh('tail -1 a.txt') === 'c 1\n' && sh('tail -n +3 a.txt') === 'b 2\nc 1\n')
ok('shell: cut and awk', sh('cut -d " " -f 2 a.txt | head -2') === '2\n10\n' && sh("awk '{print $2, $1}' a.txt | head -1") === '2 b\n' && sh("awk '/c/ {print $NF}' a.txt") === '1\n')
ok('shell: wc -l', sh('wc -l a.txt') === '4 a.txt\n' && sh('cat a.txt | wc -l') === '4\n' && sh('wc -l a.txt sub/x.log') === '4 a.txt\n2 sub/x.log\n6 total\n')
ok('shell: cd, pwd, ls, relative paths', (() => { const c = ctxOf(F); run('cd sub', c); return run('pwd', c).out === '/home/analyst/sub\n' && run('cat ../a.txt | head -1', c).out === 'b 2\n' && run('ls ..', c).out === 'a.txt  sub/\n' })())
ok('shell: find -name', sh('find / -name "*.log"') === '/home/analyst/sub/x.log\n')
ok('shell: base64 round trip', sh('echo hello | base64 | base64 -d') === 'hello\n')
ok('shell: tr', sh('echo abc | tr a-c x-z') === 'xyz\n' && sh('echo a-b | tr -d -') === 'ab\n')
ok('shell: redirection is refused (read-only)', run('cat a.txt > b.txt', ctxOf(F)).error === true)
ok('shell: command substitution is refused', run('echo $(whoami)', ctxOf(F)).error === true)
ok('shell: unknown command explains itself', /command not found/.test(sh('rm a.txt')))
ok('shell: missing file error', /No such file/.test(sh('cat nope.txt')))
ok('shell: quotes keep spaces and pipes', parse(`grep "a | b" 'c d'`)[0].join('/') === 'grep/a | b/c d')
ok('shell: .. cannot escape the root', resolve('/home', '../../../etc') === '/etc')
ok('shell: tab completion', complete('ca', ctxOf(F)) === 'cat ' && complete('cat su', ctxOf(F)) === 'cat sub/' && complete('cat a', ctxOf(F)) === 'cat a.txt ')
const B = { '/e/img.png': '\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR', '/e/a.txt': 'abc', '/e/x.conf': 'a\nb\nc\nd\n', '/e/y.conf': 'a\nB\nc\nd\ne\n', '/e/s.bin': '\x00\x01secret-key-123\x00\x02ok\x00' }
ok('shell: sha256 of "abc" (FIPS 180-4 test vector)', sha256(new TextEncoder().encode('abc')) === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
ok('shell: sha256 of empty input and of 1,000,000 x "a"', sha256(new Uint8Array(0)) === 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' && sha256(new TextEncoder().encode('a'.repeat(1_000_000))) === 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0')
ok('shell: sha256sum on a file', sh('sha256sum /e/a.txt', B) === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  /e/a.txt\n')
ok('shell: file recognises magic bytes', sh('file /e/img.png /e/a.txt', B) === '/e/img.png: PNG image data\n/e/a.txt: ASCII text\n')
ok('shell: xxd shows raw bytes', sh('xxd -l 4 /e/img.png', B).startsWith('00000000: 8950 4e47'))
ok('shell: strings finds printable runs', sh('strings /e/s.bin', B) === 'secret-key-123\n')
ok('shell: diff', sh('diff /e/x.conf /e/y.conf', B) === '2c2\n< b\n---\n> B\n4a5\n> e\n')
ok('shell: sed -n and s///', sh(`sed -n '2,3p' /e/x.conf`, B) === 'b\nc\n' && sh(`sed 's/b/X/g' /e/x.conf`, B) === 'a\nX\nc\nd\n')
ok('shell: grep -n -A -l -r', sh('grep -n c /e/x.conf', B) === '3:c\n' && sh('grep -A 1 b /e/x.conf', B) === 'b\nc\n' && sh('grep -rl d /e', B) === '/e/x.conf\n/e/y.conf\n')
ok('shell: uniq -d', sh('cat a.txt | sort | uniq -d') === 'b 2\n')
{
  const lab = { scan: { '10.9.0.5': 'PORT   STATE SERVICE\n22/tcp open  ssh' }, http: { 'http://10.9.0.5/': { status: 200, body: 'home' }, 'POST http://10.9.0.5/login': [{ if: 'pass=letmein', status: 302, headers: { Location: '/admin' }, body: '' }, { status: 401, body: 'bad login' }] }, dns: { 'mail.lab.example TXT': '"v=spf1 -all"' } }
  const lc = (l: string) => run(l, { files: {}, state: { cwd: '/home/analyst', history: [] }, user: 'analyst', host: 'lab', lab }).out
  ok('shell: nmap prints the stored scan, refuses hosts outside the lab', lc('nmap -sV 10.9.0.5').includes('22/tcp open') && lc('nmap 8.8.8.8').includes('not part of this lab'))
  const lab3 = { scan: { '10.9.0.0/29': 'Nmap scan report for 10.9.0.2\nHost is up.\nNmap scan report for web (10.9.0.5)\nHost is up.\nNmap done: 8 IP addresses (2 hosts up)' } }
  const ex = run('nmap -sn --exclude 10.9.0.5 10.9.0.0/29', { files: {}, state: { cwd: '/home/analyst', history: [] }, user: 'analyst', host: 'lab', lab: lab3 }).out
  ok('shell: nmap --exclude drops the host and fixes the count', !ex.includes('10.9.0.5') && ex.includes('(1 host up)') && ex.includes('10.9.0.2'))
  ok('shell: curl GET, POST variants, -i, unknown path and host', lc('curl http://10.9.0.5/') === 'home\n' && lc('curl -d "user=a&pass=letmein" http://10.9.0.5/login') === '' && lc('curl -i -X POST -d pass=x http://10.9.0.5/login').startsWith('HTTP/1.1 401 Unauthorized') && lc('curl http://10.9.0.5/nope').includes('404') && /not part of this lab/.test(lc('curl http://example.com/')))
  const lab2 = { http: { 'http://10.9.0.5/s?q=*': [{ if: "'", status: 500, body: 'syntax error' }, { status: 200, body: 'results' }] } }
  const lc2 = (l: string) => run(l, { files: {}, state: { cwd: '/home/analyst', history: [] }, user: 'analyst', host: 'lab', lab: lab2 }).out
  ok('shell: curl wildcard routes and URL-matched variants', lc2('curl "http://10.9.0.5/s?q=books"') === 'results\n' && lc2(`curl "http://10.9.0.5/s?q=a'"`) === 'syntax error\n')
  ok('shell: dig +short with a type', lc('dig +short mail.lab.example TXT') === '"v=spf1 -all"\n' && lc('dig +short nothing.example') === '')
}
ok('shell: files are never changed by any command', (() => { const files = { ...F }; const c = ctxOf(files); for (const l of ['sort a.txt', 'tr a b', 'cd /', 'base64 -d a.txt', 'grep x']) run(l, c); return JSON.stringify(files) === JSON.stringify(F) })())

// ---------------------------------------------------------------- projects
const ids = new Set<string>()
for (const p of PROJECTS) {
  ok(`${p.id}: unique id`, !ids.has(p.id)); ids.add(p.id)
  ok(`${p.id}: brief, tickets, debrief, refs`, p.brief.length > 0 && p.tickets.length >= 3 && p.debrief.length > 0 && p.refs.length > 0)
  ok(`${p.id}: category, report name and date`, ['network', 'attack', 'defence', 'forensics'].includes(p.category) && !!p.reportName && !!p.date)
  ok(`${p.id}: says where and why this work is done (who, when, 2+ reasons)`, p.where.who.length > 20 && p.where.when.length > 20 && p.where.why.length >= 2)
  if (p.category === 'attack') ok(`${p.id}: attack projects state their scope and rules of engagement`, (p.scope?.length ?? 0) >= 2)
  if (p.lab?.http) for (const k of Object.keys(p.lab.http)) {
    let host = ''
    try { host = new URL(k.replace(/^[A-Z]+ /, '').replace(/\*$/, '')).hostname } catch { /* reported below */ }
    ok(`${p.id}: lab URL ${k} is a lab host`, /^(10\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)/.test(host) || host.endsWith('.example') || host.endsWith('.internal'))
  }
  ok(`${p.id}: has a README in the home folder`, Object.keys(p.files).some((f) => f.startsWith(`/home/${p.user}/`)))
  const all = Object.values(p.files).join('\n') + '\n' + JSON.stringify(p.lab ?? {})
  // invented addresses only: public IPv4 must come from the documentation ranges (RFC 5737), names from .example
  const ips = [...all.matchAll(/\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g)].map((m) => m[0])
  const realLooking = ips.filter((ip) => !/^(0\.0\.0\.0$|10\.|127\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)/.test(ip))
  ok(`${p.id}: only private or documentation IP addresses`, realLooking.length === 0, realLooking.slice(0, 5).join(', '))
  const hosts = [...all.matchAll(/\b([a-z0-9-]+\.)+([a-z]{2,})\b/g)].map((m) => m[0]).filter((h) => /\.(com|in|net|org|io|co)$/.test(h))
  ok(`${p.id}: no real-looking domains (use .example)`, hosts.length === 0, [...new Set(hosts)].slice(0, 5).join(', '))
  const tids = new Set<string>()
  for (const t of p.tickets) {
    const name = `${p.id} ${t.id}`
    ok(`${name}: unique ticket id`, !tids.has(t.id)); tids.add(t.id)
    ok(`${name}: body, 2+ hints, review, report`, t.body.length > 0 && t.hints.length >= 2 && !!t.review && !!t.report)
    if (t.answer.kind === 'choice') {
      ok(`${name}: exactly one right option, each explained`, t.answer.options.filter((o) => o.right).length === 1 && t.answer.options.every((o) => o.why.length > 20))
    } else {
      const a = t.answer
      ok(`${name}: has a solve command`, !!t.solve)
      if (t.solve) {
        const res = run(t.solve, ctxOf(p.files, p))
        const hit = !res.error && a.accept.some((x) => res.out.toLowerCase().includes(x.toLowerCase()))
        ok(`${name}: solve command prints the answer`, hit, `ran: ${t.solve}\n     got: ${res.out.slice(0, 300)}`)
      }
      for (const n of a.near ?? []) ok(`${name}: near-miss "${n.answer}" is not an accepted answer`, !a.accept.map((x) => x.toLowerCase()).includes(n.answer.toLowerCase()))
    }
  }
  for (const s of p.skills) {
    const okLink = s.href.startsWith('#c-') ? isChallenge(s.href.slice(3)) : s.href.startsWith('#term-') ? GLOSSARY.some((g) => g.id === s.href.slice(6)) : false
    ok(`${p.id}: skill link ${s.href} exists`, okLink)
  }
  for (const r of p.refs) ok(`${p.id}: ref is https`, r.url.startsWith('https://'))
}

console.log(fail ? `\n${fail} project check(s) failed` : `\nAll ${PROJECTS.length} project(s) pass`)
process.exit(fail ? 1 : 0)
