// Checks every Skill Quest: stage content is complete, each Arena round is answerable, SQL rounds and the
// SQL boss really work against the lab engine (src/lib/minisql.ts), the phishing boss is consistent,
// links are https and "keep going" challenges exist. Run: npx tsx scripts/check_quests.ts (part of npm run check).
import { readFileSync, readdirSync } from 'node:fs'
import { QUESTS } from '../src/content/quests'
import { where, type Row } from '../src/lib/minisql'

let fail = 0
const ok = (name: string, cond: boolean, extra = '') => { if (!cond) fail++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${!cond && extra ? '\n     ' + extra : ''}`) }
const srcText = ['src/content/challenges.ts', 'src/content/data.ts', 'src/content/dsa.ts', ...readdirSync('src/content/packs').map((f) => 'src/content/packs/' + f)]
  .map((f) => readFileSync(f, 'utf8')).join('\n')
const login = (clause: string, rows: Row[]) => { try { return where(clause, rows)[0] } catch { return undefined } }

const files = readdirSync('src/content/quests').filter((f) => !['index.ts', 'types.ts'].includes(f) && f.endsWith('.ts'))
ok(`every quest file is registered (${files.length} files, ${QUESTS.length} quests)`, files.length === QUESTS.length)
ok('quest ids are unique', new Set(QUESTS.map((q) => q.id)).size === QUESTS.length)

for (const q of QUESTS) {
  const t = (s: string) => `${q.id}: ${s}`
  ok(t('id is a slug'), /^[a-z0-9-]{3,40}$/.test(q.id))
  ok(t('3 to 8 lesson cards, each with text'), q.learn.length >= 3 && q.learn.length <= 8 && q.learn.every((c) => c.title && c.body.length))
  const cast = new Set(q.cast.map((c) => c.id))
  ok(t('two different people in the story'), cast.size === 2)
  ok(t('story has 8+ panels and every speaker is in the cast'), q.story.length >= 8 && q.story.every((p) => 'scene' in p || cast.has(p.who)), JSON.stringify(q.story.find((p) => !('scene' in p) && !cast.has(p.who))))
  ok(t('both people speak'), [...cast].every((id) => q.story.some((p) => !('scene' in p) && p.who === id)))
  ok(t('Arena has 6 to 12 rounds'), q.arena.length >= 6 && q.arena.length <= 12)
  ok(t('Arena mixes at least 3 round kinds'), new Set(q.arena.map((r) => r.kind)).size >= 3)
  q.arena.forEach((r, i) => {
    const n = t(`round ${i + 1} (${r.kind})`)
    ok(`${n} has a question and an explanation`, !!r.q && r.why.length > 20)
    if (r.kind === 'choice') ok(`${n}: 3-4 options, exactly one right`, r.options.length >= 3 && r.options.length <= 4 && r.options.filter((o) => o.right).length === 1)
    if (r.kind === 'spot') ok(`${n}: bad lines exist`, r.bad.length >= 1 && r.bad.every((b) => b >= 0 && b < r.lines.length) && r.lines.length >= 3)
    if (r.kind === 'order') ok(`${n}: 3-6 distinct steps`, r.items.length >= 3 && r.items.length <= 6 && new Set(r.items).size === r.items.length)
    if (r.kind === 'type') ok(`${n}: accepted answers`, r.accept.length >= 1 && r.accept.every((a) => a.trim()))
    if (r.kind === 'sql') {
      const u = login(r.template.replace('{u}', r.example), r.rows)
      ok(`${n}: example logs in as ${r.goal}`, String(u?.username) === r.goal, `got ${JSON.stringify(u)}`)
      ok(`${n}: goal is not the first row (OR 1=1 alone must not win)`, String(r.rows[0].username) !== r.goal)
      ok(`${n}: a plain wrong password fails`, !login(r.template.replace('{u}', r.goal), r.rows))
    }
  })
  const b = q.boss
  ok(t('boss has a title, brief and win text'), !!b.title && b.brief.length >= 2 && !!b.win)
  if (b.lab.kind === 'sqli-portal') {
    const L = b.lab
    const clause = (u: string, p: string) => L.template.replace('{u}', u).replace('{p}', p)
    const real = L.rows.find((r) => r.username === L.goal)
    ok(t('boss: example payload logs in as the goal without the password'), !!real && String(login(clause(L.example.u, L.example.p), L.rows)?.username) === L.goal && L.example.p !== real?.password)
    ok(t("boss: ' OR 1=1 -- lands on a different user (the twist)"), String(login(clause("' OR 1=1 --", 'x'), L.rows)?.username) !== L.goal)
    ok(t('boss: the real password works and a wrong one fails'), !!real && String(login(clause(L.goal, String(real.password)), L.rows)?.username) === L.goal && !login(clause(L.goal, 'nope'), L.rows))
    ok(t('boss: 3-5 fixes, exactly one right, each explained'), L.fixes.length >= 3 && L.fixes.length <= 5 && L.fixes.filter((f) => f.right).length === 1 && L.fixes.every((f) => f.why.length > 20))
  } else {
    const L = b.lab
    ok(t('boss: 4-8 emails with unique ids'), L.inbox.length >= 4 && L.inbox.length <= 8 && new Set(L.inbox.map((e) => e.id)).size === L.inbox.length)
    ok(t('boss: at least one safe and one phish'), L.inbox.some((e) => e.verdict === 'safe') && L.inbox.some((e) => e.verdict === 'phish'))
    for (const e of L.inbox) {
      ok(t(`email ${e.id}: phish has flags, safe has none`), e.verdict === 'phish' ? e.flags.length >= 1 : e.flags.length === 0)
      ok(t(`email ${e.id}: has headers and a debrief`), e.headers.length >= 2 && e.debrief.length > 30)
      const domains = [e.addr, e.replyTo ?? '', ...e.body.flat().map((p) => (typeof p === 'string' ? '' : p.href))].join(' ')
      ok(t(`email ${e.id}: only reserved .example domains`), !/[a-z0-9-]+\.(com|in|net|org|io|co)\b(?!\.)/i.test(domains.replace(/[a-z0-9.-]+\.example(\.[a-z]+)?/gi, '')), domains)
      if (e.flags.includes('reply-to')) ok(t(`email ${e.id}: reply-to flag has a different Reply-To`), !!e.replyTo && e.replyTo !== e.addr)
      if (e.flags.includes('auth-fail')) ok(t(`email ${e.id}: auth-fail flag shows a fail in headers`), e.headers.some((h) => /=fail/.test(h)))
      if (e.flags.includes('attachment')) ok(t(`email ${e.id}: attachment flag has an attachment`), !!e.attachment)
    }
  }
  ok(t('keep-going challenges exist'), q.next.length >= 1 && q.next.every((s) => srcText.includes(`slug: '${s}'`)), q.next.filter((s) => !srcText.includes(`slug: '${s}'`)).join(', '))
  ok(t('2+ sources, all https'), q.refs.length >= 2 && q.refs.every((r) => r.url.startsWith('https://')))
}

console.log(fail ? `\n${fail} quest check(s) failed` : `\nAll ${QUESTS.length} quests passed`)
process.exit(fail ? 1 : 0)
