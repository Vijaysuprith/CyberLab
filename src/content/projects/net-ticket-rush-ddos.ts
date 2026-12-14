import type { Project } from './types'

// NOC shift at TicketTaal, an invented event-ticketing site, during a big concert sale. Fans and a botnet arrive
// at the same time. The evidence is generated the same way every time (seeded), so answers never change.
// scripts/check_projects.ts proves each ticket can be solved in the lab terminal with its `solve` command.

const EDGE = '203.0.113.10'
const HOSTEL_NAT = '198.51.100.21'
const SYN_PORT = 8443
const BOT_UA = 'Mozilla/5.0 (Windows NT 6.1; rv:52.0) Gecko/20100101 Firefox/52.0'
const EVENT = 'NMT-PUNE-1226'
const LIMIT = 30 // proposed rule: more than 30 requests from one address in the 5-minute window

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const r = rng(20261212)
const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const pad = (n: number) => String(n).padStart(2, '0')
// seconds since midnight -> HH:MM:SS
const hms = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
const at = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s
const START = at(19, 30), END = at(19, 35)

const FAN_UA = [
  'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 13; RMX3630) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 14; 23090RA98I) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 12; CPH2387) AppleWebKit/537.36 Chrome/129.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile Safari/604.1',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 Version/17.6 Mobile Safari/604.1',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 Version/18.1 Safari/605.1.15',
  'TicketTaalApp/7.3.1 (Android 14)',
  'TicketTaalApp/7.3.0 (iOS 18.1)',
]
const SITE = 'https://tickets.tickettaal.example'

// ---------------------------------------------------------------- traffic model (shared by several logs)
type Req = { t: number; ip: string; req: string; status: number; size: number; ref: string; ua: string }
const reqs: Req[] = []
// a fan's visit: event page, join the queue, poll the queue, look at the seat map, maybe check out
function fanVisit(ip: string, ua: string, t0: number, steps: number) {
  const flow = ['GET / HTTP/2.0', `GET /events/neon-monsoon-pune HTTP/2.0`, 'POST /queue/join HTTP/2.0']
  let t = t0
  for (let i = 0; i < steps; i++) {
    const req = i < flow.length ? flow[i]
      : r() < 0.55 ? `GET /queue/status?t=${int(100000, 999999)} HTTP/2.0`
      : r() < 0.6 ? `GET /api/v2/seatmap?event=${EVENT} HTTP/2.0`
      : r() < 0.5 ? 'GET /static/js/app.9c41e2.js HTTP/2.0' : 'POST /checkout/hold HTTP/2.0'
    const slow = (req.includes('seatmap') && r() < 0.3) || (req.includes('/queue/status') && r() < 0.1)
    reqs.push({ t, ip, req, status: slow ? 504 : req.startsWith('POST /queue') ? 201 : 200, size: slow ? 167 : int(900, 24000), ref: i ? `${SITE}/events/neon-monsoon-pune` : '-', ua })
    t += int(3, 20)
    if (t >= END) break
  }
}
// ordinary fans, one or two devices each
const fanIps: string[] = []
for (let i = 0; i < 34; i++) {
  let ip = ''
  do ip = r() < 0.5 ? `192.0.2.${int(2, 250)}` : `198.51.100.${int(30, 200)}`
  while (fanIps.includes(ip) || ip === HOSTEL_NAT)
  fanIps.push(ip)
  fanVisit(ip, pick(FAN_UA), START + int(0, 200), int(2, 5))
}
// a college hostel: many students, many phones, one public address (NAT)
{
  let n = 0
  while (n < 41) {
    const steps = Math.min(int(3, 6), 41 - n)
    const before = reqs.length
    fanVisit(HOSTEL_NAT, FAN_UA[n % FAN_UA.length], START + int(0, 240), steps)
    n += reqs.length - before
  }
}
// the botnet: three noisy nodes and many quiet ones, all hammering the uncached seat map with a cache buster
const botIps: string[] = []
while (botIps.length < 36) {
  const ip = r() < 0.7 ? `203.0.113.${int(20, 250)}` : `192.0.2.${int(2, 250)}`
  if (!botIps.includes(ip) && !fanIps.includes(ip)) botIps.push(ip)
}
const HEAVY = [33, 36, 39]
botIps.forEach((ip, i) => {
  const n = i < HEAVY.length ? HEAVY[i] : int(2, 5)
  for (let k = 0; k < n; k++) {
    const t = START + 20 + int(0, 275)
    const slow = r() < 0.35
    reqs.push({ t, ip, req: `GET /api/v2/seatmap?event=${EVENT}&_=${1765548000000 + int(0, 299999)} HTTP/1.1`, status: slow ? 504 : 200, size: slow ? 167 : 48211, ref: '-', ua: BOT_UA })
  }
})
reqs.sort((a, b) => a.t - b.t || a.ip.localeCompare(b.ip))

// ---------------------------------------------------------------- /evidence/edge-lb-01/nginx/access.log
const accessLog = reqs.map((q) => `${q.ip} - - [12/Dec/2026:${hms(q.t)} +0530] "${q.req}" ${q.status} ${q.size} "${q.ref}" "${q.ua}"`).join('\n') + '\n'

// ---------------------------------------------------------------- /evidence/edge-lb-01/nginx/error.log
function errorLog(): string {
  let cid = 884100
  const app = ['10.30.1.11', '10.30.1.12', '10.30.1.13', '10.30.1.14']
  return reqs.filter((q) => q.status === 504).filter(() => r() < 0.3).map((q) => {
    const path = q.req.split(' ')[1]
    return `2026/12/12 ${hms(q.t)} [error] 2211#2211: *${cid += int(3, 40)} upstream timed out (110: Connection timed out) while reading response header from upstream, client: ${q.ip}, server: tickets.tickettaal.example, request: "${q.req}", upstream: "http://${pick(app)}:8080${path}", host: "tickets.tickettaal.example"`
  }).concat([
    `2026/12/12 19:30:02 [notice] 2211#2211: signal process started`,
    `2026/12/12 19:33:19 [warn] 2214#2214: 4096 worker_connections are not enough, reusing connections`,
    `2026/12/12 19:34:02 [warn] 2212#2212: 4096 worker_connections are not enough, reusing connections`,
  ]).sort().join('\n') + '\n'
}

// ---------------------------------------------------------------- /evidence/cdn/ratelimit-events.log
// The proposed rule ran in simulate mode: every request after the 30th from one address in the window is a "would_block".
const perIp = new Map<string, Req[]>()
for (const q of reqs) perIp.set(q.ip, [...(perIp.get(q.ip) ?? []), q])
const wouldBlock = [...perIp.values()].flatMap((xs) => xs.slice(LIMIT))
const FAN_BLOCKS = wouldBlock.filter((q) => q.ip === HOSTEL_NAT).length
const ALL_BLOCKS = wouldBlock.length
function cdnLog(): string {
  const pops = ['BOM1', 'BOM2', 'MAA1', 'DEL1']
  const ev: [number, string][] = wouldBlock.map((q) => [q.t, `2026-12-12T${hms(q.t)}+05:30 pop=${pick(pops)} rule=rl-ip-30-5m mode=simulate action=would_block client=${q.ip} path=${q.req.split(' ')[1].split('?')[0]} origin_status=${q.status}`])
  // the existing managed rules log too: noise to filter
  for (let i = 0; i < 26; i++) {
    const q = pick(reqs)
    ev.push([q.t, `2026-12-12T${hms(q.t)}+05:30 pop=${pick(pops)} rule=${pick(['mgd-bad-asn-watch', 'mgd-hdr-anomaly', 'mgd-hdr-anomaly'])} mode=log action=log client=${q.ip} path=${q.req.split(' ')[1].split('?')[0]} origin_status=${q.status}`])
  }
  return ev.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('\n') + '\n'
}

// ---------------------------------------------------------------- /evidence/edge-lb-01/netstat-ant.txt
function netstat(): string {
  const out = ['Active Internet connections (servers and established)', 'Proto Recv-Q Send-Q Local Address           Foreign Address         State']
  const row = (local: string, foreign: string, state: string) => out.push(`tcp        0      0 ${local.padEnd(23)} ${foreign.padEnd(23)} ${state}`)
  out.push(`tcp6       0      0 ${':::443'.padEnd(23)} ${':::*'.padEnd(23)} LISTEN`, `tcp6       0      0 ${(':::' + SYN_PORT).padEnd(23)} ${':::*'.padEnd(23)} LISTEN`)
  row('10.30.0.5:22', '10.30.0.5:*', 'LISTEN')
  const ips = () => `${pick(['192.0.2', '198.51.100', '203.0.113'])}.${int(1, 254)}`
  const rows: [string, string, string][] = []
  for (let i = 0; i < 72; i++) rows.push([`${EDGE}:${SYN_PORT}`, `${ips()}:${int(1024, 65535)}`, 'SYN_RECV'])
  for (let i = 0; i < 5; i++) rows.push([`${EDGE}:443`, `${pick(fanIps)}:${int(32768, 60999)}`, 'SYN_RECV'])
  for (let i = 0; i < 24; i++) rows.push([`${EDGE}:443`, `${pick([...fanIps, HOSTEL_NAT, ...botIps])}:${int(32768, 60999)}`, 'ESTABLISHED'])
  for (let i = 0; i < 12; i++) rows.push([`${EDGE}:443`, `${pick(fanIps)}:${int(32768, 60999)}`, 'TIME_WAIT'])
  for (let i = 0; i < 6; i++) rows.push([`10.30.0.5:${int(40000, 60000)}`, `10.30.1.1${int(1, 4)}:8080`, 'ESTABLISHED'])
  rows.push(['10.30.0.5:22', '10.30.9.14:51022', 'ESTABLISHED'])
  for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]] }
  for (const x of rows) row(...x)
  return out.join('\n') + '\n'
}

const NSTAT = `# nstat -a, sampled once a minute on edge-lb-01 (counters since boot)
19:30:00  TcpExtListenOverflows 0       TcpExtListenDrops 12      TcpExtTCPReqQFullDrop 0      TcpExtSyncookiesSent 0
19:31:00  TcpExtListenOverflows 0       TcpExtListenDrops 12      TcpExtTCPReqQFullDrop 0      TcpExtSyncookiesSent 41022
19:32:00  TcpExtListenOverflows 214     TcpExtListenDrops 2380    TcpExtTCPReqQFullDrop 0      TcpExtSyncookiesSent 188460
19:33:00  TcpExtListenOverflows 902     TcpExtListenDrops 9911    TcpExtTCPReqQFullDrop 0      TcpExtSyncookiesSent 402117
19:34:00  TcpExtListenOverflows 1840    TcpExtListenDrops 20475   TcpExtTCPReqQFullDrop 0      TcpExtSyncookiesSent 655093
19:35:00  TcpExtListenOverflows 2611    TcpExtListenDrops 31902   TcpExtTCPReqQFullDrop 0      TcpExtSyncookiesSent 911840

# uplink from the data centre (ISP port), 1-minute averages
time      in_Mbps   capacity_Mbps   in_pps
19:29:00     1180        10000        210400
19:31:00     4630        10000       1904200
19:33:00     9410        10000       6118300
19:35:00     9870        10000       7402900
`

const README = `TICKETTAAL NETWORK OPERATIONS - NOC workstation (read-only lab)

Shift: Saturday 12 December 2026. The Neon Monsoon Tour (Pune) sale opened at 19:30 IST.
Evidence collected for you (19:30:00 - 19:35:00) is under /evidence:

  /evidence/edge-lb-01/nginx/access.log     every request the edge load balancer received (nginx combined format)
  /evidence/edge-lb-01/nginx/error.log      upstream errors from the same nginx
  /evidence/edge-lb-01/netstat-ant.txt      TCP socket snapshot taken at 19:34:50 (netstat -ant)
  /evidence/edge-lb-01/nstat.txt            kernel SYN counters and uplink load, once a minute
  /evidence/cdn/ratelimit-events.log        CDN/WAF events; the proposed rate-limit rule is running in simulate mode

Hosts:  edge-lb-01 = ${EDGE} (public, tickets.tickettaal.example) / 10.30.0.5 (inside)
        app-01..04 = 10.30.1.11 - 10.30.1.14 (ticket API, port 8080)
Ports:  443 = website and app    ${SYN_PORT} = partner API used by box-office kiosks

Proposed rule under review: rl-ip-30-5m = "block any source address that sends more than ${LIMIT} requests in 5 minutes".

Type help to see the commands. Tickets are in the panel on the left.
Everything here is a training lab: the company, people, addresses and domains are invented.
`

const RUNBOOK = `NOC RUNBOOK: TRAFFIC SPIKE DURING A SALE (short version)
1. Is it real demand or an attack? Compare sources, user agents, paths and referers with a normal sale.
2. Layer 7 (HTTP) floods: find the common fingerprint (path, query pattern, user agent, missing headers).
   Mitigate at the CDN/WAF with a rule that matches the fingerprint, or a challenge, not a blunt IP ban.
3. Layer 3/4 floods (SYN, UDP): check socket states and kernel counters. If the uplink itself is full,
   nothing on our servers can help: call the ISP / scrubbing provider and move traffic through them.
4. Never block whole mobile carrier or campus ranges during a sale: thousands of fans share those addresses (CGNAT).
5. Log every change with time and reason. DDoS is reportable to CERT-In within 6 hours.
`

export const NET_TICKET_RUSH_DDOS: Project = {
  id: 'net-ticket-rush-ddos',
  field: 'cyber',
  category: 'network',
  reportName: 'Network incident report',
  date: 'Sat Dec 12 19:36:10 IST 2026',
  where: {
    who: 'NOC engineers and network security engineers at any busy online business (ticketing, e-commerce, banking, gaming), working with the company\'s CDN/WAF provider and its ISP. Large companies have a dedicated DDoS response runbook; smaller ones lean on their CDN\'s support team.',
    when: 'Whenever traffic suddenly spikes: a sale opens, a match starts, a result is announced. The first question is always "fans or attack?", and it must be answered in minutes while the site is slowing down.',
    why: [
      'Attackers and ticket bots deliberately strike when real demand is highest, so the attack hides inside a genuine flash crowd.',
      'A blunt fix (blocking the top addresses, or a whole mobile carrier) can lock out thousands of real customers behind shared NAT, which hurts as much as the attack itself.',
      'Volumetric floods that fill the internet uplink cannot be fixed on your own servers; knowing when to call the ISP or a scrubbing service saves hours.',
      'In India, DoS and DDoS attacks are on the list of incidents that must be reported to CERT-In within 6 hours (CERT-In directions of 28 April 2022), so the timeline and evidence you collect matter.',
    ],
  },
  role: 'NOC Engineer',
  title: 'Ticket rush: fans or a flood?',
  company: 'TicketTaal',
  summary: 'A concert sale opens and traffic explodes. Separate the real fans from a botnet and a SYN flood, test a proposed rate limit before it locks out a college hostel, and choose the right escalation.',
  minutes: 60,
  premium: true,
  host: 'noc-ws-02',
  user: 'noc',
  brief: [
    'You are on the NOC shift at TicketTaal, an online ticketing site based in Mumbai. At 19:30 the sale for the Neon Monsoon Tour (Pune) opened. Within three minutes the seat map started timing out and the partner kiosks lost their connection.',
    'Big sales always bring a flash crowd of real fans. Tonight something else is mixed in. Your job is to tell the two apart using the load balancer logs, the socket snapshot and the CDN events, and to check a proposed rate-limit rule before anyone switches it on.',
    'Each answer unlocks the next ticket. At the end you get a network incident report built from your own findings.',
  ],
  team: [
    { name: 'Farah Siddiqui', role: 'NOC lead' },
    { name: 'Karthik Menon', role: 'Network security engineer' },
    { name: 'Anjali Deshpande', role: 'Product manager, ticketing' },
  ],
  files: {
    '/home/noc/README.txt': README,
    '/home/noc/runbooks/traffic-spike.txt': RUNBOOK,
    '/evidence/edge-lb-01/nginx/access.log': accessLog,
    '/evidence/edge-lb-01/nginx/error.log': errorLog(),
    '/evidence/edge-lb-01/netstat-ant.txt': netstat(),
    '/evidence/edge-lb-01/nstat.txt': NSTAT,
    '/evidence/cdn/ratelimit-events.log': cdnLog(),
  },
  tickets: [
    {
      id: 'NOC-201', level: 'Easy', from: 'Farah Siddiqui (NOC lead)', title: 'Who is sending the most?',
      body: ['Anjali from product says "just block whoever is sending the most". Before we argue, give me the facts: which source address sent the most requests to the load balancer in this window?', 'Evidence: /evidence/edge-lb-01/nginx/access.log'],
      answer: { kind: 'text', placeholder: 'IP address', accept: [HOSTEL_NAT],
        near: [{ answer: EDGE, says: 'That is our own load balancer\'s public address. Look at the first field of each log line: the client.' }] },
      hints: ['In nginx combined format the client address is the first field on each line.', 'Pull out the first field and count: awk \'{print $1}\' access.log | sort | uniq -c | sort -nr | head',
        'awk \'{print $1}\' /evidence/edge-lb-01/nginx/access.log | sort | uniq -c | sort -nr | head -3'],
      solve: "awk '{print $1}' /evidence/edge-lb-01/nginx/access.log | sort | uniq -c | sort -nr | head -3",
      review: 'Good, that is the fact. But "most requests" does not mean "attacker". Look at the next two lines of your output too: the top few are close together. Before anyone blocks the top address we need to know who is behind it. Keep it in mind; we will come back to it.',
      report: 'Top source by request count was {answer}; the top few sources were close together, so volume alone did not identify the attacker.',
    },
    {
      id: 'NOC-202', level: 'Easy', from: 'Karthik Menon (network security)', title: 'The kiosks went dark',
      body: ['The box-office kiosks lost their connection at about 19:32. I took a socket snapshot on edge-lb-01 at 19:34:50.', 'Lots of half-open connections usually mean a SYN flood. Which local port are they aimed at?', 'Evidence: /evidence/edge-lb-01/netstat-ant.txt'],
      answer: { kind: 'text', placeholder: 'port number', accept: [String(SYN_PORT)],
        near: [{ answer: '443', says: 'Port 443 has mostly ESTABLISHED connections from real users and a handful of normal half-open ones. Count SYN_RECV by local port.' }, { answer: '22', says: 'Port 22 is our admin SSH, listening on the inside address only.' }] },
      hints: ['A half-open connection (we sent SYN-ACK and are waiting for the final ACK) shows as SYN_RECV.', 'Column 4 is the local address:port. grep SYN_RECV the file, then print column 4.',
        'grep SYN_RECV /evidence/edge-lb-01/netstat-ant.txt | awk \'{print $4}\' | sort | uniq -c | sort -nr'],
      solve: "grep SYN_RECV /evidence/edge-lb-01/netstat-ant.txt | awk '{print $4}' | sort | uniq -c | sort -nr | head -1",
      review: `Right: over a hundred half-open connections on ${SYN_PORT}, from addresses that never complete the handshake. In a real SYN flood the sources are usually spoofed, so blocking them one by one is pointless. nstat.txt shows the kernel sending SYN cookies (TcpExtSyncookiesSent) and still dropping on the listen queue (ListenDrops climbing). SYN cookies keep the server alive, but they cannot help if the link itself is full: keep an eye on the uplink numbers in the same file.`,
      report: 'A SYN flood targeted TCP port {answer} (partner kiosk API) on edge-lb-01; SYN cookies were active and listen-queue drops rose from 19:32.',
    },
    {
      id: 'NOC-203', level: 'Medium', from: 'Farah Siddiqui (NOC lead)', title: 'What is timing out?',
      body: ['The app servers are timing out. nginx logs every upstream timeout with the request that caused it.', 'Which endpoint (the path, without the ?query part) causes most of the upstream timeouts?', 'Evidence: /evidence/edge-lb-01/nginx/error.log'],
      answer: { kind: 'text', placeholder: '/path', accept: ['/api/v2/seatmap', 'api/v2/seatmap'],
        near: [{ answer: '/queue/status', says: 'A few queue polls time out too, but count them: another path dominates.' }, { answer: '/api/v2/seatmap?event=nmt-pune-1226', says: 'Nearly: give the path only, without the ?query part.' }] },
      hints: ['grep "upstream timed out" shows the timeout lines. Each one has request: "METHOD /path?query HTTP/x".',
        'grep -oE can cut out just the method and path: the pattern request: "[A-Z]+ [^? ]+ stops at the ? or a space.',
        'grep "upstream timed out" /evidence/edge-lb-01/nginx/error.log | grep -oE "request: \\"[A-Z]+ [^? ]+" | sort | uniq -c | sort -nr'],
      solve: 'grep "upstream timed out" /evidence/edge-lb-01/nginx/error.log | grep -oE "request: \\"[A-Z]+ [^? ]+" | sort | uniq -c | sort -nr | head -1',
      review: 'Yes. The seat map is the most expensive call we have: it reads live seat availability from the database and is never cached, because seats change every second. That is exactly why an attacker would pick it. Look at the access log for that path: many requests carry an extra &_=<number> parameter, a cache buster that makes every request unique so no cache can absorb it.',
      report: 'Most upstream timeouts were on {answer}, the uncached seat-map API; many requests carried a random "_=" cache-buster parameter.',
    },
    {
      id: 'NOC-204', level: 'Medium', from: 'Karthik Menon (network security)', title: 'Find the bot fingerprint',
      body: ['Real fans arrive on many phones and browsers. A botnet usually runs the same script everywhere, so it shares a fingerprint.', 'Which User-Agent string do most of the seat-map requests share?', 'Evidence: /evidence/edge-lb-01/nginx/access.log'],
      answer: { kind: 'text', placeholder: 'User-Agent (or its browser/version)', accept: [BOT_UA, 'Firefox/52.0', 'firefox 52', 'firefox 52.0', 'firefox/52'],
        near: [{ answer: 'TicketTaalApp/7.3.1 (Android 14)', says: 'That is our own Android app, used by real fans. Count user agents on the seat-map requests only.' }, { answer: 'Firefox', says: 'Be more specific: which version, on which Windows? That detail is the fingerprint.' }] },
      hints: ['In combined format the User-Agent is the last quoted field. Split the line on the double-quote character: it is field 6.',
        'cut -d \'"\' -f 6 prints the User-Agent. Filter to the seat map first with grep.',
        'grep "/api/v2/seatmap" /evidence/edge-lb-01/nginx/access.log | cut -d \'"\' -f 6 | sort | uniq -c | sort -nr | head -3'],
      solve: 'grep "/api/v2/seatmap" /evidence/edge-lb-01/nginx/access.log | cut -d \'"\' -f 6 | sort | uniq -c | sort -nr | head -1',
      review: 'That is the fingerprint: Firefox 52 on Windows 7, a browser from 2017 that almost no real fan uses, with no Referer, always the same path, always a cache buster. One clue alone can be faked or can be innocent; four together are a reliable signature. A User-Agent is trivial to change, so we will match on the combination (old UA + no referer + seat map + "_=" parameter) and watch for the bots switching.',
      report: 'Botnet fingerprint: User-Agent "{answer}", no Referer, only GET /api/v2/seatmap with a random "_=" cache buster.',
    },
    {
      id: 'NOC-205', level: 'Medium', from: 'Farah Siddiqui (NOC lead)', title: 'How big is the botnet?',
      body: ['How many different source addresses used that bot fingerprint in this window? This number goes to the CDN provider and into our CERT-In report.'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(botIps.length)],
        near: [{ answer: String(reqs.filter((q) => q.ua === BOT_UA).length), says: 'That is the number of requests. The question asks for different addresses: remove duplicates before counting.' }] },
      hints: ['Filter the access log to the bot User-Agent (a unique part like Firefox/52.0 is enough), print the first field, and count unique values.',
        'sort -u removes duplicates; wc -l counts lines.',
        'grep "Firefox/52.0" /evidence/edge-lb-01/nginx/access.log | awk \'{print $1}\' | sort -u | wc -l'],
      solve: "grep \"Firefox/52.0\" /evidence/edge-lb-01/nginx/access.log | awk '{print $1}' | sort -u | wc -l",
      review: `${botIps.length} addresses, but look at how the requests spread: three nodes send over thirty each, and the rest send only a handful each. This is a distributed, "low and slow per node" HTTP flood (MITRE ATT&CK T1499.002, Service Exhaustion Flood). Many bot addresses stay well under any sensible per-IP limit, which matters for the next ticket.`,
      report: 'The HTTP flood came from {answer} distinct source addresses sharing the bot fingerprint; most sent fewer than ten requests each.',
    },
    {
      id: 'NOC-206', level: 'Hard', from: 'Anjali Deshpande (product)', title: 'Test the proposed rate limit',
      body: [`Karthik put my rule in simulate mode on the CDN: rl-ip-30-5m, "block any address with more than ${LIMIT} requests in 5 minutes". It logs action=would_block instead of blocking.`, 'I need one number: how many of the requests it would have blocked came from REAL FANS rather than the botnet?', 'Evidence: /evidence/cdn/ratelimit-events.log and the access log'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(FAN_BLOCKS)],
        near: [{ answer: String(ALL_BLOCKS), says: 'That is every would_block event. Some came from bot addresses and some from a real crowd. Split them by client.' }, { answer: String(ALL_BLOCKS - FAN_BLOCKS), says: 'That is how many bot requests it would block. The question asks about real fans.' }] },
      hints: ['First list which clients the rule would block: grep would_block, then pull out client=... and count per client.',
        `For each of those addresses, check the access log: does it use the bot fingerprint, or many different phones and browsers? Try: grep ${HOSTEL_NAT} /evidence/edge-lb-01/nginx/access.log | cut -d '"' -f 6 | sort | uniq -c`,
        'grep would_block /evidence/cdn/ratelimit-events.log | grep -oE "client=[0-9.]+" | sort | uniq -c | sort -nr'],
      solve: 'grep would_block /evidence/cdn/ratelimit-events.log | grep -oE "client=[0-9.]+" | sort | uniq -c | sort -nr',
      review: `Exactly. ${HOSTEL_NAT} is a college hostel: dozens of students on different phones (Android, iPhone, our app) behind one public address (NAT), each following the normal flow: event page, join queue, poll the queue. The rule would block ${FAN_BLOCKS} of their requests while stopping only ${ALL_BLOCKS - FAN_BLOCKS} of the botnet's ${reqs.filter((q) => q.ua === BOT_UA).length}. Mobile carriers in India put huge numbers of users behind carrier-grade NAT, so per-IP limits hit real people first. Always run a new limit in simulate/log mode and read the results like this before enforcing it.`,
      report: `The proposed per-IP rule (rl-ip-30-5m), tested in simulate mode, would have blocked {answer} requests from real fans behind a college hostel NAT (${HOSTEL_NAT}) and only ${ALL_BLOCKS - FAN_BLOCKS} of ${reqs.filter((q) => q.ua === BOT_UA).length} bot requests.`,
    },
    {
      id: 'NOC-207', level: 'Hard', from: 'Farah Siddiqui (NOC lead)', title: 'What rule do we actually deploy?',
      body: ['The seat map is still slow. We need a rule at the CDN/WAF in the next ten minutes. Which one?'],
      answer: { kind: 'choice', options: [
        { text: `Enforce rl-ip-30-5m as proposed.`, why: 'Your simulation showed it blocks a hostel full of real fans while most bot addresses stay under the limit. It punishes customers and barely touches the attack.' },
        { text: 'A rule on the fingerprint: requests to /api/v2/seatmap with the Firefox/52 User-Agent, no Referer and a "_=" parameter get a challenge or block; keep a generous per-IP limit only as a backstop, and cache the seat map for 1-2 seconds at the CDN.', right: true, why: 'It targets what only the bots do, so fans behind NAT are untouched, and a tiny cache means even a changed fingerprint cannot reach the database on every request. Watch the logs afterwards in case the bots change their User-Agent.' },
        { text: 'Block 198.51.100.0/24 and 203.0.113.0/24 entirely at the CDN for the rest of the sale.', why: 'Whole ranges contain real fans (including the hostel), and the bots also come from other ranges. Range blocks during a sale cause angry customers and refund requests.' },
        { text: 'Turn off the seat map until the sale ends and let people buy "best available" only.', why: 'It stops the bots\' target, but it is a business decision that removes a core feature for every fan. Keep it as a last resort for product to decide, not the first move.' },
      ] },
      hints: ['Which option uses what you found in NOC-203 and NOC-204, and avoids what you found in NOC-206?', 'Good mitigations match the attacker\'s fingerprint, not the victim\'s address space.'],
      review: 'Good call. This is how CDN and WAF teams handle layer-7 floods: match the signature, challenge rather than hard-block where you can, and make the expensive endpoint cheaper (micro-caching). Keep the rule in the change log with the time and reason, and review it after the sale so it does not quietly block someone next month.',
      report: 'Mitigation: a CDN/WAF rule matching the bot fingerprint on /api/v2/seatmap (old Firefox User-Agent, no Referer, "_=" cache buster) with a challenge, a generous per-IP backstop, and 1-2 second micro-caching of the seat map. The per-IP rule was not enforced.',
    },
    {
      id: 'NOC-208', level: 'Hard', from: 'Karthik Menon (network security)', title: 'The pipe is full',
      body: ['Look at the uplink numbers in /evidence/edge-lb-01/nstat.txt: incoming traffic is close to the 10 Gbit/s capacity of our ISP port, mostly the SYN flood on the kiosk port. What do we do?'],
      answer: { kind: 'choice', options: [
        { text: 'Tune the Linux kernel on edge-lb-01 (bigger SYN backlog, shorter SYN-ACK retries) and add two more app servers.', why: 'Kernel tuning helps a server cope with half-open connections, but when the uplink itself is full, legitimate packets are dropped before they ever reach the server. More app servers do not widen the pipe.' },
        { text: 'Call the ISP and our DDoS scrubbing / CDN provider now: share the target IP, port and times, and route traffic through their scrubbing (or ask for upstream filtering of the kiosk port); then notify CERT-In within 6 hours.', right: true, why: 'Only someone upstream of the full link can drop the flood before it reaches us. Joint CISA/FBI/MS-ISAC guidance says to contact your ISP or mitigation provider during an attack, and DDoS is a reportable incident type in CERT-In\'s directions.' },
        { text: 'Block the mobile carrier ranges where most traffic comes from, since that is where the spike is.', why: 'The SYN flood sources are spoofed, so the ranges mean nothing, and blocking carrier ranges would cut off a huge share of real fans in the middle of the sale.' },
        { text: 'Reboot edge-lb-01 to clear the half-open connections.', why: 'The queue fills again within seconds of coming back, the site is fully down during the reboot, and you lose the socket evidence.' },
      ] },
      hints: ['Where is the bottleneck: inside our server, or on the link before it?', 'If 9.8 of 10 Gbit/s is attack traffic, who is able to throw it away before it reaches us?'],
      review: 'Right. Volumetric attacks (MITRE ATT&CK T1498, Network Denial of Service) are won upstream: by the ISP, a scrubbing centre, or an always-on CDN. The best time to arrange that is before the sale, with a tested runbook and contacts. Afterwards: move the kiosk API behind the CDN too (it was the one service exposed directly on the origin), and write up the timeline for CERT-In and for the post-incident review.',
      report: 'Escalation: the ISP and DDoS scrubbing provider were engaged to filter the SYN flood upstream (uplink at ~98% of 10 Gbit/s). Follow-up: put the kiosk API behind the CDN, pre-arrange scrubbing for future sales, and report to CERT-In within 6 hours.',
    },
  ],
  skills: [
    { label: 'Detect a SYN flood (challenge)', href: '#c-cyber-syn-flood-detect' },
    { label: 'Build a login rate limiter (challenge)', href: '#c-cyber-login-rate-limit' },
    { label: 'Glossary: TCP three-way handshake', href: '#term-tcp-handshake' },
    { label: 'Glossary: firewall', href: '#term-firewall' },
    { label: 'Glossary: log', href: '#term-log' },
  ],
  debrief: [
    'Volume alone does not identify an attacker. The busiest address was a hostel full of real fans; the botnet hid by spreading its requests thin across many addresses.',
    'A good mitigation matches what only the attacker does (a fingerprint of path, User-Agent, headers and query pattern) and is tested in simulate mode before it is enforced.',
    'Know which layer you are fighting at. Application floods can be filtered at the CDN/WAF; a flood that fills the uplink can only be stopped upstream, so the ISP and scrubbing contacts must be ready before the sale.',
  ],
  refs: [
    { label: 'CISA, FBI, MS-ISAC: Understanding and Responding to DDoS Attacks', url: 'https://www.cisa.gov/resources-tools/resources/understanding-and-responding-distributed-denial-service-attacks' },
    { label: 'RFC 4987: TCP SYN Flooding Attacks and Common Mitigations', url: 'https://www.rfc-editor.org/rfc/rfc4987' },
    { label: 'MITRE ATT&CK T1498: Network Denial of Service', url: 'https://attack.mitre.org/techniques/T1498/' },
    { label: 'MITRE ATT&CK T1499.002: Service Exhaustion Flood', url: 'https://attack.mitre.org/techniques/T1499/002/' },
    { label: 'nginx: ngx_http_limit_req_module (rate limiting)', url: 'https://nginx.org/en/docs/http/ngx_http_limit_req_module.html' },
  ],
}
