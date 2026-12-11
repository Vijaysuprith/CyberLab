// Checks every Industry Project: each ticket's `solve` command, run in the lab shell over the project's files,
// must print the accepted answer; choice tickets need exactly one right option; links must point somewhere real.
// Also unit-tests the shell itself. Run: npx tsx scripts/check_projects.ts (part of npm run check).
import { PROJECTS } from '../src/content/projects'
import { run, parse, complete, resolve, type Ctx } from '../src/lib/shell'
import { readFileSync, readdirSync } from 'node:fs'
import { GLOSSARY } from '../src/content/glossary'

let fail = 0
// challenges.ts uses Vite's import.meta.glob, so find live challenge slugs in the source text instead
const srcText = ['src/content/challenges.ts', 'src/content/data.ts', 'src/content/dsa.ts', ...readdirSync('src/content/packs').map((f) => 'src/content/packs/' + f)]
  .map((f) => readFileSync(f, 'utf8')).join('\n')
const isChallenge = (slug: string) => srcText.includes(`slug: '${slug}'`)
const ok = (name: string, cond: boolean, extra = '') => { if (!cond) fail++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${!cond && extra ? '\n     ' + extra : ''}`) }
const ctxOf = (files: Record<string, string>): Ctx => ({ files, state: { cwd: '/home/analyst', history: [] }, user: 'analyst', host: 'lab' })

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
ok('shell: files are never changed by any command', (() => { const files = { ...F }; const c = ctxOf(files); for (const l of ['sort a.txt', 'tr a b', 'cd /', 'base64 -d a.txt', 'grep x']) run(l, c); return JSON.stringify(files) === JSON.stringify(F) })())

// ---------------------------------------------------------------- projects
const ids = new Set<string>()
for (const p of PROJECTS) {
  ok(`${p.id}: unique id`, !ids.has(p.id)); ids.add(p.id)
  ok(`${p.id}: brief, tickets, debrief, refs`, p.brief.length > 0 && p.tickets.length >= 3 && p.debrief.length > 0 && p.refs.length > 0)
  ok(`${p.id}: has a README in the home folder`, Object.keys(p.files).some((f) => f.startsWith(`/home/${p.user}/`)))
  const all = Object.values(p.files).join('\n')
  // invented addresses only: public IPv4 must come from the documentation ranges (RFC 5737), names from .example
  const ips = [...all.matchAll(/\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b/g)].map((m) => m[0])
  const realLooking = ips.filter((ip) => !/^(10\.|127\.|192\.0\.2\.|198\.51\.100\.|203\.0\.113\.)/.test(ip))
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
        const res = run(t.solve, ctxOf(p.files))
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
