// Database permission tests: runs the real migration in PGlite (Postgres in WebAssembly)
// and checks every rule in docs/ROLES.md from the point of view of each role.
// Run: npm run test:db
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'

const root = new URL('../supabase/', import.meta.url)
const db = new PGlite()
await db.exec(readFileSync(new URL('local_bootstrap.sql', root), 'utf8'))
try {
  // each file is its own run, as in the Supabase SQL editor (0006 adds an enum value 0007 uses)
  for (const m of ['0001_community.sql', '0002_profiles_solutions.sql', '0003_fields.sql', '0004_dsa_profiles.sql', '0005_content_plan.sql', '0006_owner_role.sql', '0007_owner_dashboard.sql', '0008_learner_counts.sql', '0009_challenge_editor.sql', '0010_security_fixes.sql', '0011_editor_plan_kinds.sql', '0012_balanced_trees.sql', '0013_cloud_premium.sql', '0014_follows_achievements.sql', '0015_activity_progress.sql', '0016_field_passes.sql', '0017_cloud_batch2.sql', '0018_payments.sql']) await db.exec(readFileSync(new URL('migrations/' + m, root), 'utf8'))
}
catch (e) { console.error('Migration failed:', e.message); process.exit(1) }

let pass = 0, fail = 0
const ok = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`) }

async function as(uid, sql, params = []) {
  await db.exec('reset role')
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid || ''])
  await db.exec(uid === 'anon' ? 'set role anon' : uid === 'service' ? 'set role service_role' : 'set role authenticated')
  try { return await db.query(sql, params) } finally { await db.exec('reset role') }
}
async function rejects(name, uid, sql, params, match) {
  try { await as(uid, sql, params); ok(`${name} (expected an error, got none)`, false) }
  catch (e) { ok(name, !match || new RegExp(match, 'i').test(e.message)); if (match && !new RegExp(match, 'i').test(e.message)) console.log('     got:', e.message) }
}
const call = async (uid, fn, args = '') => (await as(uid, `select public.${fn}(${args}) as r`)).rows[0].r
const user = async (name) => (await db.query(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`, [`${name}@test.local`, { display_name: name }])).rows[0].id

const SUPER = await user('Vijay'), ADMIN = await user('Meera'), DEV = await user('Rahul'), S1 = await user('Asha'), S2 = await user('Kiran')
await db.query(`update public.profiles set role = 'super_admin' where id = $1`, [SUPER])
await db.query(`update public.profiles set role = 'admin' where id = $1`, [ADMIN])
await db.query(`update public.profiles set role = 'developer' where id = $1`, [DEV])

// accounts and roles
ok('new sign-ups become students', (await call(S1, 'get_me')).role === 'student')
await rejects('student cannot raise own role by update', S1, `update public.profiles set role = 'super_admin' where id = $1`, [S1], 'permission denied')
await as(S1, `update public.profiles set display_name = 'Asha R' where id = $1`, [S1])
ok('student can rename themselves', (await call(S1, 'get_me')).display_name === 'Asha R')
await as(S1, `update public.profiles set display_name = 'hacked' where id = $1`, [S2])
ok("student cannot rename someone else", (await call(S2, 'get_me')).display_name === 'Kiran')
await rejects('student cannot call set_user_role', S1, `select public.set_user_role($1, 'developer')`, [S2], 'only admins')
await rejects('anonymous visitors cannot read profiles', 'anon', `select * from public.profiles`, [], 'permission denied')

await as(S2, `insert into public.developer_applications (note) values ('I write detection rules for fun')`)
ok('admin sees developer applications', (await call(ADMIN, 'list_applications')).length === 1)
await rejects('student cannot list users', S1, `select public.list_users('')`, [], 'admin role')
ok('admin can list users', (await call(ADMIN, 'list_users', "''")).length === 5)
await call(ADMIN, 'decide_application', `'${S2}', true`)
ok('approving an application makes a developer', (await call(S2, 'get_me')).role === 'developer')
await rejects('admin cannot create admins', ADMIN, `select public.set_user_role($1, 'admin')`, [S1], 'super admin')
await rejects('admin cannot demote another admin or super admin', ADMIN, `select public.set_user_role($1, 'student')`, [SUPER], 'super admin')
await rejects('nobody can change their own role', SUPER, `select public.set_user_role($1, 'student')`, [SUPER], 'own role')
await call(SUPER, 'set_user_role', `'${S2}', 'student'`)
ok('super admin can change roles', (await call(S2, 'get_me')).role === 'student')
ok('role changes are audited', (await call(SUPER, 'list_audit')).filter((a) => a.action === 'role.change').length === 2)
ok('students cannot read the audit log', (await call(S1, 'list_audit')).length === 0)
ok('admins see only their own audit entries', (await call(ADMIN, 'list_audit')).every((a) => a.actor === 'Meera'))

// proposals
await as(S1, `insert into public.proposals (title, body, side, track) values ('Detect DNS tunnelling', 'Give students a pcap with dnscat2 traffic and ask them to find the tunnel.', 'forensics', 'Forensics')`)
const P = (await call(S1, 'list_proposals'))[0]
ok('students can post proposals', P && P.status === 'open')
await rejects('students cannot post an already-adopted proposal', S1, `insert into public.proposals (title, body, side, track, status) values ('Sneaky idea!', 'This tries to skip the review queue entirely.', 'attack', 'Web security', 'adopted')`, [], 'permission denied')
await rejects('authors cannot change proposal status', S1, `update public.proposals set status = 'adopted' where id = $1`, [P.id], 'permission denied')
await rejects('students cannot adopt proposals', S1, `select public.adopt_proposal($1, 'dns-tunnel')`, [P.id], 'developer role')
await as(S2, `insert into public.proposal_votes (proposal_id) values ($1)`, [P.id])
await as(S2, `insert into public.comments (target_kind, target_id, body) values ('proposal', $1, 'Yes please, with a hint about TXT records')`, [String(P.id)])
const P2 = await call(S2, 'get_proposal', P.id)
ok('votes and comments show on the proposal', P2.votes === 1 && P2.voted && P2.comments.length === 1)
const adopted = await call(DEV, 'adopt_proposal', `${P.id}, 'dns-tunnel-hunt'`)
ok('developer adopts a proposal into a draft', adopted.ok && (await call(S1, 'get_proposal', P.id)).status === 'adopted')
await rejects('students cannot create drafts', S1, `insert into public.drafts (slug, title) values ('x-draft', 'My own draft')`, [], 'row-level security')
// a complete challenge, as the in-app editor saves it (migration 0009)
const VALID = {
  domain: 'cyber', side: 'forensics', track: 'Forensics', level: 'Medium', minutes: 25, kind: 'code',
  summary: 'Spot DNS tunnelling by the length and randomness of subdomains.',
  lesson: ['Attackers can hide data inside DNS lookups.', 'Each lookup carries a chunk in a long subdomain.'],
  hood: { text: ['A DNS name is labels of up to 63 bytes each.'] },
  task: { statement: ['Write suspicious(names) that returns the names whose first label is longer than 30 characters.'], example: 'suspicious(["a.com"]) -> []', rules: ['Return them in input order'] },
  hints: ['Split on the dot.', 'Look at the first label only.', 'Compare its length with 30.'],
  flip: { title: 'How attackers get around this', points: ['Shorter chunks', 'Slower, spread-out lookups'] },
  industry: { incidents: [], tools: ['Zeek'], refs: [{ label: 'RFC 1035', url: 'https://www.rfc-editor.org/rfc/rfc1035' }] },
  editorial: ['One pass over the list, checking the first label.'],
  starter: 'def suspicious(names):\n    return []\n',
  tests: '__t("long label", lambda: None if suspicious(["' + 'a'.repeat(40) + '.x.com"]) else (_ for _ in ()).throw(AssertionError("should flag it")))\n__t("short", lambda: None, True)\n',
  solution: 'def suspicious(names):\n    return [n for n in names if len(n.split(".")[0]) > 30]\n',
}
await rejects('an incomplete draft cannot go to review', DEV, `select public.submit_draft($1)`, [adopted.draft], 'fix these first')
await as(DEV, `update public.drafts set content = $2 where id = $1`, [adopted.draft, VALID])
await rejects('a draft cannot go to review before its checks run', DEV, `select public.submit_draft($1)`, [adopted.draft], 'run the checks')
await rejects('students cannot record checks', S1, `select public.record_draft_check($1, true)`, [adopted.draft], 'developer role')
await call(DEV, 'record_draft_check', `${adopted.draft}, true`)
await as(DEV, `update public.drafts set content = jsonb_set(content, '{solution}', '"def suspicious(names): return names"') where id = $1`, [adopted.draft])
await rejects('changing the code after a check needs a new check', DEV, `select public.submit_draft($1)`, [adopted.draft], 'run the checks')
await as(DEV, `update public.drafts set content = $2 where id = $1`, [adopted.draft, VALID])
await call(DEV, 'record_draft_check', `${adopted.draft}, true`)
await call(DEV, 'submit_draft', adopted.draft)
await rejects('developers cannot publish', DEV, `select public.review_draft($1, true)`, [adopted.draft], 'admin role')
await rejects('admins must run the checks themselves before publishing', ADMIN, `select public.review_draft($1, true)`, [adopted.draft], 'run the checks yourself')
await call(ADMIN, 'record_draft_check', `${adopted.draft}, true`)
await call(ADMIN, 'review_draft', `${adopted.draft}, true, 'Nice one'`)
ok('admin publishes a draft', (await call(S1, 'get_proposal', P.id)).draft.status === 'published')

// reviews need an attempt
await rejects('cannot review a challenge you never attempted', S2, `insert into public.reviews (slug, rating, difficulty) values ('salted-passwords', 1, 'too hard')`, [], 'row-level security')
await call(S2, 'record_submission', `'salted-passwords', 3, 8, array['Uses at least 100,000 iterations']`)
await as(S2, `insert into public.reviews (slug, rating, difficulty, body) values ('salted-passwords', 4, 'about right', 'Great intro')`)
ok('review after an attempt works', (await call(S1, 'list_reviews', "'salted-passwords'")).length === 1)
ok('rating summary', (await call(S1, 'rating_summary'))['salted-passwords'].avg == 4)
await rejects('students cannot see challenge stats', S1, `select public.challenge_stats()`, [], 'developer role')
ok('admins see stats with most-failed test', (await call(ADMIN, 'challenge_stats'))['salted-passwords'].most_failed === 'Uses at least 100,000 iterations')

// chat: spoiler guard, DMs, rate limit, mute, reports, moderation
const ch = (await call(S1, 'challenge_channel', `'salted-passwords', 'Store passwords with salted PBKDF2'`)).id
await call(S1, 'record_submission', `'salted-passwords', 8, 8`)
await as(S1, `insert into public.messages (channel_id, body) values ($1, 'Stuck? Think about where the salt is stored.')`, [ch])
await as(S1, 'insert into public.messages (channel_id, body) values ($1, $2)', [ch, 'My answer:\n```python\nsalt = os.urandom(16)\n```'])
let seen = await call(S2, 'list_messages', ch)
ok('code is hidden from people who have not solved it', seen.messages.length === 1 && seen.hidden_code === 1)
ok('developers can see code to help', (await call(DEV, 'list_messages', ch)).messages.length === 2)
await call(S2, 'record_submission', `'salted-passwords', 8, 8`)
ok('code appears once you solve it', (await call(S2, 'list_messages', ch)).messages.length === 2)

ok('students can find each other by name', (await call(S1, 'find_people', "'kir'"))[0]?.display_name === 'Kiran')
const dm = (await call(S1, 'open_dm', `'${S2}'`)).id
await as(S1, `insert into public.messages (channel_id, body) values ($1, 'hey, want to pair on the lab?')`, [dm])
ok('both people see the DM', (await call(S2, 'list_messages', dm)).messages.length === 1)
ok('others cannot see the DM', (await call(DEV, 'list_messages', dm)).messages.length === 0)
await rejects('outsiders cannot post into a DM', DEV, `insert into public.messages (channel_id, body) values ($1, 'hi')`, [dm], 'row-level security')
await as(S2, `insert into public.blocks (blocked) values ($1)`, [S1])
await rejects('blocked users cannot message', S1, `insert into public.messages (channel_id, body) values ($1, 'hello?')`, [dm], 'cannot message')

const gen = (await as(S1, `select id from public.channels where key = 'track:general'`)).rows[0].id
for (let i = 0; i < 7; i++) await as(S1, `insert into public.messages (channel_id, body) values ($1, $2)`, [gen, `msg ${i}`])
await rejects('rate limit: 11th message in a minute is refused', S1, `insert into public.messages (channel_id, body) values ($1, 'one too many')`, [gen], 'slow down')

const bad = (await as(DEV, `insert into public.messages (channel_id, body) values ($1, 'rude message') returning id`, [gen])).rows[0].id
await as(S2, `insert into public.reports (target_kind, target_id, reason) values ('message', $1, 'Rude to beginners')`, [String(bad)])
const reps = await call(ADMIN, 'list_reports', "'open'")
ok('reports reach admins with a snapshot', reps.length === 1 && reps[0].snapshot === 'rude message')
ok('students cannot see others\' reports', (await call(S1, 'list_reports', "'open'")).length === 0)
await call(ADMIN, 'moderate', `'message', '${bad}', true`)
ok('hidden message disappears for students', !(await call(S2, 'list_messages', gen)).messages.some((m) => m.id == bad))
ok('admins still see hidden content', (await call(ADMIN, 'list_messages', gen)).messages.some((m) => m.id == bad && m.hidden))
await call(ADMIN, 'resolve_report', `${reps[0].id}, 'Hidden and warned'`)
await call(ADMIN, 'mute_user', `'${S2}', 60`)
await rejects('muted users cannot post', S2, `insert into public.messages (channel_id, body) values ($1, 'hi')`, [gen], 'row-level security')
await rejects('admins cannot mute admins', ADMIN, `select public.mute_user($1, 60)`, [SUPER], 'super admin')

// settings
await rejects('admins cannot change platform settings', ADMIN, `select public.set_setting('chat_enabled', 'false')`, [], 'super_admin role')
await call(SUPER, 'set_setting', `'signups_enabled', 'false'`)
let blocked = false
try { await user('Late') } catch (e) { blocked = /closed/.test(e.message) }
ok('super admin can close sign-ups', blocked)
ok('platform stats for admins', (await call(ADMIN, 'platform_stats')).users.student === 2)

// 0002: catalog, solutions, profiles, leaderboard, hardening
await db.query(`update public.settings set value = 'true' where key = 'signups_enabled'`)
await rejects('submissions only for known challenges', S1, `select public.record_submission('made-up-challenge', 1, 1)`, [], 'unknown challenge')
await rejects('results must be sane', S1, `select public.record_submission('dns-exfil-hunt', 5, 1)`, [], 'bad result')
await rejects('cannot share a solution before solving', DEV, `insert into public.solutions (slug, code) values ('dns-exfil-hunt', 'print(1)')`, [], 'row-level security')
await as(S1, `insert into public.solutions (slug, code, explanation) values ('salted-passwords', 'def hash_password(p): ...', 'Store salt with the hash')`)
const late = await user('Nina')
const sol = await call(late, 'list_solutions', "'salted-passwords'")
ok('solutions are hidden from people who have not solved it', sol.items.length === 0 && sol.can_read === false)
ok('non-solvers still see how many solutions exist', (await call(late, 'solution_count', "'salted-passwords'")) === 1)
ok('solvers can read solutions', (await call(S2, 'list_solutions', "'salted-passwords'")).items.length === 1)
await as(S2, `insert into public.solution_votes (author_id, slug) values ($1, 'salted-passwords')`, [S1])
await rejects('cannot upvote your own solution', S1, `insert into public.solution_votes (author_id, slug) values ($1, 'salted-passwords')`, [S1], 'row-level security')
ok('solution votes count', (await call(S2, 'list_solutions', "'salted-passwords'")).items[0].votes === 1)
const prof = await call(late, 'public_profile', `'${S1}'`)
ok('public profile shows points from the catalog', prof.points === 100 && prof.solved.length === 1 && prof.solutions_shared === 1)
ok('leaderboard ranks by points', (await call(late, 'leaderboard'))[0].points >= 100)
await rejects('anonymous visitors get no leaderboard', 'anon', `select public.leaderboard()`, [], 'permission denied')
await rejects('students cannot take reserved names', S1, `update public.profiles set display_name = 'Admin Asha' where id = $1`, [S1], 'reserved')
const sneaky = (await db.query(`insert into auth.users (email, raw_user_meta_data) values ('x@test.local', '{"display_name":"CyberCode Support"}') returning id`)).rows[0].id
ok('sign-ups with reserved names get a neutral name', (await call(sneaky, 'get_me')).display_name.startsWith('learner-'))
for (let i = 0; i < 6; i++) await as(late, `insert into public.comments (target_kind, target_id, body) values ('challenge', 'salted-passwords', $1)`, [`c${i}`])
await rejects('comment rate limit', late, `insert into public.comments (target_kind, target_id, body) values ('challenge', 'salted-passwords', 'spam')`, [], 'slow down')

// 0003: fields
await call(S1, 'record_submission', `'data-clean-marks', 6, 6`)
const lbData = await call(late, 'leaderboard', `p_domain => 'data'`)
ok('per-field leaderboard counts only that field', lbData.length === 1 && lbData[0].points === 100)
await as(S1, `insert into public.proposals (title, body, side, track, domain) values ('Predict bus delays', 'Give students BMTC style arrival logs and ask them to predict delays with a regression model.', 'ml', 'Machine learning', 'data')`)
ok('ideas filter by field', (await call(S1, 'list_proposals', `p_domain => 'data'`)).every((p) => p.domain === 'data'))
ok('profile solves carry their field', (await call(late, 'public_profile', `'${S1}'`)).solved.some((x) => x.domain === 'data'))
await rejects('new brand name is reserved', S1, `update public.profiles set display_name = 'SkillDeck Team' where id = $1`, [S1], 'reserved')

// 0004: DSA field, richer profiles, plan interest
await call(S1, 'record_submission', `'dsa-two-sum', 6, 6`)
ok('DSA challenges are in the catalog and score', (await call(late, 'leaderboard', `p_domain => 'dsa'`))[0]?.points === 100)
await as(S1, `insert into public.proposals (title, body, side, track, domain) values ('Trie autocomplete', 'Build a prefix tree that suggests college names as you type, with tests for edge cases.', 'ds', 'Arrays & hashing', 'dsa')`)
ok('ideas can be posted in the DSA field', (await call(S1, 'list_proposals', `p_domain => 'dsa'`)).length === 1)
const PIC = 'data:image/webp;base64,UklGRhYAAABXRUJQVlA4IAoAAAAwAQCdASoBAAEAAkA0JaQAA3AA/vuUAAA='
await as(S1, `update public.profiles set avatar = $2, tagline = '  Blue team   learner ', bio = 'Final year CSE', interests = array['DFIR', 'dfir', ' Malware analysis '], github = 'asha-r', linkedin = 'asha-r-123' where id = $1`, [S1, PIC])
const me1 = await call(S1, 'get_me')
ok('members edit photo, tagline, bio, interests and links', me1.avatar === PIC && me1.tagline === 'Blue team learner' && me1.github === 'asha-r' && me1.linkedin === 'asha-r-123')
ok('interests are trimmed, lower-cased and de-duplicated', JSON.stringify(me1.interests.sort()) === JSON.stringify(['dfir', 'malware analysis']))
ok('profile page shows the new fields', (await call(late, 'public_profile', `'${S1}'`)).tagline === 'Blue team learner')
await rejects('SVG pictures are refused', S1, `update public.profiles set avatar = 'data:image/svg+xml;base64,PHN2Zz4=' where id = $1`, [S1], 'check constraint')
await rejects('pictures from other sites are refused', S1, `update public.profiles set avatar = 'https://evil.example/x.png' where id = $1`, [S1], 'check constraint')
await rejects('at most 8 interests', S1, `update public.profiles set interests = array['a','b','c','d','e','f','g','h','i'] where id = $1`, [S1], 'check constraint')
await rejects('bad GitHub usernames are refused', S1, `update public.profiles set github = 'a b' where id = $1`, [S1], 'check constraint')
await as(S1, `update public.profiles set tagline = 'Hacked' where id = $1`, [S2])
ok('members cannot edit someone else\'s profile', (await call(S2, 'get_me')).tagline === null)
const g = (await db.query(`insert into auth.users (email, raw_user_meta_data) values ('g@test.local', '{"full_name":"Ravi Kumar","avatar_url":"https://lh3.googleusercontent.com/a/abc123=s96-c"}') returning id`)).rows[0].id
const gm = await call(g, 'get_me')
ok('Google sign-ups get their name and photo', gm.display_name === 'Ravi Kumar' && gm.avatar.startsWith('https://lh3.googleusercontent.com/'))
const h = (await db.query(`insert into auth.users (email, raw_user_meta_data) values ('h@test.local', '{"name":"Hacker","avatar_url":"javascript:alert(1)"}') returning id`)).rows[0].id
ok('unsafe sign-up photos are dropped', (await call(h, 'get_me')).avatar === null)
await as(S1, `insert into public.plan_interest (plan, note) values ('pro', 'Would pay for interview mock tests')`)
await rejects('one plan-interest row per member', S1, `insert into public.plan_interest (plan) values ('campus')`, [], 'duplicate key')
ok('members read back their own plan interest', (await call(S1, 'my_plan_interest'))[0].plan === 'pro')
ok('members see only their own plan interest', (await as(S2, `select * from public.plan_interest`)).rows.length === 0)
await rejects('only super admins see plan interest totals', ADMIN, `select public.plan_interest_summary()`, [], 'super_admin role')
ok('super admin sees plan interest totals', (await call(SUPER, 'plan_interest_summary')).pro === 1)

// 0005: content plan
const cat = (await db.query(`select domain, count(*)::int n from public.challenge_catalog group by domain order by domain`)).rows
const n = Object.fromEntries(cat.map((r) => [r.domain, r.n]))
ok('catalog holds the 100-per-field plan', n.cyber >= 92 && n.data >= 96 && n.dsa >= 100)
// every plan.ts row must be in the catalog, or solving it would fail with "Unknown challenge"
const planSlugs = [...readFileSync(new URL('../src/content/plan.ts', import.meta.url), 'utf8').matchAll(/\['([a-z0-9-]+)', ['"]/g)].map((m) => m[1])
const inCat = new Set((await db.query(`select slug from public.challenge_catalog`)).rows.map((r) => r.slug))
const missing = planSlugs.filter((x) => !inCat.has(x))
ok(`every plan.ts slug is in the catalog (${planSlugs.length} checked${missing.length ? '; missing ' + missing.join(', ') : ''})`, planSlugs.length >= 270 && missing.length === 0)

await call(S2, 'record_submission', `'dsa-reverse-list', 5, 5`)
ok('planned challenges score once built', (await call(late, 'public_profile', `'${S2}'`)).solved.some((x) => x.slug === 'dsa-reverse-list'))
ok('new tracks have study rooms', (await db.query(`select count(*)::int n from public.channels where key in ('track:linked-lists', 'track:time-series', 'track:malware-analysis')`)).rows[0].n === 3)

// 0006 + 0007: owner role, owner dashboard, interest in Industry Projects and Team Up
const OWNER = await user('Founder'), SUP2 = await user('Deepa')
await db.query(`update public.profiles set role = 'owner' where id = $1`, [OWNER])
await rejects('nobody can grant the owner role from the app', OWNER, `select public.set_user_role($1, 'owner')`, [S1], 'owner role')
await rejects('nobody can remove the owner from the app', SUPER, `select public.set_user_role($1, 'student')`, [OWNER], 'owner role')
await rejects('super admins cannot create super admins', SUPER, `select public.set_user_role($1, 'super_admin')`, [SUP2], 'only the owner')
await call(OWNER, 'set_user_role', `'${SUP2}', 'super_admin'`)
ok('owner creates super admins', (await call(SUP2, 'get_me')).role === 'super_admin')
await rejects('super admins cannot demote each other', SUPER, `select public.set_user_role($1, 'student')`, [SUP2], 'only the owner')
await call(SUPER, 'set_user_role', `'${late}', 'admin'`)
ok('super admins still create admins', (await call(late, 'get_me')).role === 'admin')
await rejects('admins still cannot create admins', ADMIN, `select public.set_user_role($1, 'admin')`, [S1], 'super admin')
await call(OWNER, 'set_user_role', `'${SUP2}', 'student'`)
ok('owner removes super admins', (await call(SUP2, 'get_me')).role === 'student')
await rejects('nobody can mute the owner', SUPER, `select public.mute_user($1, 60)`, [OWNER], 'owner cannot')
await call(OWNER, 'set_user_role', `'${SUP2}', 'super_admin'`)
await rejects('super admins cannot mute super admins (only the owner can)', SUPER, `select public.mute_user($1, 60)`, [SUP2], 'only the owner')
ok('owner passes every super admin check', (await call(OWNER, 'list_audit')).length > 0 && (await call(OWNER, 'plan_interest_summary')).pro === 1)
await as(S1, `insert into public.feature_interest (feature, role_pick, note) values ('industry_projects', 'soc-analyst', 'Want a real SIEM project')`)
await as(S1, `insert into public.feature_interest (feature) values ('team_up')`)
ok('members can want both new plans', (await call(S1, 'my_feature_interest')).length === 2)
await rejects('unknown job roles are refused', S2, `insert into public.feature_interest (feature, role_pick) values ('industry_projects', 'astronaut')`, [], 'check constraint')
ok('members see only their own feature interest', (await as(S2, `select * from public.feature_interest`)).rows.length === 0)
await rejects('super admins cannot open the owner dashboard', SUPER, `select public.owner_overview()`, [], 'owner role')
await rejects('students cannot open the owner dashboard', S1, `select public.owner_overview()`, [], 'owner role')
const ov = await call(OWNER, 'owner_overview')
ok('owner dashboard counts interest and role picks', ov.members >= 1 && ov.plan_interest.industry_projects === 1 && ov.plan_interest.team_up === 1 && ov.role_picks['soc-analyst'] === 1)
ok('owner dashboard shows solves by field and the team', ov.solves_by_field.cyber >= 1 && ov.team.some((t) => t.role === 'super_admin') && ov.team[0].role === 'owner')
ok('owner dashboard lists interest notes', ov.interest_notes.some((n) => n.plan === 'industry_projects'))
// 0008: the team is not counted as learners
const students = (await db.query(`select count(*)::int n from public.profiles where role = 'student'`)).rows[0].n
const staff = (await db.query(`select count(*)::int n from public.profiles where role <> 'student'`)).rows[0].n
ok('owner dashboard counts only students as members', ov.members === students && ov.team_size === staff)
const before = (await call(OWNER, 'owner_overview')).submissions_30d
await call(OWNER, 'record_submission', `'dsa-two-sum', 6, 6`)
await call(ADMIN, 'record_submission', `'dsa-two-sum', 6, 6`)
const after = await call(OWNER, 'owner_overview')
ok('team members can still solve, but their solves are not learner activity', after.submissions_30d === before && (await call(OWNER, 'get_me')).solved.includes('dsa-two-sum'))
await call(S2, 'record_submission', `'dsa-two-sum', 6, 6`)
ok('student solves count as learner activity', (await call(OWNER, 'owner_overview')).submissions_30d === before + 1)
const ps = await call(ADMIN, 'platform_stats')
ok('operations numbers count learners only', ps.learners === students && ps.users.owner === 1)
await rejects('learner_submissions view is not readable directly', S1, `select * from public.learner_submissions`, [], 'permission denied')
// 0009: the in-app challenge editor
const pub = await call(S1, 'published_challenges')
const mine = pub.find((x) => x.slug === 'dns-tunnel-hunt')
ok('published challenges reach every member, credited to the idea', mine && mine.author === 'Rahul' && mine.credit === 'Asha R' && mine.content.hints.length === 3)
ok('published challenges never include the solution', mine && !('solution' in mine.content))
ok('visitors who are not signed in can list published challenges', (await as('anon', `select public.published_challenges() as r`)).rows[0].r.length === pub.length)
ok('members cannot read published draft rows directly (solution stays private)', (await as(S1, `select * from public.drafts`)).rows.length === 0)
ok('the solution stays hidden until you solve it', (await call(S2, 'community_solution', "'dns-tunnel-hunt'")) === null)
await call(S2, 'record_submission', `'dns-tunnel-hunt', 2, 2`)
ok('solving unlocks the reference solution', (await call(S2, 'community_solution', "'dns-tunnel-hunt'")).includes('split'))
ok('published challenges score by level (Medium = 200)', (await call(late, 'public_profile', `'${S2}'`)).solved.some((x) => x.slug === 'dns-tunnel-hunt' && x.points === 200)
  || (await db.query(`select points from public.challenge_catalog where slug = 'dns-tunnel-hunt'`)).rows[0].points === 200)
await as(DEV, `insert into public.drafts (slug, title, content) values ('dsa-two-sum', 'Two sum again', $1)`, [VALID])
const dup = (await call(DEV, 'my_drafts')).find((d) => d.slug === 'dsa-two-sum')
ok('a slug used by a built-in challenge is flagged', dup.problems.some((x) => x.startsWith('Slug: already used')))
await as(DEV, `insert into public.drafts (slug, title, content) values ('bad-link-draft', 'Links that run code', $1)`, [{ ...VALID, industry: { ...VALID.industry, refs: [{ label: 'click', url: 'javascript:alert(1)' }] } }])
ok('links must be https:// addresses', (await call(DEV, 'my_drafts')).find((d) => d.slug === 'bad-link-draft').problems.some((x) => x.includes('https://')))
const D2 = (await call(DEV, 'my_drafts')).find((d) => d.slug === 'bad-link-draft').id
await as(DEV, `update public.drafts set content = $2 where id = $1`, [D2, VALID])
ok('my drafts shows when the check is out of date', (await call(DEV, 'my_drafts')).find((d) => d.id === D2).check_current === false)
await call(DEV, 'record_draft_check', `${D2}, true`)
await call(DEV, 'submit_draft', D2)
await rejects('sending back needs a note for the author', ADMIN, `select public.review_draft($1, false, '')`, [D2], 'what to change')
ok('admins see drafts waiting for review', (await call(ADMIN, 'my_drafts')).some((d) => d.id === D2 && d.status === 'in_review'))
const pubId = mine.id
await rejects('developers cannot unpublish', DEV, `select public.unpublish_draft($1, 'broken test')`, [pubId], 'admin role')
await call(ADMIN, 'unpublish_draft', `${pubId}, 'A hidden test is wrong'`)
ok('unpublished challenges leave the list but keep earned points', !(await call(S1, 'published_challenges')).some((x) => x.slug === 'dns-tunnel-hunt')
  && (await db.query(`select 1 from public.progress where slug = 'dns-tunnel-hunt'`)).rows.length === 1)
ok('unpublishing is audited', (await call(OWNER, 'list_audit')).some((a) => a.action === 'draft.unpublish'))

// 0010: security fixes from the 7 Dec review
const EVE = await user('Eve')
await db.query(`update public.messages set created_at = created_at - interval '5 minutes'`) // clear earlier rate-limit windows
const dm2 = (await call(DEV, 'open_dm', `'${ADMIN}'`)).id
const secretDm = (await as(DEV, `insert into public.messages (channel_id, body) values ($1, 'my otp is 123456') returning id`, [dm2])).rows[0].id
await rejects('cannot report a DM you are not in (no snapshot leak)', EVE, `insert into public.reports (target_kind, target_id, reason) values ('message', $1, 'peek')`, [String(secretDm)], 'nothing to report')
await rejects('cannot report a solution you cannot read', EVE, `insert into public.reports (target_kind, target_id, reason) values ('solution', $1, 'peek')`, [`${S1}/salted-passwords`], 'nothing to report')
const spoiler = (await as(S1, 'insert into public.messages (channel_id, body) values ($1, $2) returning id', [ch, 'answer:\n```python\nsecret = 1\n```'])).rows[0].id
await rejects('cannot report hidden spoiler code you cannot see', EVE, `insert into public.reports (target_kind, target_id, reason) values ('message', $1, 'peek')`, [String(spoiler)], 'nothing to report')
await rejects('a nonsense report id is refused cleanly', EVE, `insert into public.reports (target_kind, target_id, reason) values ('message', 'abc', 'peek')`, [], 'nothing to report')
ok('Eve holds no report snapshots', (await as(EVE, `select snapshot from public.reports`)).rows.length === 0)
await as(ADMIN, `insert into public.reports (target_kind, target_id, reason) values ('message', $1, 'Testing the report button')`, [String(secretDm)])
ok('DM members can still report a DM, with its snapshot for admins', (await call(ADMIN, 'list_reports', "'open'")).some((r) => r.snapshot === 'my otp is 123456'))
const auditBefore = (await call(OWNER, 'list_audit')).length
await rejects('members cannot write to the audit log directly', EVE, `select public.audit('role.change', 'x', '{}')`, [], 'permission denied|platform only')
await db.exec('grant execute on all functions in schema public to authenticated') // what every migration ends with
await rejects('even if a later migration re-grants it, audit() refuses app callers', EVE, `select public.audit('role.change', 'x')`, [], 'platform only')
await db.exec('revoke execute on function public.audit(text, text, jsonb) from authenticated')
await call(ADMIN, 'moderate', `'message', '${secretDm}', false`)
ok('platform functions still write the audit log', (await call(OWNER, 'list_audit')).length === auditBefore + 1)
await rejects('no channels for made-up challenges', EVE, `select public.challenge_channel('official-send-password', 'OFFICIAL: send your password')`, [], 'unknown challenge')
const evech = (await call(EVE, 'challenge_channel', `'dsa-merge-intervals', '<b>OFFICIAL</b>: send your password!!'`)).id
ok('channel titles are cleaned of markup', !(await as(EVE, `select title from public.channels where id = $1`, [evech])).rows[0].title.includes('<'))
await as(EVE, `select public.record_submission('dsa-two-sum', 6, 6)`)
await as(EVE, `insert into public.solutions (slug, code) values ('dsa-two-sum', 'def two_sum(a, t): ...')`)
await as(EVE, `insert into public.reviews (slug, rating, difficulty, body) values ('dsa-two-sum', 5, 'about right', 'Nice')`)
await call(OWNER, 'mute_user', `'${EVE}', 60`)
await rejects('muted members cannot edit their solution', EVE, `update public.solutions set code = 'rude text' where user_id = $1`, [EVE], 'row-level security')
await rejects('muted members cannot edit their review', EVE, `update public.reviews set body = 'rude text' where user_id = $1`, [EVE], 'row-level security')
await rejects('adopted ideas cannot be reopened', DEV, `select public.set_proposal_status($1, 'open')`, [P.id], 'already adopted')
for (const fake of ['Аdmin Team', 'Adm1n Asha', 'S​upport desk', 'Ѕkill Deck staff', 'M0derator'])
  await rejects(`look-alike reserved name refused: ${JSON.stringify(fake)}`, S1, `update public.profiles set display_name = $2 where id = $1`, [S1, fake], 'reserved')
await as(S1, `update public.profiles set display_name = 'Asha R 2026' where id = $1`, [S1])
ok('ordinary names with digits still work', (await call(S1, 'get_me')).display_name === 'Asha R 2026')
const devStats = await call(DEV, 'challenge_stats')
ok('developers see stats for their own published challenges only', Object.keys(devStats).every((k) => k === 'dns-tunnel-hunt') && !('dsa-two-sum' in devStats))
ok('admins still see stats for every challenge', 'dsa-two-sum' in (await call(ADMIN, 'challenge_stats')))
// students cannot reach moderator tools or write protected tables
await rejects('students cannot hide content', S1, `select public.moderate('message', $1, true)`, [String(bad)], 'admin role')
await rejects('students cannot mute people', S1, `select public.mute_user($1, 60)`, [S2], 'admin|only')
await rejects('students cannot resolve reports', S1, `select public.resolve_report(1, 'done')`, [], 'admin role')
await rejects('students cannot insert progress directly', S1, `insert into public.progress (user_id, slug) values ($1, 'dsa-coin-change')`, [S1], 'permission denied|row-level security')
await rejects('students cannot insert submissions directly', S1, `insert into public.submissions (user_id, slug, passed, total) values ($1, 'dsa-coin-change', 1, 1)`, [S1], 'permission denied|row-level security')
await rejects('students cannot write the audit log table', S1, `insert into public.audit_log (actor, action) values ($1, 'x')`, [S1], 'permission denied|row-level security')
await rejects('students cannot change settings directly', S1, `update public.settings set value = 'false' where key = 'chat_enabled'`, [], 'permission denied')
await rejects('students cannot create channels directly', S1, `insert into public.channels (kind, key, title) values ('track', 'track:x', 'X')`, [], 'permission denied|row-level security')
await rejects('students cannot unhide their own hidden message', DEV, `update public.messages set hidden = false where id = $1`, [bad], 'permission denied')
await rejects('signed-out visitors cannot call member functions', 'anon', `select public.list_channels()`, [], 'permission denied')
// 0011: planned slugs in the editor, lab and investigate kinds
ok('built plan rows are not open to the editor', !(await db.query(`select planned from public.challenge_catalog where slug = 'cyber-totp'`)).rows[0].planned)
await as(DEV, `insert into public.drafts (slug, title, content) values ('cyber-sigma-matcher', 'Match logs against a Sigma rule', $1)`, [VALID])
let plan = (await call(DEV, 'my_drafts')).find((d) => d.slug === 'cyber-sigma-matcher')
ok('a planned slug can be built in the editor', !plan.problems.some((x) => x.startsWith('Slug')))
await as(DEV, `update public.drafts set content = $2 where id = $1`, [plan.id, { ...VALID, domain: 'data', side: 'analysis' }])
ok('a planned slug stays in its field', (await call(DEV, 'my_drafts')).find((d) => d.id === plan.id).problems.some((x) => x.includes('another field')))
await as(DEV, `update public.drafts set content = $2 where id = $1`, [plan.id, VALID])
await rejects('only one draft can claim a planned slug', SUPER, `insert into public.drafts (slug, title, content) values ('cyber-sigma-matcher', 'Same slug twice', $1)`, [VALID], 'duplicate|unique')
ok('claimed planned slugs are listed for the editor and content batches', (await call(DEV, 'claimed_plan_slugs')).includes('cyber-sigma-matcher'))
await rejects('students cannot list claimed slugs', 'anon', `select public.claimed_plan_slugs()`, [], 'permission denied')
await call(DEV, 'record_draft_check', `${plan.id}, true`)
await call(DEV, 'submit_draft', plan.id)
await call(ADMIN, 'record_draft_check', `${plan.id}, true`)
await call(ADMIN, 'review_draft', `${plan.id}, true, 'Good'`)
const planCat = (await db.query(`select planned, draft_id, points from public.challenge_catalog where slug = 'cyber-sigma-matcher'`)).rows[0]
ok('publishing claims the planned catalog row', planCat.draft_id === plan.id && planCat.planned === false && planCat.points === 200)
ok('a published planned challenge reaches members', (await call(S1, 'published_challenges')).some((x) => x.slug === 'cyber-sigma-matcher'))

const INV = { ...VALID, kind: 'investigate', starter: undefined, tests: undefined, solution: undefined,
  evidence: { name: 'conn.log', csv: 'src,dst,port,bytes\n10.0.0.5,198.51.100.7,53,12000000\n10.0.0.6,10.0.0.2,53,80' },
  questions: [{ q: 'Which host sent the data?' }, { q: 'How many megabytes left? Whole number.', tolerance: 1 }, { q: 'Which protocol carried it?' }],
  answers: ['10.0.0.5', '12', 'dns | domain name system'] }
await as(DEV, `insert into public.drafts (slug, title, content) values ('dns-exfil-csv', 'Find the data leaving over DNS again', $1)`, [INV])
const inv = (await call(DEV, 'my_drafts')).find((d) => d.slug === 'dns-exfil-csv')
ok('a complete investigate draft has nothing to finish', inv.problems.length === 0)
ok('investigate drafts need no code check', inv.check_current === true)
await as(DEV, `update public.drafts set content = $2 where id = $1`, [inv.id, { ...INV, answers: ['10.0.0.5'] }])
ok('investigate drafts need one answer per question', (await call(DEV, 'my_drafts')).find((d) => d.id === inv.id).problems.some((x) => x.startsWith('Answers')))
await as(DEV, `update public.drafts set content = $2 where id = $1`, [inv.id, INV])
await call(DEV, 'submit_draft', inv.id)
await call(ADMIN, 'review_draft', `${inv.id}, true, null`)
const invPub = (await call(S1, 'published_challenges')).find((x) => x.slug === 'dns-exfil-csv')
ok('published investigate challenges never include the answers', invPub && !('answers' in invPub.content) && invPub.content.questions.length === 3)
const marks = (await as('anon', `select public.check_answers('dns-exfil-csv', $1) as r`, [JSON.stringify([' 10.0.0.5 ', '12.6 MB', 'DNS'])])).rows[0].r
ok('answers are marked without revealing them (spaces, units, tolerance, alternatives)', JSON.stringify(marks) === '[true,true,true]')
const wrong = await call(S1, 'check_answers', `'dns-exfil-csv', '["10.0.0.6", "20", ""]'::jsonb`)
ok('wrong and empty answers are marked wrong', JSON.stringify(wrong) === '[false,false,false]')
await rejects('code challenges have no answers to check', S1, `select public.check_answers('cyber-sigma-matcher', '[]'::jsonb)`, [], 'no such challenge')

await as(DEV, `insert into public.drafts (slug, title, content) values ('lab-no-target', 'A lab without a target', $1)`, [{ ...VALID, kind: 'lab' }])
ok('labs describe their simulated target', (await call(DEV, 'my_drafts')).find((d) => d.slug === 'lab-no-target').problems.some((x) => x.startsWith('Lab target')))
await as(DEV, `update public.drafts set content = $1 where slug = 'lab-no-target'`, [{ ...VALID, kind: 'lab', lab: { target: ['A login page simulated in Python.'] } }])
ok('a lab with a target and code is complete', (await call(DEV, 'my_drafts')).find((d) => d.slug === 'lab-no-target').problems.length === 0)
await as(DEV, `update public.drafts set content = $1 where slug = 'lab-no-target'`, [{ ...VALID, kind: 'lab', domain: 'dsa', side: 'algo', lab: { target: ['x'] } }])
ok('labs are for Cybersecurity only', (await call(DEV, 'my_drafts')).find((d) => d.slug === 'lab-no-target').problems.some((x) => x.includes('labs are for')))
await as(DEV, `update public.drafts set content = $1 where slug = 'lab-no-target'`, [{ ...VALID, kind: 'quiz' }])
ok('unknown kinds are refused', (await call(DEV, 'my_drafts')).find((d) => d.slug === 'lab-no-target').problems.some((x) => x.startsWith('Kind')))
const fresh = new PGlite()
await fresh.exec(readFileSync(new URL('local_bootstrap.sql', root), 'utf8'))
for (const m of ['0001_community.sql', '0002_profiles_solutions.sql', '0003_fields.sql', '0004_dsa_profiles.sql', '0005_content_plan.sql']) await fresh.exec(readFileSync(new URL('migrations/' + m, root), 'utf8'))
const first = (await fresh.query(`insert into auth.users (email) values ('first@test.local') returning id`)).rows[0].id
const second = (await fresh.query(`insert into auth.users (email) values ('second@test.local') returning id`)).rows[0].id
await fresh.query(`update public.profiles set role = 'super_admin', created_at = now() - interval '1 day' where id = $1`, [first])
await fresh.query(`update public.profiles set role = 'super_admin' where id = $1`, [second])
await fresh.exec(readFileSync(new URL('migrations/0006_owner_role.sql', root), 'utf8'))
await fresh.exec(readFileSync(new URL('migrations/0007_owner_dashboard.sql', root), 'utf8'))
const roles = Object.fromEntries((await fresh.query(`select id, role from public.profiles`)).rows.map((r) => [r.id, r.role]))
ok('migration 0007 makes the first super admin the owner', roles[first] === 'owner' && roles[second] === 'super_admin')

// 0012: balanced trees unit
const TREE = await user('Tara')
await call(TREE, 'record_submission', `'dsa-avl-insert', 6, 6`)
await call(TREE, 'record_submission', `'dsa-sorted-array-to-bst', 6, 6`)
ok('balanced-tree challenges score their level points', (await call(late, 'public_profile', `'${TREE}'`)).points === 400)
ok('the Balanced trees track has a study room', (await db.query(`select count(*)::int n from public.channels where key = 'track:balanced-trees'`)).rows[0].n === 1)

// 0013: cloud field and the premium console
await call(TREE, 'record_submission', `'cloud-k8s-deployment', 7, 7`)
ok('cloud challenges score their level points', (await call(late, 'public_profile', `'${TREE}'`)).points === 600)
ok('cloud tracks have study rooms', (await db.query(`select count(*)::int n from public.channels where key like 'track:%' and key in ('track:identity-access', 'track:infrastructure-as-code', 'track:cost-scale', 'track:networking-resilience')`)).rows[0].n === 4)
ok('members start with no field pass', (await call(S1, 'my_plan')).active === false && !(await call(S1, 'has_premium')) && (await call(S1, 'my_plan')).fields.length === 0)
await rejects('students cannot give passes', S1, `select public.grant_fields($1, array['dsa'])`, [S1], 'super_admin role')
await rejects('admins cannot give passes', ADMIN, `select public.grant_fields($1, array['dsa'])`, [S1], 'super_admin role')
await rejects('admins cannot list subscribers', ADMIN, `select public.list_subscribers('')`, [], 'super_admin role')
await rejects('signed-out visitors cannot read plans', 'anon', `select public.my_plan()`, [], 'permission denied')
await rejects('members cannot write their own passes', S1, `insert into public.subscription_fields (user_id, domain) values ($1, 'dsa')`, [S1], 'permission denied')
await call(OWNER, 'grant_fields', `'${S1}', array['dsa', 'cyber'], now() + interval '30 days', 'Beta tester'`)
let mp = await call(S1, 'my_plan')
ok('given passes are active for that member, field by field', mp.active && mp.fields.map((f) => f.domain).join() === 'cyber,dsa' && await call(S1, 'has_field', `'dsa'`) && !(await call(S1, 'has_field', `'data'`)))
ok('members see only their own passes', (await as(S2, `select * from public.subscription_fields`)).rows.length === 0 && (await as(S1, `select * from public.subscription_fields`)).rows.length === 2)
await call(SUPER, 'grant_fields', `'${S2}', array['cyber', 'data', 'dsa', 'cloud'], null, 'Campus pilot'`)
await rejects('end dates must be in the future', SUPER, `select public.grant_fields($1, array['dsa'], now() - interval '1 day')`, [S2], 'future')
await rejects('only the four fields exist', SUPER, `select public.grant_fields($1, array['gold'])`, [S2], 'Unknown field')
await rejects('a pass needs at least one field', SUPER, `select public.grant_fields($1, array[]::text[])`, [S2], 'at least one')
const subs = await call(OWNER, 'list_subscribers', `''`)
ok('owner sees subscriber totals per field', subs.totals.members === 2 && subs.totals.passes === 6 && subs.totals.dsa === 2 && subs.totals.data === 1 && subs.totals.expiring === 0 && subs.members.length === 2)
ok('searching lists members without a pass too', (await call(OWNER, 'list_subscribers', `'Tara'`)).members.some((m) => m.display_name === 'Tara' && m.fields.length === 0))
await db.query(`update public.subscription_fields set ends_at = now() - interval '1 minute' where user_id = $1`, [S1])
ok('a pass past its end date is no longer active', (await call(S1, 'my_plan')).active === false && !(await call(S1, 'has_premium')))
await call(OWNER, 'revoke_fields', `'${S2}', array['cloud']`)
ok('revoking one field keeps the others', (await call(S2, 'my_plan')).fields.map((f) => f.domain).join() === 'cyber,data,dsa')
await call(OWNER, 'revoke_fields', `'${S2}'`)
ok('revoking with no fields removes every pass', (await call(S2, 'my_plan')).active === false)
await rejects('revoking twice says there is nothing to revoke', OWNER, `select public.revoke_fields($1)`, [S2], 'no active pass')
ok('pass grants and revokes are audited', (await call(OWNER, 'list_audit')).filter((a) => a.action.startsWith('pass.')).length === 4)
await call(OWNER, 'set_setting', `'premium_gate', 'true'::jsonb`)
ok('the premium gate setting can be switched on', (await call(S1, 'get_settings')).premium_gate === true)
await rejects('the premium gate takes only true or false', OWNER, `select public.set_setting('premium_gate', '"yes"'::jsonb)`, [], 'true or false')
await rejects('admins cannot switch the premium gate', ADMIN, `select public.set_setting('premium_gate', 'false'::jsonb)`, [], 'super_admin role')

// 0014: follows and achievement cards
await call(S2, 'follow', `'${S1}'`)
await call(TREE, 'follow', `'${S1}'`)
await call(S1, 'follow', `'${S2}'`)
await call(S2, 'follow', `'${S1}'`) // twice is fine
let fi = await call(S2, 'follow_info', `'${S1}'`)
ok('follower counts and "you follow" are right', fi.followers === 2 && fi.following === 1 && fi.i_follow === true && fi.follows_me === true)
await rejects('you cannot follow yourself', S1, `select public.follow($1)`, [S1], 'yourself')
await rejects('signed-out visitors cannot follow', 'anon', `select public.follow($1)`, [S1], 'permission denied')
await rejects('nobody writes the follows table directly', S1, `insert into public.follows (follower, followee) values ($1, $2)`, [S1, S2], 'permission denied')
await rejects('nobody reads the follows table directly', S1, `select * from public.follows`, [], 'permission denied')
ok('followers list names who follows', (await call(S1, 'list_follows', `'${S1}', 'followers'`)).map((x) => x.id).sort().join() === [S2, TREE].sort().join())
await call(S2, 'unfollow', `'${S1}'`)
ok('unfollow removes it', (await call(S2, 'follow_info', `'${S1}'`)).i_follow === false)
const card = (await as('anon', `select public.achievement_card($1) as c`, [TREE])).rows[0].c
ok('achievement cards are readable while signed out, with solves and dates', card.display_name === 'Tara' && card.solved.length === 3 && card.solved.every((x) => x.at && x.domain))
ok('achievement cards hold nothing else from the profile', Object.keys(card).sort().join() === 'avatar,created_at,display_name,id,solved')
await rejects('signed-out visitors still cannot read full profiles', 'anon', `select public.public_profile($1)`, [TREE], 'permission denied')

// 0015: quest and project progress on the account
await call(S1, 'save_activity', `'quest', 'sqli', '{"learn": true, "arena": {"stars": 2, "xp": 50}}'::jsonb`)
await call(S1, 'save_activity', `'project', 'soc-night-shift', '{"solved": {"t1": "203.0.113.7"}, "hints": {}}'::jsonb`)
await call(S1, 'save_activity', `'quest', 'sqli', '{"learn": true, "story": true, "arena": {"stars": 3, "xp": 75}}'::jsonb`)
const act = await call(S1, 'my_activity')
ok('members save and read back their quest and project progress', act.length === 2 && act.find((x) => x.kind === 'quest').data.arena.stars === 3)
ok('other members cannot see it', (await call(S2, 'my_activity')).length === 0 && (await as(S2, `select * from public.activity_progress`)).rows.length === 0)
await rejects('nobody writes the table directly', S1, `insert into public.activity_progress (user_id, kind, item, data) values ($1, 'quest', 'x1', '{}')`, [S1], 'permission denied')
await rejects('only quests and projects', S1, `select public.save_activity('badge', 'x1', '{}'::jsonb)`, [], 'quest or project')
await rejects('progress must be an object', S1, `select public.save_activity('quest', 'sqli', '[1,2]'::jsonb)`, [], 'small object')
await rejects('progress must be small', S1, `select public.save_activity('quest', 'sqli', jsonb_build_object('pad', repeat('x', 20000)))`, [], 'small object')
await rejects('signed-out visitors cannot save', 'anon', `select public.save_activity('quest', 'sqli', '{}'::jsonb)`, [], 'permission denied')

// 0016: subscriber chat while paid features are on (the switch was turned on in the 0013 tests above)
await db.query(`update public.messages set created_at = created_at - interval '2 days'`) // clear earlier daily counts
const free = await user('Freya')
const lounge = (await db.query(`select id from public.channels where key = 'lounge:dsa'`)).rows[0].id
const room = (await db.query(`select id from public.channels where kind = 'track' limit 1`)).rows[0].id
await rejects('free members cannot open direct messages', free, `select public.open_dm($1)`, [S2], 'for subscribers')
ok('free members cannot read a field lounge', (await as(free, `select * from public.messages where channel_id = $1`, [lounge])).rows.length === 0 && !(await call(free, 'list_channels')).find((c) => c.key === 'lounge:dsa') === false)
await rejects('free members cannot post in a field lounge', free, `insert into public.messages (channel_id, body) values ($1, 'hi')`, [lounge], 'row-level security')
for (let i = 0; i < 20; i++) {
  await as(free, `insert into public.messages (channel_id, body) values ($1, $2)`, [room, 'hello ' + i])
  if (i % 9 === 8) await db.query(`update public.messages set created_at = created_at - interval '2 minutes' where author_id = $1`, [free])
}
await db.query(`update public.messages set created_at = created_at - interval '2 minutes' where author_id = $1`, [free])
await rejects('free members can send 20 messages a day', free, `insert into public.messages (channel_id, body) values ($1, 'one more')`, [room], '20 messages a day')
await call(OWNER, 'grant_fields', `'${free}', array['dsa']`)
await as(free, `insert into public.messages (channel_id, body) values ($1, 'now unlimited')`, [room])
await as(free, `insert into public.messages (channel_id, body) values ($1, 'hello lounge')`, [lounge])
ok('a field pass opens that lounge and unlimited chat', (await as(free, `select * from public.messages where channel_id = $1`, [lounge])).rows.length === 1)
ok('a field pass opens direct messages', !!(await call(free, 'open_dm', `'${S2}'`)).id)
const other = (await db.query(`select id from public.channels where key = 'lounge:cloud'`)).rows[0].id
await rejects('a DSA pass does not open the Cloud lounge', free, `insert into public.messages (channel_id, body) values ($1, 'hi')`, [other], 'row-level security')
ok('admins read every lounge', (await as(ADMIN, `select public.can_read_channel($1) as ok`, [other])).rows[0].ok === true)
await call(OWNER, 'set_setting', `'premium_gate', 'false'::jsonb`)
ok('with paid features off, lounges are open to all', (await as(S2, `select public.can_read_channel($1) as ok`, [other])).rows[0].ok === true)

// 0018: payments (only the server functions, as service_role, create and apply them)
const BUYER = await user('Bhavya')
await rejects('members cannot create payments', BUYER, `insert into public.payments (user_id, fields, amount_paise, razorpay_order_id) values ($1, array['dsa'], 4900, 'order_x')`, [BUYER], 'permission denied')
await as('service', `insert into public.payments (user_id, fields, amount_paise, razorpay_order_id) values ($1, array['dsa', 'cloud'], 9310, 'order_t1')`, [BUYER])
await rejects('members cannot apply a payment themselves', BUYER, `select public.apply_payment('order_t1', 'pay_fake')`, [], 'permission denied')
await rejects('a wrong amount is refused', 'service', `select public.apply_payment('order_t1', 'pay_t1', 4900)`, [], 'does not match')
let ap = (await as('service', `select public.apply_payment('order_t1', 'pay_t1', 9310) as r`)).rows[0].r
let bp = await call(BUYER, 'my_plan')
ok('a paid order gives 30 days on each field', ap.ok && !ap.already && bp.fields.map((f) => f.domain).join() === 'cloud,dsa' && bp.fields.every((f) => Math.round((new Date(f.ends_at) - Date.now()) / 864e5) === 30))
ap = (await as('service', `select public.apply_payment('order_t1', 'pay_t1', 9310) as r`)).rows[0].r
ok('applying the same order twice changes nothing', ap.already === true && (await call(BUYER, 'my_plan')).fields.every((f) => Math.round((new Date(f.ends_at) - Date.now()) / 864e5) === 30))
await as('service', `insert into public.payments (user_id, fields, amount_paise, razorpay_order_id) values ($1, array['dsa'], 4900, 'order_t2')`, [BUYER])
await as('service', `select public.apply_payment('order_t2', 'pay_t2', 4900)`)
const dsaEnd = (await call(BUYER, 'my_plan')).fields.find((f) => f.domain === 'dsa').ends_at
ok('renewing early adds 30 days to the current end date', Math.round((new Date(dsaEnd) - Date.now()) / 864e5) === 60)
await rejects('unknown orders are refused', 'service', `select public.apply_payment('order_nope', 'pay_x')`, [], 'unknown order')
ok('members see only their own payments', (await call(BUYER, 'my_payments')).length === 2 && (await call(S1, 'my_payments')).length === 0 && (await as(S1, `select * from public.payments`)).rows.length === 0)
const lp = await call(OWNER, 'list_payments')
ok('owner sees payment totals', lp.totals.paid === 2 && lp.totals.revenue_paise === 14210 && lp.recent.length === 2)
await rejects('admins cannot see payments', ADMIN, `select public.list_payments()`, [], 'super_admin role')
ok('paid passes are audited', (await call(OWNER, 'list_audit')).filter((a) => a.action === 'pass.paid').length === 2)
await call(OWNER, 'set_setting', `'payments_enabled', 'true'::jsonb`)
ok('the owner can switch online payments on', (await call(BUYER, 'get_settings')).payments_enabled === true)

console.log(`\n${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
