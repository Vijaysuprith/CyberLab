import type { Project } from './types'

// Blue team at PrepMitra, an invented online exam-preparation company. A new WAF (ModSecurity with the OWASP Core
// Rule Set) has run in detection-only mode for a week; this hour of logs decides how to switch on blocking.
// CRS rule IDs and messages below are real (checked against the coreruleset rules files); everything else is
// invented and generated the same way every time (seeded). scripts/check_projects.ts proves each ticket is solvable.

const ATTACKER = '203.0.113.45'
const HOSTEL = '198.51.100.50'
const JS_STUDENT = '192.0.2.88'
const MONITOR = '10.40.0.9'
const FP_URI = '/api/practice/sql/run'
const LEAK_PATH = '/api/coupons/check'

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const r = rng(20261209)
const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const pad = (n: number) => String(n).padStart(2, '0')
// seconds since midnight -> HH:MM:SS
const hms = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
const at = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s
const enc = (s: string) => encodeURIComponent(s).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29').replace(/\*/g, '%2A')

// CRS rules that appear (all paranoia level 1). Severity is printed the ModSecurity way: 2 = CRITICAL, 4 = WARNING.
const RULE: Record<string, [string, number]> = {
  942100: ['SQL Injection Attack Detected via libinjection', 2],
  941100: ['XSS Attack Detected via libinjection', 2],
  941110: ['XSS Filter - Category 1: Script Tag Vector', 2],
  930120: ['OS File Access Attempt', 2],
  920350: ['Host header is a numeric IP address', 4],
}

const UA = ['Mozilla/5.0 (Linux; Android 14; SM-M346B) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile Safari/604.1',
  'PrepMitraApp/5.8.2 (Android 13)']
const ATT_UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0'

type Hit = { t: number; ip: string; method: string; uri: string; query: string; status: number; size: number; ua: string; rules: [string, string][] }
const hits: Hit[] = []
const add = (h: Partial<Hit> & { t: number; ip: string; uri: string }) =>
  hits.push({ method: 'GET', query: '', status: 200, size: int(800, 9000), ua: pick(UA), rules: [], ...h })

// ---------------------------------------------------------------- normal students
const students = Array.from({ length: 40 }, () => (r() < 0.5 ? `192.0.2.${int(2, 250)}` : `198.51.100.${int(60, 220)}`)).filter((ip) => ip !== JS_STUDENT)
const pages: [string, string, string][] = [
  ['GET', '/', ''], ['GET', '/courses/gate-cse-2027', ''], ['GET', '/courses/jee-main-maths', ''], ['GET', '/api/tests/mock/41/questions', ''],
  ['POST', '/api/tests/mock/41/answers', ''], ['GET', '/api/doubts', 'page=2'], ['GET', '/api/search', 'q=dbms+normalisation'],
  ['GET', '/api/search', 'q=integration+by+parts'], ['GET', '/api/coupons/check', 'code=PREP50'], ['GET', '/api/files/download', 'name=gate-cse-syllabus.pdf'],
  ['GET', '/static/js/main.7d1a9e.js', ''], ['GET', '/api/practice/sql/questions/12', ''],
]
for (let t = at(11, 0, 3); t < at(11, 59, 50); t += int(8, 28)) {
  const [method, uri, query] = pick(pages)
  const coupon = uri === LEAK_PATH
  add({ t, ip: pick(students), method, uri, query, size: coupon ? pick([72, 61]) : uri.endsWith('.js') ? 214877 : int(800, 9000), status: coupon && r() < 0.4 ? 404 : 200 })
}

// ---------------------------------------------------------------- the SQL practice playground: real students, real SQL
const SQL = [
  "SELECT name, marks FROM students WHERE city = 'Pune' ORDER BY marks DESC",
  "SELECT dept, COUNT(*) FROM employees GROUP BY dept HAVING COUNT(*) > 3",
  "SELECT * FROM orders WHERE status = 'shipped' AND amount > 500",
  "SELECT s.name FROM students s JOIN results r ON s.id = r.student_id WHERE r.grade = 'A'",
  "SELECT name FROM employees WHERE salary > (SELECT AVG(salary) FROM employees)",
  "SELECT city, SUM(amount) FROM orders GROUP BY city ORDER BY 2 DESC LIMIT 5",
  "SELECT title FROM books WHERE author LIKE 'R%' OR year < 1990",
]
const sqlRun = (t: number, ip: string) => {
  const q = pick(SQL)
  add({ t, ip, method: 'POST', uri: FP_URI, query: '', size: int(300, 2400), ua: pick(UA), rules: [['942100', `found within ARGS:query: ${q}`]] })
}
for (let i = 0; i < 22; i++) sqlRun(at(11, 5) + i * int(100, 140), HOSTEL) // a hostel lab session behind one NAT address
for (let i = 0; i < 34; i++) sqlRun(at(11, int(0, 58), int(0, 59)), pick(students))
for (let i = 0; i < 9; i++) add({ t: at(11, 2 + i * 6, 30), ip: pick(students), method: 'POST', uri: FP_URI, size: int(300, 900) }) // simple queries that pass

// ---------------------------------------------------------------- a web-dev student asks a doubt that contains HTML (another, one-off false positive)
add({ t: at(11, 37, 12), ip: JS_STUDENT, method: 'POST', uri: '/api/doubts/post', status: 201, size: 214,
  rules: [['941100', 'found within ARGS:body: why does <script>alert(1)</script> not run when I set innerHTML?'], ['941110', 'found within ARGS:body: <script>alert(1)</script>']] })

// ---------------------------------------------------------------- uptime monitor checks by IP address: a WARNING only, never reaches the threshold
for (let t = at(11, 0, 15); t < at(12, 0); t += 300) add({ t, ip: MONITOR, uri: '/healthz', size: 2, ua: 'kube-probe/1.31', rules: [['920350', `found within REQUEST_HEADERS:Host: 10.40.0.20`]] })

// ---------------------------------------------------------------- the attacker
let ta = at(11, 21, 4)
const atk = (method: string, uri: string, query: string, status: number, size: number, rules: [string, string][] = []) => { add({ t: ta, ip: ATTACKER, method, uri, query, status, size, ua: ATT_UA, rules }); ta += int(9, 70) }
atk('GET', '/robots.txt', '', 200, 112)
atk('GET', '/api/docs', '', 404, 61)
atk('GET', '/.git/config', '', 404, 61)
for (const p of ["1' OR '1'='1", "1' UNION SELECT NULL-- -", "1' UNION SELECT NULL,NULL-- -", "1' UNION SELECT username,password FROM users-- -", "1' AND SLEEP(5)-- -", "1' ORDER BY 3-- -", "x' OR 1=1-- -"])
  atk('GET', '/api/search', `q=${enc(p)}`, pick([500, 200]), int(180, 900), [['942100', `found within ARGS:q: ${p}`]])
for (const p of ["../../../../etc/passwd", "....//....//etc/passwd", "../../../etc/passwd%00.pdf"])
  atk('GET', '/api/files/download', `name=${enc(p)}`, 400, 88, [['930120', `found within ARGS:name: ${p}`]])
atk('GET', LEAK_PATH, `code=${enc("PREP50'")}`, 500, 143, [['942100', "found within ARGS:code: PREP50'"]])
atk('GET', LEAK_PATH, `code=${enc("PREP50' OR '1'='1")}`, 200, 48213, [['942100', "found within ARGS:code: PREP50' OR '1'='1"]])
atk('GET', LEAK_PATH, `code=${enc("PREP50' UNION SELECT code,discount FROM coupons-- -")}`, 500, 143, [['942100', "found within ARGS:code: PREP50' UNION SELECT code,discount FROM coupons-- -"]])
for (const p of ['<script>alert(document.domain)</script>', '<img src=x onerror=alert(1)>', '<svg onload=alert(1)>', '"><script>alert(1)</script>'])
  atk('POST', '/api/doubts/post', '', 201, 214, p.includes('<script') ? [['941100', `found within ARGS:body: ${p}`], ['941110', `found within ARGS:body: ${p}`]] : [['941100', `found within ARGS:body: ${p}`]])
atk('GET', '/api/doubts', 'page=1', 200, 6120)

hits.sort((a, b) => a.t - b.t || a.ip.localeCompare(b.ip))

// ---------------------------------------------------------------- /evidence/waf/modsec_error.log
const SCORE: Record<number, number> = { 2: 5, 4: 3 } // CRS default anomaly scores: critical 5, warning 3; threshold 5
let uid = 0
const wafLines: string[] = []
for (const h of hits) {
  if (!h.rules.length) continue
  const id = `1765${String(h.t).padStart(6, '0')}${pad(uid++ % 100)}`
  const head = `2026/12/09 ${hms(h.t)} [warn] ModSecurity: Warning. [client ${h.ip}]`
  let score = 0
  for (const [rid, data] of h.rules) {
    const [msg, sev] = RULE[rid]
    score += SCORE[sev]
    wafLines.push(`${head} [id "${rid}"] [msg "${msg}"] [data "Matched Data ${data}"] [severity "${sev}"] [uri "${h.uri}"] [unique_id "${id}"]`)
  }
  if (score >= 5) wafLines.push(`${head} [id "949110"] [msg "Inbound Anomaly Score Exceeded (Total Score: ${score})"] [data ""] [uri "${h.uri}"] [unique_id "${id}"]`)
}
const wafLog = wafLines.join('\n') + '\n'
const BLOCKS = wafLines.filter((l) => l.includes('"949110"')).length
const ATT_BLOCKS = wafLines.filter((l) => l.includes('"949110"') && l.includes(`client ${ATTACKER}]`)).length

// ---------------------------------------------------------------- /evidence/web-01/nginx/access.log
const accessLog = hits.map((h) => `${h.ip} - - [09/Dec/2026:${hms(h.t)} +0530] "${h.method} ${h.uri}${h.query ? '?' + h.query : ''} HTTP/1.1" ${h.status} ${h.size} "-" "${h.ua}"`).join('\n') + '\n'

const CONF = `# /etc/nginx/modsec/main.conf (excerpt) - web-01
Include /etc/nginx/modsec/modsecurity.conf
SecRuleEngine DetectionOnly          # week 1: log only, nothing is blocked
Include /etc/nginx/modsec/crs/crs-setup.conf
#   tx.blocking_paranoia_level = 1    (default)
#   tx.inbound_anomaly_score_threshold = 5   (default: one CRITICAL rule = 5 points is enough)
Include /etc/nginx/modsec/REQUEST-900-EXCLUSION-RULES-BEFORE-CRS.conf   # our exclusions go here (empty)
Include /etc/nginx/modsec/crs/rules/*.conf
`

const README = `PREPMITRA APPSEC - blue team workstation (read-only lab)

Date: Wednesday 9 December 2026. The new WAF on web-01 (nginx + ModSecurity + OWASP Core Rule Set,
paranoia level 1) has been in DetectionOnly mode for a week. On Monday we want it to BLOCK.
Evidence for 11:00 - 12:00 IST is under /evidence:

  /evidence/waf/modsec_error.log     one line per rule match. Requests whose total score reached the threshold
                                     also get a line from rule 949110 (the line that would have blocked them).
  /evidence/web-01/nginx/access.log  every request to www.prepmitra.example in the same hour
  /evidence/web-01/modsec-main.conf  how the WAF is configured today

Severity numbers in the WAF log: 2 = CRITICAL (5 points), 4 = WARNING (3 points).
Hosts:  web-01 = 10.40.0.20 (behind the load balancer)   uptime monitor = ${MONITOR}
Product note: ${FP_URI} is the SQL practice playground. Students type SQL queries into the "query" field
and we run them on a sandbox database. It is our most popular feature before GATE.

Type help to see the commands. Tickets are in the panel on the left.
Everything here is a training lab: the company, people, addresses and domains are invented.
`

const CHECKLIST = `WAF: FROM DETECTION TO BLOCKING (team checklist)
1. Measure: how many requests would be blocked (rule 949110), and by which rules?
2. Split false positives from attacks: group by rule, URI, argument and client.
3. Fix each false positive with the NARROWEST exclusion: one rule, one argument, one URI.
   Never disable a rule everywhere because one page trips it.
4. Check whether any attack got through while we were only watching. Detection is not protection.
5. Switch to blocking, watch the 949110 lines for a few days, keep a rollback ready.
`

export const DEF_WAF_TUNING: Project = {
  id: 'def-waf-tuning',
  field: 'cyber',
  category: 'defence',
  reportName: 'WAF tuning report',
  date: 'Wed Dec  9 12:05:31 IST 2026',
  where: {
    who: 'Application security engineers, blue-team / SOC engineers who own the WAF, and DevSecOps engineers, in in-house security teams or at managed security providers that run WAFs for clients. Cloud WAFs (AWS WAF, Azure WAF, Cloudflare) and ModSecurity/Coraza with the OWASP Core Rule Set all need the same tuning.',
    when: 'When a WAF is first deployed (always in detection/log-only mode first), before switching it to blocking, after every big release that adds new forms or APIs, and whenever users report "my request was blocked".',
    why: [
      'A WAF in detection mode protects nothing: it only writes logs while attacks go through. Getting it to blocking mode safely is the whole point.',
      'Untuned rules block real users (false positives), and the usual panic fix, turning a rule off everywhere, quietly removes protection against real attacks.',
      'Card-payment rules require it: PCI DSS v4.0 requirement 6.4.2 asks for an automated technical solution in front of public-facing web applications that continually detects and prevents web-based attacks. A WAF that only logs detects but does not prevent.',
      'The tuning decisions you record (which rule, which field, which URL, why) are what auditors and the next engineer need to trust the setup.',
    ],
  },
  role: 'Application Security Engineer',
  title: 'WAF tuning: block attacks, not students',
  company: 'PrepMitra',
  summary: 'A new WAF logged thousands of events in detection mode. Separate a real attacker from students whose SQL practice answers look like SQL injection, check what got through, and choose the narrowest fix before switching on blocking.',
  minutes: 55,
  premium: true,
  host: 'appsec-ws-01',
  user: 'appsec',
  brief: [
    'You are an application security engineer at PrepMitra, an online exam-preparation platform in Bengaluru with mock tests for GATE, JEE and campus placements. Last week the team put a web application firewall (ModSecurity with the OWASP Core Rule Set) in front of the main site, in detection-only mode.',
    'It logged thousands of events. Some are attacks. Many are students doing exactly what the product asks them to do. On Monday the WAF must start blocking, and nobody wants to block a student halfway through a mock test.',
    'You have one busy hour of WAF and web logs. Work the tickets in order; each answer unlocks the next. The WAF tuning report at the end is built from your answers.',
  ],
  team: [
    { name: 'Divya Raghavan', role: 'AppSec lead' },
    { name: 'Rohit Bansal', role: 'Backend engineer, practice platform' },
  ],
  files: {
    '/home/appsec/README.txt': README,
    '/home/appsec/checklists/waf-go-live.txt': CHECKLIST,
    '/evidence/waf/modsec_error.log': wafLog,
    '/evidence/web-01/nginx/access.log': accessLog,
    '/evidence/web-01/modsec-main.conf': CONF,
  },
  tickets: [
    {
      id: 'WAF-301', level: 'Easy', from: 'Divya Raghavan (AppSec lead)', title: 'How much would we block?',
      body: ['First, the big number. If the WAF had been in blocking mode during this hour, how many requests would it have blocked?', 'The rule that makes the blocking decision is 949110. Evidence: /evidence/waf/modsec_error.log'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(BLOCKS)],
        near: [{ answer: String(wafLines.length), says: 'That counts every rule match. One request can match several rules; count only the 949110 decision lines.' }] },
      hints: ['Each request that would be blocked has exactly one line with id "949110".', 'grep -c counts matching lines: grep -c \'id "949110"\' /evidence/waf/modsec_error.log'],
      solve: 'grep -c \'id "949110"\' /evidence/waf/modsec_error.log',
      review: 'Good. CRS uses anomaly scoring: each rule that matches adds points (5 for CRITICAL, 3 for WARNING), and at the end rule 949110 compares the total with the threshold (5 by default). So one CRITICAL match is enough to block, while a single WARNING, like the uptime monitor\'s numeric Host header, is not. That is why counting 949110 lines tells you how many requests would be blocked.',
      report: 'In one hour of detection-only logs, {answer} requests reached the anomaly threshold (rule 949110) and would have been blocked.',
    },
    {
      id: 'WAF-302', level: 'Easy', from: 'Divya Raghavan (AppSec lead)', title: 'Which rule fires most?',
      body: ['Leaving out 949110 (it is the summary, not a detection), which rule ID matched most often?'],
      answer: { kind: 'text', placeholder: 'rule id', accept: ['942100'],
        near: [{ answer: '949110', says: 'That is the scoring decision, not a detection rule. Look at the next one down.' }, { answer: '920350', says: 'That one fires on every uptime check, but count again: another rule has many more matches.' }] },
      hints: ['grep -o can pull out just the id "NNNNNN" part of each line.', 'grep -oE \'id "[0-9]+"\' /evidence/waf/modsec_error.log | sort | uniq -c | sort -nr'],
      solve: 'grep -oE \'id "[0-9]+"\' /evidence/waf/modsec_error.log | sort | uniq -c | sort -nr | head -3',
      review: '942100 is the CRS SQL injection rule that uses libinjection, a library that tokenises input and recognises SQL-like fragments. It is one of the most valuable rules in the set, so "it fires a lot" is a reason to look closer, not a reason to switch it off.',
      report: 'The most frequent detection was rule {answer} (SQL Injection Attack Detected via libinjection).',
    },
    {
      id: 'WAF-303', level: 'Medium', from: 'Rohit Bansal (backend)', title: 'Where does 942100 fire?',
      body: ['Students have been complaining in beta that "the WAF thing" flagged their answers. Which URI produces most of the 942100 matches?'],
      answer: { kind: 'text', placeholder: '/path', accept: [FP_URI, FP_URI.slice(1)],
        near: [{ answer: '/api/search', says: 'Some 942100 hits are on search, but far fewer. Count per URI.' }, { answer: LEAK_PATH, says: 'Hold on to that path, it matters later. But it is not where most 942100 matches come from.' }] },
      hints: ['Filter to the rule first: grep \'id "942100"\'. Each line has a [uri "..."] field.', 'grep \'id "942100"\' /evidence/waf/modsec_error.log | grep -oE \'uri "[^"]+"\' | sort | uniq -c | sort -nr'],
      solve: 'grep \'id "942100"\' /evidence/waf/modsec_error.log | grep -oE \'uri "[^"]+"\' | sort | uniq -c | sort -nr | head -1',
      review: 'Of course: it is the SQL practice playground. Students type real SQL, and a rule designed to spot SQL in user input does exactly its job. This is a textbook false positive: the request is legitimate, the rule is correct in general, and only this one place in the application is special.',
      report: 'Most 942100 matches came from {answer}, the SQL practice playground where students legitimately submit SQL.',
    },
    {
      id: 'WAF-304', level: 'Medium', from: 'Rohit Bansal (backend)', title: 'Which field exactly?',
      body: ['That endpoint takes several parameters (question id, language, the SQL text...). A good exclusion removes the rule from ONE argument, not the whole request. Which argument name triggers 942100 there?'],
      answer: { kind: 'text', placeholder: 'argument name', accept: ['query', 'ARGS:query', 'args:query'],
        near: [{ answer: 'q', says: 'ARGS:q is the search box (and the attacker). Look only at the practice playground lines.' }, { answer: 'body', says: 'ARGS:body belongs to the doubts forum. Look only at the practice playground lines.' }] },
      hints: ['The data field says "found within ARGS:<name>: ...".', `grep "${FP_URI}" /evidence/waf/modsec_error.log | grep -oE "ARGS:[a-z_]+" | sort | uniq -c`],
      solve: `grep "${FP_URI}" /evidence/waf/modsec_error.log | grep -oE "ARGS:[a-z_]+" | sort | uniq -c`,
      review: `Right. The exclusion we want reads, in words: "for requests to ${FP_URI}, do not let rule 942100 inspect ARGS:query". In ModSecurity that is a rule in REQUEST-900 using ctl:ruleRemoveTargetById=942100;ARGS:query, conditioned on REQUEST_URI, exactly like the examples in the CRS documentation. Everything else on that page, and that field everywhere else on the site, stays protected. The backend must of course still run those queries only on a sandbox database with a read-only user, because the WAF will no longer look at them.`,
      report: `Exclusion: remove rule 942100 from ARGS:{answer} on ${FP_URI} only (ctl:ruleRemoveTargetById in the REQUEST-900 exclusion file).`,
    },
    {
      id: 'WAF-305', level: 'Medium', from: 'Divya Raghavan (AppSec lead)', title: 'Now find the real attacker',
      body: ['With the playground noise set aside, someone is clearly probing us. Which client address sent the most requests that would have been blocked, outside the SQL playground?'],
      answer: { kind: 'text', placeholder: 'IP address', accept: [ATTACKER],
        near: [{ answer: HOSTEL, says: 'That address has the most 949110 lines overall, but every one is on the SQL playground: it is a hostel computer lab of students behind one NAT address. Exclude the playground first.' }, { answer: MONITOR, says: 'That is our uptime monitor. Its numeric Host header is only a WARNING and never reaches the threshold.' }, { answer: JS_STUDENT, says: 'That student posted one doubt containing HTML. Another, smaller false positive; look for someone with many.' }] },
      hints: [`Remove the playground lines with grep -v "${FP_URI}", keep only 949110 lines, then count by client.`,
        `grep -v "${FP_URI}" /evidence/waf/modsec_error.log | grep 'id "949110"' | grep -oE "client [0-9.]+" | sort | uniq -c | sort -nr`],
      solve: `grep -v "${FP_URI}" /evidence/waf/modsec_error.log | grep 'id "949110"' | grep -oE "client [0-9.]+" | sort | uniq -c | sort -nr | head -1`,
      review: 'That address worked through a classic checklist: SQL injection probes on search and coupons (942100), path traversal to /etc/passwd (930120) and script injection in the doubts forum (941100/941110). Notice that the address with the most blocks overall was a hostel full of students: a top-talker list on its own would have pointed us at the wrong people.',
      report: 'The attacker was {answer}: SQL injection on /api/search and /api/coupons/check, path traversal on /api/files/download, and XSS in the doubts forum.',
    },
    {
      id: 'WAF-306', level: 'Hard', from: 'Divya Raghavan (AppSec lead)', title: 'Count the true positives',
      body: ['For the report I need the number of real attack requests the WAF would have stopped: how many of that attacker\'s requests reached the blocking threshold?'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(ATT_BLOCKS)],
        near: [{ answer: String(wafLines.filter((l) => l.includes(`client ${ATTACKER}]`)).length), says: 'That counts every rule line from the attacker; some requests matched two rules. Count only their 949110 lines.' }, { answer: String(hits.filter((h) => h.ip === ATTACKER).length), says: 'That is every request they made, including harmless ones like /robots.txt. How many reached the threshold?' }] },
      hints: ['Two filters: the attacker\'s address and the 949110 rule.', `grep "client ${ATTACKER}]" /evidence/waf/modsec_error.log | grep -c 'id "949110"'`],
      solve: `grep "client ${ATTACKER}]" /evidence/waf/modsec_error.log | grep -c 'id "949110"'`,
      review: `So of ${BLOCKS} requests the WAF would have blocked, only ${ATT_BLOCKS} were the attacker. Everything else was students. That ratio is normal for an untuned WAF and is exactly why teams fear switching on blocking. After the one narrow exclusion, nearly all remaining blocks are real attacks.`,
      report: `True positives: {answer} attacker requests would have been blocked, out of ${BLOCKS} would-be blocks in total; the rest were false positives from students.`,
    },
    {
      id: 'WAF-307', level: 'Hard', from: 'Rohit Bansal (backend)', title: 'Did anything get through?',
      body: ['Detection mode means none of those attacks was blocked. Check the web server\'s side: which of the attacker\'s requests came back 200 OK with an unusually large response? Give the path (no query string).', 'Evidence: /evidence/web-01/nginx/access.log'],
      answer: { kind: 'text', placeholder: '/path', accept: [LEAK_PATH, LEAK_PATH.slice(1)],
        near: [{ answer: '/api/doubts', says: 'That is the attacker reading the forum page, a normal size. Look for a response much bigger than the same endpoint normally returns.' }, { answer: '/robots.txt', says: 'A tiny public file. Look for the biggest response to an attack request.' }] },
      hints: ['In combined format, field 9 is the status and field 10 is the response size in bytes.', `grep ${ATTACKER} /evidence/web-01/nginx/access.log | awk '{print $10, $9, $7}' | sort -nr | head`],
      solve: `grep ${ATTACKER} /evidence/web-01/nginx/access.log | awk '{print $10, $9, $7}' | sort -nr | head -1`,
      review: 'Bad news, and the most important finding of the week. A normal coupon check returns about 70 bytes; the injected OR \'1\'=\'1 returned 48 KB, which is almost certainly the whole coupon table. That is a real SQL injection in production code, and it must be fixed in the code with a parameterised query; the WAF only buys time. Rotate or disable the leaked coupon codes, check the coupon table for other sensitive columns, and open an incident.',
      report: 'While in detection mode, an SQL injection on {answer} returned 48 KB (likely the full coupon table) to the attacker. Code fix (parameterised query) and coupon rotation required; incident opened.',
    },
    {
      id: 'WAF-308', level: 'Hard', from: 'Divya Raghavan (AppSec lead)', title: 'How do we go live on Monday?',
      body: ['Rohit\'s team wants the WAF to stop flagging the playground. Several fixes are on the table. Which do we ship?'],
      answer: { kind: 'choice', options: [
        { text: 'Disable rule 942100 everywhere: it is the rule causing the noise.', why: 'It is also the rule that caught the coupon and search injections. Disabling it globally would remove SQL injection protection from the whole site to fix one field.' },
        { text: `Add a narrow exclusion: remove 942100 from ARGS:query on ${FP_URI} only, then switch to blocking and watch the 949110 lines for a few days with a rollback ready.`, right: true, why: 'It fixes exactly the false positive you measured and keeps every other rule, field and page protected. This is the approach the CRS documentation recommends.' },
        { text: 'Lower the paranoia level so that the rules become less strict.', why: 'We are already at paranoia level 1, the lowest. 942100 is a level 1 rule, so this changes nothing for the playground while making you believe it did.' },
        { text: `Allow-list the hostel address ${HOSTEL} so its students are never inspected.`, why: 'Students from every other network still get blocked, and anyone on that NAT, including an attacker, would bypass the WAF entirely. Allow-listing addresses hides false positives instead of fixing them.' },
        { text: 'Stay in detection mode for another month to collect more data.', why: 'You already have enough data to tune, and detection mode let a real SQL injection leak data this week. Every extra week is unprotected.' },
      ] },
      hints: ['The best fix is the smallest one that removes the false positive and nothing else.', 'Rule, argument, URI: which option names all three?'],
      review: 'That is the professional pattern: measure, exclude narrowly, enforce, monitor. Write each exclusion with a comment saying who asked, why, and the ticket number, so the next engineer understands it. And remember the WAF is a seat belt: the coupon injection still needs a code fix, and the playground still needs its sandbox database and read-only user.',
      report: `Go-live plan: one narrow exclusion (942100 on ARGS:query at ${FP_URI}), switch SecRuleEngine to On at paranoia level 1 with the default threshold, monitor 949110 for a week with a rollback plan; fix the coupon SQL injection in code.`,
    },
  ],
  skills: [
    { label: 'Write a WAF rule for SQL injection (challenge)', href: '#c-cyber-waf-sqli-rule' },
    { label: 'Fix an SQL injection in code (challenge)', href: '#c-fix-sql-injection' },
    { label: 'Escape output to stop XSS (challenge)', href: '#c-cyber-xss-escape-fix' },
    { label: 'Glossary: SQL injection', href: '#term-sql-injection' },
    { label: 'Glossary: OWASP Top 10', href: '#term-owasp-top-10' },
  ],
  debrief: [
    'A WAF finding has four parts: rule, URI, argument and client. Grouping by each of them turned "thousands of scary events" into one false positive and one attacker.',
    'Fix false positives as narrowly as possible (one rule, one argument, one URI). Disabling a rule globally or allow-listing addresses removes protection you will need later.',
    'Detection mode is not protection. Always check the web server\'s responses to the attacks you find: here an SQL injection had already leaked data, and only a code fix closes it.',
  ],
  refs: [
    { label: 'OWASP CRS documentation: False Positives and Tuning', url: 'https://coreruleset.org/docs/2-how-crs-works/2-3-false-positives-and-tuning/' },
    { label: 'OWASP CRS rules on GitHub (rule IDs and messages)', url: 'https://github.com/coreruleset/coreruleset' },
    { label: 'OWASP SQL Injection Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html' },
    { label: 'OWASP Top 10 (2021): A03 Injection', url: 'https://owasp.org/Top10/2021/A03_2021-Injection/' },
    { label: 'MITRE ATT&CK T1190: Exploit Public-Facing Application', url: 'https://attack.mitre.org/techniques/T1190/' },
  ],
}
