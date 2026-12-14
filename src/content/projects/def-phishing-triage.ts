import type { Project } from './types'

// Phishing triage at Nilgiri Institute of Technology, an invented engineering college in Coimbatore. The evidence is
// generated the same way every time (seeded), so answers never change. scripts/check_projects.ts proves each ticket
// can be solved in the lab terminal with its `solve` command.

const ORG = 'nilgiritech.example'
const LOOK = 'nilgiritech-hr.example'
const SENDER_IP = '203.0.113.58'
const FAKE_ORIGIN = '198.51.100.201'
const MSGID = '<20261208094103.7Q2K9F@mailer.nilgiritech-hr.example>'
const DELIVERED = 137
const BOUNCED = 4
const SUBMITTERS = ['s.ramesh', 'k.devi', 'a.joseph']

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const r = rng(20261208)
const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const pad = (n: number) => String(n).padStart(2, '0')
const hms = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
const at = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s
const alnum = (n: number) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'[int(0, 33)]).join('')

// ---------------------------------------------------------------- staff mailboxes
const FIRST = ['a', 'b', 'c', 'd', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v']
const LAST = ['ramesh', 'devi', 'joseph', 'krishnan', 'subramaniam', 'lakshmi', 'murugan', 'varghese', 'iyer', 'nair', 'pillai', 'kumar', 'priya', 'balaji', 'anand', 'menon', 'raja', 'selvam', 'gopal', 'shankar', 'mohan', 'rani', 'thomas', 'babu']
const staff = new Set<string>(SUBMITTERS)
while (staff.size < DELIVERED + 20) staff.add(`${pick(FIRST)}.${pick(LAST)}${r() < 0.2 ? int(2, 9) : ''}`)
const STAFF = [...staff]
const RECIPIENTS = STAFF.slice(0, DELIVERED) // includes the three who submitted
const CLICKERS = [...SUBMITTERS, ...RECIPIENTS.slice(10, 19)]

// ---------------------------------------------------------------- /evidence/mail/reported.eml
const EML = `Return-Path: <bounce-8812@mailer.${LOOK}>
Received: from mx1.${ORG} (mx1.${ORG} [10.30.0.25])
	by mbx2.${ORG} (Postfix) with ESMTPS id 4F2C81A0B7
	for <s.ramesh@${ORG}>; Tue,  8 Dec 2026 09:41:07 +0530 (IST)
Authentication-Results: mx1.${ORG};
	spf=pass smtp.mailfrom=mailer.${LOOK};
	dkim=pass header.d=${LOOK} header.s=s1;
	dmarc=fail header.from=${ORG}
Received: from mailer.${LOOK} (mailer.${LOOK} [${SENDER_IP}])
	by mx1.${ORG} (Postfix) with ESMTP id 9B7E3C2241
	for <s.ramesh@${ORG}>; Tue,  8 Dec 2026 09:41:05 +0530 (IST)
DKIM-Signature: v=1; a=rsa-sha256; c=relaxed/relaxed; d=${LOOK}; s=s1;
	h=from:reply-to:to:subject:date:message-id:mime-version:content-type;
	bh=Zm9yIHRyYWluaW5nIG9ubHk7IG5vdCBhIHJlYWwgaGFzaA==;
	b=VGhpcyBpcyBhbiBpbnZlbnRlZCBzaWduYXR1cmUgZm9yIGEgdHJhaW5pbmcgbGFiLg==
Received: from mail.${ORG} (mail.${ORG} [10.30.0.20])
	by mailer.${LOOK} with ESMTPA id 7Q2K9F;
	Tue,  8 Dec 2026 09:41:03 +0530
Received: from payroll-pc (unknown [${FAKE_ORIGIN}])
	by mail.${ORG} with HTTP;
	Tue,  8 Dec 2026 09:40:58 +0530
X-Originating-IP: [${FAKE_ORIGIN}]
From: "NIT Accounts & Payroll" <payroll@${ORG}>
Reply-To: "Payroll Desk" <payroll-desk@${LOOK}>
To: "Undisclosed recipients" <undisclosed-recipients@${ORG}>
Subject: Salary revision 2026-27: confirm your bank details before 10 Dec
Date: Tue, 8 Dec 2026 09:40:58 +0530
Message-ID: ${MSGID}
MIME-Version: 1.0
Content-Type: multipart/alternative; boundary="b1_7Q2K9F"

--b1_7Q2K9F
Content-Type: text/plain; charset=UTF-8
Content-Transfer-Encoding: 7bit

Dear Staff Member,

As approved in the Governing Council meeting, revised pay scales take effect
from January 2026 with arrears. To receive your arrears in the December salary,
confirm your login and bank details on the staff portal before 10 December.

Confirm now: https://portal.${LOOK}/salary/login

Accounts & Payroll
Nilgiri Institute of Technology

--b1_7Q2K9F
Content-Type: text/html; charset=UTF-8
Content-Transfer-Encoding: 7bit

<html><body style="font-family:Arial,sans-serif">
<p>Dear Staff Member,</p>
<p>As approved in the Governing Council meeting, <b>revised pay scales take effect from January 2026 with arrears</b>.
To receive your arrears in the December salary, confirm your login and bank details on the staff portal before <b>10 December</b>.</p>
<p><a href="https://portal.${LOOK}/salary/login?ref=dec26">https://erp.${ORG}/salary/revision</a></p>
<p style="color:#888">Accounts &amp; Payroll<br>Nilgiri Institute of Technology, Coimbatore</p>
</body></html>

--b1_7Q2K9F--
`

// ---------------------------------------------------------------- /evidence/mail/gateway.log
function gatewayLog(): string {
  const ev: [number, string][] = []
  const senders = [`noreply@erp.${ORG}`, `library@${ORG}`, `principal.office@${ORG}`, `exam.cell@${ORG}`, 'alerts@bank-statements.example', 'news@ieee-chapter.example',
    'no-reply@scholar-alerts.example', 'support@lms-vendor.example', `placement@${ORG}`, 'office@aicte-updates.example']
  const subjects = ['Leave application approved', 'Library due reminder', 'Internal assessment schedule', 'Account statement', 'Monthly newsletter', 'New citations to your articles',
    'Ticket updated', 'Campus drive: register by Friday', 'Circular: holiday on 25 Dec']
  const line = (t: number, id: string, from: string, to: string, subj: string, auth: string, action: string) =>
    ev.push([t, `2026-12-08T${hms(t)}+05:30 mx1 postfix/gw[${int(2100, 2999)}]: msgid=${id} from=<${from}> to=<${to}@${ORG}> subject="${subj}" ${auth} action=${action}`])
  for (let t = at(8, 0); t < at(11, 0); t += int(100, 220)) {
    const from = pick(senders), internal = from.endsWith(ORG)
    const id = `<${alnum(12)}@${from.split('@')[1]}>`
    const n = r() < 0.15 ? int(2, 4) : 1
    const subj = pick(subjects), auth = internal ? 'spf=pass dkim=pass dmarc=pass' : pick(['spf=pass dkim=pass dmarc=pass', 'spf=pass dkim=none dmarc=pass'])
    for (let i = 0; i < n; i++) line(t + i, id, from, pick(STAFF), subj, auth, 'delivered')
  }
  // a little spam the gateway already handled
  for (let i = 0, t = at(8, 3); i < 6; i++, t += int(600, 1500)) line(t, `<${alnum(12)}@bulk-offers.example>`, 'deals@bulk-offers.example', pick(STAFF), 'You have won a gift card', 'spf=fail dkim=none dmarc=fail', 'rejected reason=spam-score')
  // the phish: one message, many recipients
  const subj = 'Salary revision 2026-27: confirm your bank details before 10 Dec'
  const auth = 'spf=pass dkim=pass dmarc=fail'
  let t = at(9, 41, 5)
  RECIPIENTS.forEach((u, i) => { line(t, MSGID, `bounce-8812@mailer.${LOOK}`, u, subj, auth, 'delivered'); if (i % 9 === 8) t += 1 })
  for (let i = 0; i < BOUNCED; i++) line(t + 1, MSGID, `bounce-8812@mailer.${LOOK}`, `${pick(FIRST)}.former${int(10, 99)}`, subj, auth, 'rejected reason=unknown-user')
  return ev.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('\n') + '\n'
}

// ---------------------------------------------------------------- /evidence/proxy/access.log (Squid native format, TLS inspected)
function proxyLog(): string {
  const ev: [number, string][] = []
  const base = Date.UTC(2026, 11, 8, 0, 0, 0) / 1000 - 19800 // midnight IST on 8 Dec as Unix time
  const ipOf = new Map(STAFF.map((u, i) => [u, `10.30.${4 + (i % 6)}.${20 + i}`]))
  const sites = [`https://erp.${ORG}/dashboard`, `https://lms.${ORG}/course/view.php?id=${int(100, 400)}`, 'https://scholar.search.example/scholar?q=finite+element', 'https://news.example/india',
    'https://docs.office-suite.example/sheet/edit', 'https://video.example/watch?v=lecture', `https://library.${ORG}/opac/search`, 'https://maps.example/coimbatore']
  const line = (t: number, user: string, method: string, url: string, code: number, size: number, type: string, dst: string) => {
    const ms = String(int(0, 999)).padStart(3, '0')
    ev.push([t, `${base + t}.${ms} ${String(int(40, 900)).padStart(6)} ${ipOf.get(user) ?? '10.30.9.9'} TCP_MISS/${code} ${size} ${method} ${url} ${user} HIER_DIRECT/${dst} ${type}`])
  }
  for (let t = at(9, 0); t < at(11, 0); t += int(35, 80)) {
    const u = pick(STAFF), url = pick(sites)
    line(t, u, 'GET', url, 200, int(2000, 90000), 'text/html', url.includes(ORG) ? '10.30.0.40' : `192.0.2.${int(10, 200)}`)
    if (url.includes('erp.') && r() < 0.3) line(t + 2, u, 'POST', `https://erp.${ORG}/login`, 302, 512, 'text/html', '10.30.0.40')
  }
  // clicks on the phishing link
  CLICKERS.forEach((u, i) => {
    const t = at(9, 44) + i * int(90, 400)
    line(t, u, 'GET', `https://portal.${LOOK}/salary/login?ref=dec26`, 200, 14822, 'text/html', '203.0.113.59')
    line(t + 1, u, 'GET', `https://portal.${LOOK}/salary/assets/nit-logo.png`, 200, 20511, 'image/png', '203.0.113.59')
    if (SUBMITTERS.includes(u)) {
      line(t + int(40, 90), u, 'POST', `https://portal.${LOOK}/salary/login`, 302, 318, 'text/html', '203.0.113.59')
      line(t + 95, u, 'GET', `https://portal.${LOOK}/salary/bank-details`, 200, 9921, 'text/html', '203.0.113.59')
      if (u === 'k.devi') line(t + 130, u, 'POST', `https://portal.${LOOK}/salary/login`, 302, 318, 'text/html', '203.0.113.59') // typed it twice
      line(t + 160, u, 'POST', `https://portal.${LOOK}/salary/bank-details`, 302, 318, 'text/html', '203.0.113.59')
    }
  })
  return ev.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('\n') + '\n'
}

const README = `NILGIRI INSTITUTE OF TECHNOLOGY - IT SECURITY CELL (read-only lab)

Tuesday 8 December 2026. Since 10:05 the helpdesk has had calls about a "salary revision" email.
Evidence collected for you:

  /evidence/mail/reported.eml     the email as reported by s.ramesh (Mechanical), full headers
  /evidence/mail/gateway.log      mail gateway log for this morning (mx1, 08:00-11:00)
  /evidence/proxy/access.log      web proxy log 09:00-11:00 (Squid format; TLS is inspected,
                                  so full https URLs are logged). Fields: time elapsed client
                                  code/status bytes method URL user hierarchy/server type

Our hosts: mx1.${ORG} = 10.30.0.25 (inbound mail gateway), mbx2.${ORG} (mailboxes),
           mail.${ORG} = 10.30.0.20 (outbound relay), erp.${ORG} (real staff portal)
Lab DNS: dig works for ${ORG} and other names in this case, e.g. dig +short ${ORG} TXT

Everything here is a training lab: the institute, people, addresses and domains are invented.
`

const PLAYBOOK = `PHISHING TRIAGE PLAYBOOK
1. Read the headers bottom to top, but trust only the Received lines added by OUR servers.
2. Authentication-Results: note SPF, DKIM and DMARC, and WHICH domain each one checked.
3. Compare From, Reply-To, Return-Path and the real link target (href), not the link text.
4. Scope: how many mailboxes got it (gateway log, by Message-ID)?
5. Impact: who clicked (GET) and who typed a password (POST) to the phishing site (proxy log)?
6. Respond: protect the accounts that submitted, purge the message, block the indicators.
`

export const DEF_PHISHING_TRIAGE: Project = {
  id: 'def-phishing-triage',
  field: 'cyber',
  category: 'defence',
  reportName: 'Incident report',
  date: 'Tue Dec  8 11:05:33 IST 2026',
  where: {
    who: 'SOC L1/L2 analysts and email security analysts in an organisation\'s IT security team or at an MSSP. Colleges and hospitals often have a small security cell that does this alongside IT support.',
    when: 'When users press "Report phishing" or call the helpdesk, or when the mail gateway or a SIEM rule flags a message. Usually minutes after a campaign lands, while people are still clicking.',
    why: [
      'Phishing is one of the most common ways attackers get in: one stolen staff password can open email, the ERP and payroll data.',
      'The first hour decides the damage. Purging the email and resetting the passwords that were typed stops the attacker before they log in.',
      'Getting SPF, DKIM and DMARC right (and moving DMARC beyond p=none) stops attackers from sending mail that claims to come from your own domain.',
      'Phishing and identity theft are on CERT-In\'s list of incidents to report within 6 hours (directions of 28 April 2022), and stolen accounts can lead to personal data breaches under the DPDP Act 2023.',
    ],
  },
  role: 'SOC Analyst (Email Security)',
  title: 'The salary revision email',
  company: 'Nilgiri Institute of Technology',
  summary: 'Staff report a "salary revision" email. Read the raw headers, check SPF, DKIM and DMARC with dig, count who received it, find who typed their password, and choose the response.',
  minutes: 50,
  premium: true,
  host: 'secops-ws-01',
  user: 'analyst',
  brief: [
    'You are the security analyst in the IT Security Cell of Nilgiri Institute of Technology, an invented engineering college in Coimbatore with about 600 staff. At 10:05 the helpdesk started getting calls: staff received an email from "Accounts & Payroll" asking them to confirm their bank details to get salary arrears.',
    'Professor S. Ramesh forwarded the original as an attachment, so you have the full headers. You also have the mail gateway log and the web proxy log. Work the tickets in order.',
    'At the end you get an incident report built from your answers.',
  ],
  team: [
    { name: 'Dr. Lakshmi Narayanan', role: 'Head, IT Security Cell' },
    { name: 'Arun Prakash', role: 'Mail and identity administrator' },
  ],
  files: {
    '/home/analyst/README.txt': README,
    '/home/analyst/playbooks/phishing-triage.txt': PLAYBOOK,
    '/evidence/mail/reported.eml': EML,
    '/evidence/mail/gateway.log': gatewayLog(),
    '/evidence/proxy/access.log': proxyLog(),
  },
  lab: {
    dns: {
      [`${ORG} TXT`]: `"v=spf1 ip4:203.0.113.10 ip4:203.0.113.11 -all"\n"google-site-verification=EXAMPLEnotARealToken0123"`,
      [`_dmarc.${ORG} TXT`]: `"v=DMARC1; p=none; rua=mailto:dmarc-reports@${ORG}"`,
      [`${ORG} MX`]: `10 mx1.${ORG}.`,
      [`mx1.${ORG}`]: '203.0.113.10',
      [`erp.${ORG}`]: '203.0.113.12',
      [`mailer.${LOOK} TXT`]: `"v=spf1 ip4:${SENDER_IP} -all"`,
      [`mailer.${LOOK}`]: SENDER_IP,
      [`portal.${LOOK}`]: '203.0.113.59',
      [`${LOOK}`]: '203.0.113.59',
      [`${LOOK} TXT`]: '"v=spf1 -all"',
    },
  },
  tickets: [
    {
      id: 'PH-301', level: 'Easy', from: 'Dr. Lakshmi (Head, Security Cell)', title: 'Where does the link really go?',
      body: ['The email says it is from payroll@nilgiritech.example, our real payroll address, and the link text shows our ERP. Do not trust either.', 'Open /evidence/mail/reported.eml. Which registered domain does the link actually point to (the href), which is also the Reply-To domain?'],
      answer: { kind: 'text', placeholder: 'domain', accept: [LOOK, `portal.${LOOK}`],
        near: [{ answer: ORG, says: 'That is our real domain: it is what the From line and the link TEXT show. Look at the href="..." and the Reply-To.' }, { answer: `erp.${ORG}`, says: 'That is only the visible text of the link. The browser goes to the href.' }] },
      hints: ['In HTML, a link is <a href="REAL TARGET">visible text</a>. The visible text can say anything.',
        'grep -iE "href|reply-to" /evidence/mail/reported.eml'],
      solve: 'grep -iE "href|reply-to" /evidence/mail/reported.eml',
      review: `Right: ${LOOK} is a lookalike: our name plus "-hr", which most people read as "our HR". The Reply-To also points there, so anyone who replies with questions talks to the attacker. Comparing From, Reply-To, Return-Path and the real link target is the first thing to do with any reported email.`,
      report: 'The email impersonated Accounts & Payroll; its link and Reply-To pointed to the lookalike domain {answer}.',
    },
    {
      id: 'PH-302', level: 'Easy', from: 'Dr. Lakshmi (Head, Security Cell)', title: 'Did authentication catch it?',
      body: ['Our gateway checks SPF, DKIM and DMARC and writes the results into an Authentication-Results header.', 'What was the DMARC result for this message? (one word)'],
      answer: { kind: 'text', placeholder: 'pass / fail / none ...', accept: ['fail', 'dmarc=fail'],
        near: [{ answer: 'pass', says: 'SPF and DKIM passed, but look at the dmarc= result. Notice which domain SPF and DKIM checked.' }, { answer: 'none', says: 'p=none is the POLICY our domain publishes. What was the RESULT (dmarc=...)?' }] },
      hints: ['grep -A 3 "Authentication-Results" /evidence/mail/reported.eml', 'Or only the results: grep -oE "(spf|dkim|dmarc)=[a-z]+" /evidence/mail/reported.eml'],
      solve: 'grep -oE "(spf|dkim|dmarc)=[a-z]+" /evidence/mail/reported.eml',
      review: `This is the most useful header lesson there is. SPF passed for mailer.${LOOK} (the envelope sender) and DKIM passed for ${LOOK}: the attacker's own domain, set up properly. DMARC is the only check that looks at the From domain people actually see (${ORG}) and asks whether a passing SPF or DKIM domain is aligned with it. Neither was, so DMARC failed. "SPF pass" alone never proves an email is genuine.`,
      report: `Authentication: SPF pass and DKIM pass for the attacker's domain, but DMARC {answer} for the visible From domain ${ORG} (no aligned identifier).`,
    },
    {
      id: 'PH-303', level: 'Medium', from: 'Arun (mail administrator)', title: 'Who really sent it?',
      body: ['The headers mention several IP addresses, and the attacker can write any Received line they like before the mail reaches us.', 'Which IP address actually connected to our gateway mx1 and handed over this email? I want to block it.'],
      answer: { kind: 'text', placeholder: 'IP address', accept: [SENDER_IP],
        near: [{ answer: FAKE_ORIGIN, says: 'That appears in X-Originating-IP and the lowest Received line, both written by the sender. Find the Received line that OUR server mx1 added.' },
          { answer: '10.30.0.20', says: 'That claims the mail came through our own relay, but the line was written by the attacker\'s server, not ours. Look for the line "by mx1".' },
          { answer: '10.30.0.25', says: 'That is mx1 itself passing the mail on to the mailbox server. Which address connected TO mx1?' }] },
      hints: ['Each server adds its Received line on TOP. Only lines written by our own servers can be trusted: start at the top and go down until you reach the hand-over from outside.',
        'Find the line where our gateway received it: grep -A 1 "^Received: from" /evidence/mail/reported.eml',
        'The line that is followed by "by mx1.nilgiritech.example" shows the connecting server and its IP in [brackets].'],
      solve: `grep -B 1 "by mx1.${ORG}" /evidence/mail/reported.eml`,
      review: `Correct. Reading Received headers is about trust: our mbx2 says it got it from our mx1, and mx1 says it got it from mailer.${LOOK} [${SENDER_IP}]. Everything below that line was written by the attacker's server, including the fake hop through our own relay and the ${FAKE_ORIGIN} "origin". Block ${SENDER_IP} and the domain at the gateway, but expect the next campaign to use new infrastructure.`,
      report: `The message was handed to our gateway mx1 by mailer.${LOOK} at {answer}; earlier Received lines and X-Originating-IP were forged by the sender.`,
    },
    {
      id: 'PH-304', level: 'Medium', from: 'Dr. Lakshmi (Head, Security Cell)', title: 'Why was it delivered?',
      body: ['DMARC failed, yet the gateway still delivered it to inboxes. The receiving gateway follows the policy the domain owner publishes in DNS.', `What policy (the p= value) does ${ORG} publish in its DMARC record? Use dig.`],
      answer: { kind: 'text', placeholder: 'p= value', accept: ['none', 'p=none'],
        near: [{ answer: 'reject', says: 'If it were reject, this email would have been refused. Look it up: dig +short _dmarc.nilgiritech.example TXT' }, { answer: 'quarantine', says: 'If it were quarantine, this would be in spam folders. Look up the real record.' }, { answer: '-all', says: 'That is from our SPF record. DMARC lives at _dmarc.<domain>.' }] },
      hints: ['DMARC policies are TXT records at the name _dmarc.<domain>.', `dig +short _dmarc.${ORG} TXT`],
      solve: `dig +short _dmarc.${ORG} TXT`,
      review: 'p=none is monitoring mode: the domain owner asks receivers only to send reports, not to quarantine or reject failing mail. It is the right first step when you start with DMARC, but staying there forever means anyone can send mail "from" your domain. The fix is to read the rua reports, make sure every real sender (ERP, payroll vendor, LMS) passes and is aligned, then move to p=quarantine and p=reject.',
      report: `Our domain publishes DMARC p={answer} (monitoring only), so the gateway delivered the failing message. Action: move to quarantine, then reject, after checking legitimate senders in the aggregate reports.`,
    },
    {
      id: 'PH-305', level: 'Medium', from: 'Arun (mail administrator)', title: 'How many mailboxes?',
      body: ['I need to purge it everywhere. Use /evidence/mail/gateway.log and the Message-ID from the email.', 'How many mailboxes was it actually DELIVERED to?'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(DELIVERED)],
        near: [{ answer: String(DELIVERED + BOUNCED), says: `Close. ${BOUNCED} of those lines were rejected (unknown user). Count only action=delivered.` }] },
      hints: ['grep "Message-ID" /evidence/mail/reported.eml gives you a unique string to search the gateway log for.',
        `Filter by Message-ID, then count delivered lines: grep "7Q2K9F@mailer" /evidence/mail/gateway.log | grep -c "action=delivered"`],
      solve: `grep "7Q2K9F@mailer" /evidence/mail/gateway.log | grep -c "action=delivered"`,
      review: `${DELIVERED} mailboxes. Searching by Message-ID is more reliable than by subject, which attackers vary. The mail team can now run a purge (search-and-destroy) on that Message-ID across all mailboxes, so nobody else clicks it after lunch.`,
      report: `The message (Message-ID ${MSGID}) was delivered to {answer} staff mailboxes; ${BOUNCED} more were rejected as unknown users.`,
    },
    {
      id: 'PH-306', level: 'Hard', from: 'Dr. Lakshmi (Head, Security Cell)', title: 'Who gave away their password?',
      body: ['Clicking is bad; typing a password is worse. In /evidence/proxy/access.log, a GET to the phishing site means someone opened the page; a POST to its login page means they submitted the form.', 'How many DIFFERENT staff accounts submitted credentials to the phishing login page?'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(SUBMITTERS.length), 'three'],
        near: [{ answer: String(SUBMITTERS.length + 1), says: 'One person submitted the login form twice. Count different users, not lines.' }, { answer: String(CLICKERS.length), says: 'That is everyone who opened the page (GET). Who POSTed to the login page?' }] },
      hints: ['The method is field 6, the URL field 7 and the user field 8.',
        `grep "POST https://portal.${LOOK}/salary/login" /evidence/proxy/access.log`,
        `Print only the user and keep unique names: ... | awk '{print $8}' | sort -u   (add | wc -l to count)`],
      solve: `grep "POST https://portal.${LOOK}/salary/login" /evidence/proxy/access.log | awk '{print $8}' | sort -u | wc -l`,
      review: `Three accounts: ${SUBMITTERS.join(', ')}. All three also POSTed to /salary/bank-details, so the attacker may have bank account numbers too: tell Accounts to freeze any bank detail changes for them. ${CLICKERS.length - SUBMITTERS.length} others only opened the page; they need a friendly heads-up, not a reset. Check sign-in logs for the three accounts for logins from new places since 09:44.`,
      report: `{answer} accounts (${SUBMITTERS.join(', ')}) submitted credentials and bank details to the phishing site; ${CLICKERS.length} people in total opened it.`,
    },
    {
      id: 'PH-307', level: 'Hard', from: 'Dr. Lakshmi (Head, Security Cell)', title: 'What do we do now?',
      body: ['It is 11:10. Three accounts typed their password into the fake portal, and the email is still sitting in 137 inboxes. What is the right response?'],
      answer: { kind: 'choice', options: [
        { text: 'Send an all-staff email asking everyone to ignore the salary revision message.', why: 'A warning helps, but on its own it leaves three stolen passwords working and the email still in every inbox for the next person to click.' },
        { text: 'For the three accounts: reset passwords, revoke all sessions and tokens, and check MFA registrations and recent sign-ins. Purge the message from all mailboxes by Message-ID, block the lookalike domain and sending IP at the mail gateway and proxy, and warn staff. Then plan the move from DMARC p=none to enforcement.', right: true, why: 'This stops the attacker using the stolen passwords (a reset alone does not always end sessions and tokens that are already issued, so revoke them explicitly), removes the email before anyone else clicks, and blocks the infrastructure. DMARC enforcement prevents the next spoof of our domain.' },
        { text: `Block the sender payroll@${ORG} at the gateway.`, why: 'That is our REAL payroll address, which the attacker only wrote into the From line. Blocking it breaks genuine salary mail and does nothing about the stolen passwords.' },
        { text: 'Reset the three users\' passwords and close the ticket.', why: 'Better than nothing, but sessions and tokens already issued may stay valid unless revoked, the email is still in 137 inboxes, and the domain is not blocked, so more people can fall for it today.' },
      ] },
      hints: ['Two problems: accounts already stolen, and an email still waiting in inboxes. The right option deals with both.', 'Does a password reset always log out a session the attacker may already have opened?'],
      review: 'Contain the identities, contain the message, block the indicators, then fix the root cause. Also file the incident with legal: phishing is on CERT-In\'s reportable list (within 6 hours of noticing), and if the attacker used the accounts to reach student or staff records, DPDP Act duties may apply. Afterwards, run a short awareness session using this exact email as the example.',
      report: 'Response: reset passwords and revoke sessions for the three accounts, review MFA and sign-ins, purge the message from all mailboxes by Message-ID, block the lookalike domain and sending IP, warn staff, and move DMARC towards p=reject.',
    },
  ],
  skills: [
    { label: 'Glossary: phishing', href: '#term-phishing' },
    { label: 'Glossary: multi-factor authentication', href: '#term-mfa' },
    { label: 'Glossary: DNS', href: '#term-dns' },
    { label: 'Spot tricky URLs (challenge)', href: '#c-cyber-url-parser-confusion' },
    { label: 'Glossary: incident response', href: '#term-incident-response' },
  ],
  debrief: [
    'Read headers with trust in mind: only Received lines added by your own servers are facts; everything below them was written by the sender and can be invented.',
    'SPF and DKIM can pass for the attacker\'s own domain. DMARC is the check that ties them to the From domain people actually see, and it only protects you when the policy is enforced (quarantine or reject).',
    'Scope with logs, not guesses: the gateway log tells you who received it, the proxy log who clicked (GET) and who typed a password (POST). Response follows from those numbers.',
  ],
  refs: [
    { label: 'RFC 7208: Sender Policy Framework (SPF)', url: 'https://www.rfc-editor.org/rfc/rfc7208' },
    { label: 'RFC 6376: DomainKeys Identified Mail (DKIM) Signatures', url: 'https://www.rfc-editor.org/rfc/rfc6376' },
    { label: 'RFC 9989: DMARC (2026, replaces RFC 7489)', url: 'https://www.rfc-editor.org/info/rfc9989' },
    { label: 'RFC 7489: DMARC (original 2015 specification, obsoleted by RFC 9989)', url: 'https://www.rfc-editor.org/rfc/rfc7489' },
    { label: 'RFC 8601: Message Header Field for Indicating Message Authentication Status', url: 'https://www.rfc-editor.org/rfc/rfc8601' },
    { label: 'MITRE ATT&CK T1566.002: Phishing: Spearphishing Link', url: 'https://attack.mitre.org/techniques/T1566/002/' },
  ],
}
