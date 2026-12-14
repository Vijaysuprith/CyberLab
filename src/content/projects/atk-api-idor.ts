import type { HttpResp, Project } from './types'

// Authorised API security test of CampusNest, an invented college ERP mobile app. The API is a stored lab
// (p.lab.http): curl reads canned responses, nothing real is contacted. The client created two test student
// accounts for the tester, so every cross-account check uses the tester's own second account, never a real student.
// scripts/check_projects.ts proves every ticket can be solved with its `solve` command.

const API = 'http://api.campusnest.example'
const TOKEN_A = 'test-A-7f3c9e'
const TOKEN_B = 'test-B-2d81aa'
const ID_A = '41207'
const ID_B = '41208'

const json = (status: number, body: unknown, headers: Record<string, string> = {}): HttpResp =>
  ({ status, headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body, null, 2) })
const unauth = json(401, { error: 'missing or invalid token' })

const profile = (id: string, name: string, email: string, roll: string, guardian: string, fee: number) => ({
  id: Number(id), name, roll_no: roll, programme: 'B.Tech CSE', semester: 5, email,
  guardian_phone: guardian, fee_due_inr: fee,
  password_hash: `$2b$12$EXAMPLEhashEXAMPLEhashEXAMPLEhashEXAMPLEhash${id.slice(-2)}`,
})
const PROFILE_A = profile(ID_A, 'Test Student One', 'tester1@campusnest.example', '22CS9001', '+91-XXXXX-X0001', 0)
const PROFILE_B = profile(ID_B, 'Ananya Test-Two', 'tester2@campusnest.example', '22CS9002', '+91-XXXXX-X0002', 42500)

const marks = (id: string) => ({ student: Number(id), semester: 4, sgpa: id === ID_A ? 8.1 : 7.4, courses: [{ code: 'CS401', grade: 'A' }, { code: 'CS402', grade: 'B+' }] })

const HTTP: Record<string, HttpResp | HttpResp[]> = {
  [`${API}/v1/docs`]: { status: 200, headers: { 'Content-Type': 'text/plain' }, body: `CampusNest API v1 (mobile app backend)
All calls need:  Authorization: Bearer <token>

GET  /v1/me                              who am I (returns your student id)
GET  /v1/students/{id}/profile           a student's profile
GET  /v1/students/{id}/marks             a student's marks
GET  /v1/library/search?q={text}         search the library catalogue
POST /v1/auth/otp/verify                 body: phone=...&otp=......   (login by SMS OTP)

Security notes (from the developers):
- "Students can only see their own profile and marks."
- "OTP verify is limited to 5 attempts."
` },
  [`${API}/v1/me`]: [
    { if: `Bearer ${TOKEN_A}`, ...json(200, { id: Number(ID_A), name: PROFILE_A.name }) },
    { if: `Bearer ${TOKEN_B}`, ...json(200, { id: Number(ID_B), name: PROFILE_B.name }) },
    unauth,
  ],
  [`${API}/v1/students/${ID_A}/profile`]: [
    { if: `Bearer ${TOKEN_A}`, ...json(200, PROFILE_A) },
    { if: `Bearer ${TOKEN_B}`, ...json(200, PROFILE_A) },
    unauth,
  ],
  [`${API}/v1/students/${ID_B}/profile`]: [
    { if: `Bearer ${TOKEN_B}`, ...json(200, PROFILE_B) },
    { if: `Bearer ${TOKEN_A}`, ...json(200, PROFILE_B) }, // the bug: no object-level check
    unauth,
  ],
  [`${API}/v1/students/*`]: [
    { if: 'Bearer test-', ...json(200, { note: 'Lab note: only the two test accounts (41207, 41208) are in scope. Requesting other students\' records would expose real people\'s data, so this lab returns nothing for them. One test account reading the other already proves the flaw.' }) },
    unauth,
  ],
  [`${API}/v1/students/${ID_A}/marks`]: [
    { if: `Bearer ${TOKEN_A}`, ...json(200, marks(ID_A)) },
    { if: 'Bearer ', ...json(403, { error: 'forbidden: you can only view your own marks' }) },
    unauth,
  ],
  [`${API}/v1/students/${ID_B}/marks`]: [
    { if: `Bearer ${TOKEN_B}`, ...json(200, marks(ID_B)) },
    { if: 'Bearer ', ...json(403, { error: 'forbidden: you can only view your own marks' }) },
    unauth,
  ],
  [`${API}/v1/library/search?q=*`]: [
    { if: "'", ...json(500, { error: 'internal error', detail: 'ERROR:  unterminated quoted string at or near "\'" LINE 1: ...title, author FROM books WHERE title ILIKE \'%\'...  (PostgreSQL 15.8)' }) },
    { if: 'Bearer test-', ...json(200, { results: [{ title: 'Computer Networks', author: 'A. S. Tanenbaum', copies: 4 }, { title: 'Operating System Concepts', author: 'Silberschatz', copies: 6 }] }) },
    unauth,
  ],
  [`POST ${API}/v1/auth/otp/verify`]: [
    { if: 'otp=491026', ...json(200, { token: TOKEN_B, note: 'logged in' }) },
    json(401, { error: 'invalid otp' }, { 'Cache-Control': 'no-store' }),
  ],
}

// The client's own automated test of OTP limits, run yesterday against tester2's phone (a test SIM in scope)
function otpLog(): string {
  const out: string[] = ['# otp-limit-check run 13 Dec 2026 16:02 IST against tester2 (test SIM), 1 request per second', 'time      attempt  otp     status  retry-after  body']
  for (let i = 1; i <= 60; i++) {
    const s = 2 * 60 + i
    const t = `16:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
    const otp = String(100000 + ((i * 7919) % 899999)).padStart(6, '0')
    out.push(`${t}  ${String(i).padStart(7)}  ${otp}  401     -            {"error":"invalid otp"}`)
  }
  return out.join('\n') + '\n'
}

const SCOPE = `RULES OF ENGAGEMENT - CampusNest mobile API test (NAL-2026-034)
Client contact:  Dr. Rekha Menon, CTO, CampusNest (call for any critical finding)
Window:          Mon 14 Dec 2026, 10:00-18:00 IST
In scope:        ${API} (the lab copy of the production API)
Test accounts:   tester1  student id ${ID_A}  token ${TOKEN_A}
                 tester2  student id ${ID_B}  token ${TOKEN_B}
Allowed:         any API call made with the two test accounts; reading other test-account data to prove an access flaw;
                 error-revealing input (a single quote) to detect injection.
Not allowed:     reading or changing any real student's data, extracting database contents beyond one proof of error,
                 more than 60 OTP attempts per test phone, denial of service.
`

const README = `NILGIRI ASSURANCE LABS - test laptop (read-only lab)

Engagement:  API security test for CampusNest (college ERP app used by 30+ colleges in Kerala and Tamil Nadu)
Read first:  ~/engagement/rules-of-engagement.txt
Checklist:   ~/engagement/api-checklist.txt
Evidence:    ~/evidence/otp-limit-check.log   (the client's own OTP limit test from yesterday)

Lab host:    api.campusnest.example (curl only; responses are stored, nothing real is contacted)
Tip:         send your token like this:  curl -H "Authorization: Bearer ${TOKEN_A}" ${API}/v1/me

Everything here is a training lab: the companies, people, tokens, addresses and domains are invented.
`

const CHECKLIST = `API TEST CHECKLIST (based on the OWASP API Security Top 10, 2023)
API1  Broken object level authorization: can user A read or change user B's object by changing an id?
API2  Broken authentication: OTP / password limits, token handling
API3  Broken object property level authorization: does a response carry fields the client should never see?
API4  Unrestricted resource consumption: rate limits
API8  Security misconfiguration: verbose errors, debug output
Injection (OWASP Top 10 A03): does odd input reach the database unescaped?
Record for each finding: request, response, time, test account used.
`

export const ATK_API_IDOR: Project = {
  id: 'atk-api-idor',
  field: 'cyber',
  category: 'attack',
  reportName: 'API security test report',
  date: 'Mon Dec 14 14:20:33 IST 2026',
  role: 'Application Security Tester',
  title: 'API test: can one student read another\'s file?',
  company: 'CampusNest',
  summary: 'An authorised test of a college ERP app\'s REST API with two test accounts. Use curl with bearer tokens to find broken object-level authorization, a response that leaks a password hash, a database error and an OTP check with no limit.',
  minutes: 45,
  premium: true,
  host: 'nal-kali-07',
  user: 'tester',
  scope: [
    `In scope: ${API} (lab copy of the production API), Mon 14 Dec 2026, 10:00-18:00 IST. Two test accounts were created for you: tester1 (id ${ID_A}) and tester2 (id ${ID_B}).`,
    'Allowed: any call with the test accounts, reading one test account\'s data from the other to prove an access flaw, a single quote to detect injection.',
    'Not allowed: reading or changing any real student\'s data, extracting database contents, more than 60 OTP attempts per test phone, denial of service. Critical findings go to the CTO at once.',
  ],
  where: {
    who: 'Application security engineers in product companies, API and mobile app testers at security consultancies, and bug bounty hunters on platforms such as HackerOne and Bugcrowd, always under a written scope.',
    when: 'Before a new app version or API goes live, after big feature changes, when a college or bank customer asks for a security test report, and continuously in bug bounty programmes.',
    why: [
      'Broken object level authorization is number one in the OWASP API Security Top 10 (2023): APIs often check that you are logged in, but not that the object you ask for is yours.',
      'Mobile apps hide the API from users but not from anyone with a proxy: every id the app sends can be changed. Testing has to happen at the API, not the app screens.',
      'Student records hold personal data (phone numbers, fees, marks). A leak triggers duties under India\'s Digital Personal Data Protection Act 2023, and colleges ask vendors for proof of testing.',
      'These flaws are cheap to fix once found (one server-side check) and very expensive after a leak.',
    ],
  },
  brief: [
    'Today you test the API behind CampusNest, an ERP app that students use for marks, fees and the library. The client made two test student accounts for you, so you can prove access flaws without touching any real student.',
    'You have curl on a test laptop that reaches only the lab copy of the API. Read the API docs at /v1/docs first, then work through the tickets. The developers\' own claims in the docs are what you are checking.',
    'Each finding unlocks the next ticket. At the end you get an API security test report built from your answers.',
  ],
  team: [
    { name: 'Lavanya', role: 'Lead penetration tester' },
    { name: 'Dr. Rekha Menon', role: 'CTO at CampusNest (client contact)' },
  ],
  files: {
    '/home/tester/README.txt': README,
    '/home/tester/engagement/rules-of-engagement.txt': SCOPE,
    '/home/tester/engagement/api-checklist.txt': CHECKLIST,
    '/home/tester/evidence/otp-limit-check.log': otpLog(),
  },
  lab: { http: HTTP },
  tickets: [
    {
      id: 'API-201', level: 'Easy', from: 'Lavanya (lead tester)', title: 'Who am I?',
      body: ['Start by checking that your token works. Call /v1/me with tester1\'s token (it is in the README and the rules of engagement).', 'What student id does the API say you are?'],
      answer: { kind: 'text', placeholder: 'student id', accept: [ID_A],
        near: [{ answer: ID_B, says: 'That is tester2. Which id does /v1/me return for tester1\'s token?' }, { answer: '22CS9001', says: 'That is the roll number. The API uses a numeric student id.' }] },
      hints: ['Without a token you get 401. Add the header with -H.', `curl -H "Authorization: Bearer ${TOKEN_A}" ${API}/v1/me`],
      solve: `curl -H "Authorization: Bearer ${TOKEN_A}" ${API}/v1/me`,
      review: 'Good. Always confirm your own identity first, so you can tell "the API gave me my data" from "the API gave me someone else\'s". Note that the ids are small sequential numbers: a hint that an attacker could simply count up.',
      report: 'Test accounts confirmed: tester1 is student {answer}, tester2 is 41208.',
    },
    {
      id: 'API-202', level: 'Medium', from: 'Lavanya (lead tester)', title: 'Change one number',
      body: ['The docs say "students can only see their own profile". Test it: as tester1, request tester2\'s profile (id 41208) with tester1\'s token.', 'If it works, what name is in the record you get back?'],
      answer: { kind: 'text', placeholder: 'name in the record', accept: ['Ananya Test-Two'],
        near: [{ answer: 'Test Student One', says: 'That is tester1\'s own name: check that you requested id 41208 while sending tester1\'s token.' }] },
      hints: [`The path is /v1/students/{id}/profile. Keep tester1's token, change only the id.`, `curl -H "Authorization: Bearer ${TOKEN_A}" ${API}/v1/students/${ID_B}/profile`],
      solve: `curl -H "Authorization: Bearer ${TOKEN_A}" ${API}/v1/students/${ID_B}/profile`,
      review: 'That is broken object level authorization (BOLA, also called IDOR): the API checks that the token is valid, but not that student 41208 belongs to it. With sequential ids, one script could read every student\'s profile in every college. We proved it with our own second account, which is all the evidence needed. Compare /marks: try tester1\'s token on 41208\'s marks and you get 403, so the developers know how to do the check, they just missed it on /profile.',
      report: `Critical (OWASP API1:2023, BOLA): GET /v1/students/{id}/profile returns any student's profile to any logged-in user. Proven by reading tester2's record ("{answer}") with tester1's token. /marks correctly returns 403.`,
    },
    {
      id: 'API-203', level: 'Medium', from: 'Lavanya (lead tester)', title: 'Too much in the response',
      body: ['Look closely at your own profile response. The app shows name, roll number and fees. One field in the JSON should never leave the server at all.', 'Which field name?'],
      answer: { kind: 'text', placeholder: 'field name', accept: ['password_hash'],
        near: [{ answer: 'guardian_phone', says: 'That is personal data and is shown to the student in the app. Which field is a secret the server itself uses?' }, { answer: 'fee_due_inr', says: 'The app shows fees to the student. Which field is never needed by any client?' }] },
      hints: [`curl -H "Authorization: Bearer ${TOKEN_A}" ${API}/v1/students/${ID_A}/profile`, 'Look for anything that looks like $2b$..., a bcrypt hash.'],
      solve: `curl -H "Authorization: Bearer ${TOKEN_A}" ${API}/v1/students/${ID_A}/profile | grep -i hash`,
      review: 'The API returns the whole database row and lets the app pick what to show. Combined with the BOLA bug, anyone can collect every student\'s password hash and try to crack weak passwords offline. Fix: build responses from an explicit list of allowed fields (a response schema or serializer), never "the whole object".',
      report: 'High (OWASP API3:2023): profile responses include the field {answer} (bcrypt hash). Responses should be built from an allow-list of fields.',
    },
    {
      id: 'API-204', level: 'Medium', from: 'Lavanya (lead tester)', title: 'One quote in the search box',
      body: ['The library search takes free text. Send a search containing a single quote (for example q=ab\') and see how the server copes.', 'Which database product does the error message reveal?'],
      answer: { kind: 'text', placeholder: 'database product', accept: ['PostgreSQL', 'postgres', 'PostgreSQL 15.8', 'postgresql 15'],
        near: [{ answer: 'MySQL', says: 'Read the error text again: which product and version are named at the end?' }] },
      hints: ['Put the URL in double quotes so the shell keeps the single quote: curl -H "Authorization: Bearer ..." "URL"', `curl -H "Authorization: Bearer ${TOKEN_A}" "${API}/v1/library/search?q=ab'"`],
      solve: `curl -H "Authorization: Bearer ${TOKEN_A}" "${API}/v1/library/search?q=ab'"`,
      review: 'A quote that breaks the query means user input is pasted into SQL text instead of being passed as a parameter: SQL injection. The rules allow one proof of error and no more, and that is all the client needs to fix it. The verbose error (query text, product, version) is a second finding. Fix: parameterised queries everywhere, and generic error messages to clients.',
      report: 'Critical (Injection): /v1/library/search builds SQL from the q parameter; a single quote causes a database error that also reveals the query and the product ({answer}). Fix with parameterised queries and generic errors.',
    },
    {
      id: 'API-205', level: 'Medium', from: 'Lavanya (lead tester)', title: 'Is the OTP limit real?',
      body: ['The docs promise "OTP verify is limited to 5 attempts". The client ran its own check yesterday against tester2\'s test phone: ~/evidence/otp-limit-check.log', 'How many wrong attempts were made in that run without the server ever blocking or slowing them (no 429, no retry-after)?'],
      answer: { kind: 'text', placeholder: 'a number', accept: ['60', 'sixty'],
        near: [{ answer: '5', says: 'That is what the docs promise. Count what the log actually shows.' }, { answer: '62', says: 'That counts the two header lines too. Count only attempt lines.' }] },
      hints: ['Every attempt line has status 401. Count them.', 'grep -c "  401  " ~/evidence/otp-limit-check.log, and check there is no 429 with grep -c 429'],
      solve: 'grep -c " 401 " /home/tester/evidence/otp-limit-check.log',
      review: 'Sixty wrong guesses, sixty plain 401s: no limit. A 6-digit OTP has a million values; with no limit and parallel requests, guessing one inside its validity window becomes practical, which means taking over any student\'s account by phone number. Fix: limit attempts per OTP and per phone (then expire the OTP), return 429 with Retry-After, and alert on bursts.',
      report: 'High (OWASP API2:2023 and API4:2023): POST /v1/auth/otp/verify has no attempt limit; {answer} consecutive wrong OTPs were accepted for checking without any block, contrary to the documented limit of 5.',
    },
    {
      id: 'API-206', level: 'Hard', from: 'Dr. Rekha Menon (client CTO)', title: 'What is the right fix for the profile bug?',
      body: ['Our developers have three ideas for the profile bug and want your advice before tonight\'s hotfix. Which one actually fixes it?'],
      answer: { kind: 'choice', options: [
        { text: 'Replace the numeric ids with long random UUIDs so nobody can guess another student\'s id.', why: 'Harder to guess, but ids still leak (shared links, logs, class lists, other API responses). It hides the bug instead of fixing it.' },
        { text: 'Hide the other students\' ids in the mobile app so users cannot see them.', why: 'The attacker does not use the app: they call the API directly with curl or a proxy, exactly as you did.' },
        { text: 'On the server, for every request, check that the logged-in user is allowed to see that student (their own id, or staff with rights for that college), and return 403 otherwise; add an automated test that tries one account\'s token on another account\'s id.', right: true, why: 'Authorization must be decided by the server for each object, from the token, just as /marks already does. The automated test keeps the bug from coming back in a later release.' },
        { text: 'Add a web application firewall rule that blocks requests with ids that differ from the user\'s id.', why: 'A WAF does not know which ids belong to which user. The check belongs in the application code.' },
      ] },
      hints: ['Who decides whether a request is allowed: the app, the network, or the server code?', 'Which endpoint in this API already gets it right?'],
      review: 'Right. The pattern is "deny by default, check ownership on the server for every object", and an automated cross-account test in CI. UUIDs are fine as an extra layer, never as the fix. After the hotfix we retest the same calls with the same two accounts: a finding is only closed when the retest passes.',
      report: 'Recommended fix for BOLA: server-side ownership checks on every object request (as /marks does), deny by default, and an automated cross-account test in CI; retest after the hotfix.',
    },
  ],
  skills: [
    { label: 'Fix an IDOR (challenge)', href: '#c-cyber-idor-fix' },
    { label: 'Fix SQL injection (challenge)', href: '#c-fix-sql-injection' },
    { label: 'Rate-limit a login (challenge)', href: '#c-cyber-login-rate-limit' },
    { label: 'Fix mass assignment (challenge)', href: '#c-cyber-mass-assignment-fix' },
    { label: 'Glossary: API', href: '#term-api' },
  ],
  debrief: [
    'APIs are tested by asking the same question over and over: "what if I change this one value?" An id, a field, a quote, a count. Most serious API bugs are found that way, not with special tools.',
    'Test with accounts you own. Two test accounts are enough to prove any access-control flaw without touching a real person\'s data.',
    'A finding is only useful with a fix the developers can apply today and a way to check it stays fixed (a retest and an automated test).',
  ],
  refs: [
    { label: 'OWASP API Security Top 10 (2023)', url: 'https://owasp.org/API-Security/editions/2023/en/0x11-t10/' },
    { label: 'OWASP API1:2023 Broken Object Level Authorization', url: 'https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/' },
    { label: 'OWASP SQL Injection Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html' },
    { label: 'OWASP Web Security Testing Guide', url: 'https://owasp.org/www-project-web-security-testing-guide/' },
    { label: 'RFC 6585: HTTP status 429 Too Many Requests', url: 'https://www.rfc-editor.org/rfc/rfc6585' },
  ],
}
