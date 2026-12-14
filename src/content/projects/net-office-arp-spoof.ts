import type { Project } from './types'

// Network incident at Hive & Hammock, an invented co-working space in Pune: someone on the member LAN is
// ARP-spoofing the gateway. The evidence is generated the same way every time (seeded), so answers never change.
// scripts/check_projects.ts proves each ticket can be solved in the lab terminal with its `solve` command.

const GW = '10.40.1.1'
const GW_MAC = '00:1a:8c:44:10:01'
const ATT = '10.40.1.87'
const ATT_MAC = '3c:22:fb:91:0a:5e'
const ATT_CISCO = '3c22.fb91.0a5e'
const ATT_HOST = 'GAMINGRIG-K7'
const ATT_PORT = 'Gi1/0/17'
const PRINTER = '10.40.1.250'
const PRINTER_MAC = '00:80:77:5d:21:0c'
const BANK = 'netbanking.suryabank.example'
const USERNAME = 'accounts.blueorbit'

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const r = rng(20261210)
const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const pad = (n: number) => String(n).padStart(2, '0')
const hms = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
const at = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s
const hex2 = () => int(0, 255).toString(16).padStart(2, '0')
const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
const uid = () => 'C' + Array.from({ length: 17 }, () => pick([...ALNUM])).join('')
// Zeek writes Unix time; 10 Dec 2026 00:00 IST = 9 Dec 2026 18:30 UTC
const DAY0 = Date.UTC(2026, 11, 9, 18, 30) / 1000
const ts = (s: number) => `${DAY0 + s}.${String(int(0, 999999)).padStart(6, '0')}`

const SPOOF_START = at(13, 47, 22)
const ATT_JOIN = at(13, 41, 5)

// ---------------------------------------------------------------- members' devices
interface Client { ip: string; mac: string; host: string; port: string; arrive: number; victim: boolean }
const NAMES = ['LAPTOP-ANIKET', 'MacBook-Pro-Sneha', 'iPhone-Rohan', 'DESKTOP-QA19', 'Galaxy-S24-Tanvi', 'ThinkPad-Ishaan', 'MacBook-Air-Zoya', 'LAPTOP-HR2', 'Pixel-8-Omkar', 'DESKTOP-DEV07',
  'MacBook-Pro-Kabir', 'iPad-Reception', 'LAPTOP-FIN03', 'Redmi-Note-13', 'ThinkPad-Pooja', 'DESKTOP-ARCH2', 'MacBook-Air-Dev', 'LAPTOP-SALES1', 'iPhone-Aditi', 'OnePlus-12-Varun',
  'LAPTOP-UX4', 'MacBook-Pro-Nisha', 'DESKTOP-CAD3', 'Galaxy-Tab-Meet', 'ThinkPad-Rahul', 'LAPTOP-OPS2', 'MacBook-Air-Leena', 'iPhone-Siddharth', 'DESKTOP-DATA1', 'LAPTOP-INTERN5',
  'MacBook-Pro-Amit', 'Pixel-7-Kavya', 'LAPTOP-BLUEORBIT', 'DESKTOP-VID2', 'ThinkPad-Neha', 'LAPTOP-LEGAL1']
const used = new Set<number>([1, 87, 250])
const CLIENTS: Client[] = NAMES.map((host, i) => {
  let last = int(20, 160); while (used.has(last)) last = int(20, 160); used.add(last)
  const wired = /DESKTOP|LAPTOP/.test(host) && r() < 0.6
  const port = wired ? `Gi1/0/${pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24])}` : `Gi1/0/${pick([41, 42, 43, 44])}`
  return { ip: `10.40.1.${last}`, mac: [pick(['a4', 'f0', '8c', 'dc', '3c', '70', '48', 'b8']), hex2(), hex2(), hex2(), hex2(), hex2()].join(':'), host, port, arrive: at(9, int(0, 59), int(0, 59)) + int(0, 3) * 3600, victim: i % 3 !== 1 }
})
const BLUEORBIT = CLIENTS.find((x) => x.host === 'LAPTOP-BLUEORBIT')!
BLUEORBIT.victim = true; BLUEORBIT.arrive = at(10, 2, 41)
const PRINTER_ADMIN = CLIENTS.find((x) => x.host === 'iPad-Reception')!
PRINTER_ADMIN.arrive = at(9, 0, 12)

// ---------------------------------------------------------------- /evidence/mon-01/arpwatch.log
function arpwatch(): string {
  const ev: [number, string][] = []
  const log = (t: number, msg: string) => ev.push([t, `Dec 10 ${hms(t)} mon-01 arpwatch: ${msg} eth1`])
  log(at(8, 55, 3), `new station ${GW} ${GW_MAC}`)
  log(at(8, 55, 9), `new station ${PRINTER} ${PRINTER_MAC}`)
  for (const c of CLIENTS) log(c.arrive, `new station ${c.ip} ${c.mac}`)
  // a member moves from Wi-Fi to a USB-C dock: a harmless "changed ethernet address"
  const dock = CLIENTS.find((x) => x.host === 'ThinkPad-Pooja')!
  log(at(11, 18, 44), `changed ethernet address ${dock.ip} 00:e0:4c:68:12:aa (${dock.mac})`)
  log(ATT_JOIN, `new station ${ATT} ${ATT_MAC}`)
  log(SPOOF_START, `changed ethernet address ${GW} ${ATT_MAC} (${GW_MAC})`)
  let mine = false
  for (let t = SPOOF_START + int(20, 60); t < at(15, 9); t += int(25, 70)) {
    log(t, mine ? `flip flop ${GW} ${ATT_MAC} (${GW_MAC})` : `flip flop ${GW} ${GW_MAC} (${ATT_MAC})`)
    mine = !mine
  }
  return ev.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('\n') + '\n'
}

// ---------------------------------------------------------------- /evidence/dhcp/dhcpd.leases (ISC format)
function leases(): string {
  const out: string[] = ['# The format of this file is documented in the dhcpd.leases(5) manual page.', '# This lease file was written by isc-dhcp-4.4.3', '', 'authoring-byte-order little-endian;', '']
  const date = (s: number) => `4 2026/12/10 ${hms(((s - 19800) % 86400 + 86400) % 86400)}` // dhcpd writes UTC
  const lease = (ip: string, mac: string, host: string, start: number) => out.push(
    `lease ${ip} {`, `  starts ${date(start)};`, `  ends ${date(start + 43200)};`, `  cltt ${date(start)};`, '  binding state active;', '  next binding state free;', '  rewind binding state free;',
    `  hardware ethernet ${mac};`, `  uid "\\001${mac.split(':').map((x) => '\\' + parseInt(x, 16).toString(8).padStart(3, '0')).join('')}";`, `  client-hostname "${host}";`, '}')
  const all = [...CLIENTS.map((c) => [c.ip, c.mac, c.host, c.arrive] as const), [ATT, ATT_MAC, ATT_HOST, ATT_JOIN - 4] as const]
  all.sort((a, b) => a[3] - b[3])
  for (const [ip, mac, host, start] of all) {
    lease(ip, mac, host, start)
    if (r() < 0.4) lease(ip, mac, host, start + 21600) // renewal at half the lease time
  }
  return out.join('\n') + '\n'
}

// ---------------------------------------------------------------- /evidence/switch/sw-access-01_mac-table.txt
function macTable(): string {
  const cisco = (m: string) => { const h = m.replace(/:/g, ''); return `${h.slice(0, 4)}.${h.slice(4, 8)}.${h.slice(8)}` }
  const rows: [string, string][] = [[GW_MAC, 'Gi1/0/48'], [PRINTER_MAC, 'Gi1/0/36'], [ATT_MAC, ATT_PORT], ['00:3a:9d:10:00:41', 'Gi1/0/41'], ['00:3a:9d:10:00:42', 'Gi1/0/42'], ['00:3a:9d:10:00:43', 'Gi1/0/43'], ['00:3a:9d:10:00:44', 'Gi1/0/44'], ...CLIENTS.map((c) => [c.mac, c.port] as [string, string])]
  rows.sort((a, b) => (a[1] === b[1] ? a[0].localeCompare(b[0]) : Number(a[1].split('/')[2]) - Number(b[1].split('/')[2])))
  return ['sw-access-01#show mac address-table dynamic vlan 40', '          Mac Address Table', '-------------------------------------------', '',
    'Vlan    Mac Address       Type        Ports', '----    -----------       --------    -----',
    ...rows.map(([m, p]) => `  40    ${cisco(m)}    DYNAMIC     ${p}`), `Total Mac Addresses for this criterion: ${rows.length}`, 'sw-access-01#'].join('\n') + '\n'
}

// ---------------------------------------------------------------- Zeek logs
const zeekHead = (path: string, fields: string[], types: string[]) => ['#separator \\x09', '#set_separator\t,', '#empty_field\t(empty)', '#unset_field\t-', `#path\t${path}`, '#open\t2026-12-10-13-00-00', `#fields\t${fields.join('\t')}`, `#types\t${types.join('\t')}`]
const CONN_F = ['ts', 'uid', 'id.orig_h', 'id.orig_p', 'id.resp_h', 'id.resp_p', 'proto', 'service', 'duration', 'orig_bytes', 'resp_bytes', 'conn_state', 'local_orig', 'local_resp', 'missed_bytes', 'history', 'orig_pkts', 'orig_ip_bytes', 'resp_pkts', 'resp_ip_bytes', 'tunnel_parents', 'orig_l2_addr', 'resp_l2_addr']
const CONN_T = ['time', 'string', 'addr', 'port', 'addr', 'port', 'enum', 'string', 'interval', 'count', 'count', 'string', 'bool', 'bool', 'count', 'string', 'count', 'count', 'count', 'count', 'set[string]', 'string', 'string']
const HTTP_F = ['ts', 'uid', 'id.orig_h', 'id.orig_p', 'id.resp_h', 'id.resp_p', 'trans_depth', 'method', 'host', 'uri', 'referrer', 'version', 'user_agent', 'origin', 'request_body_len', 'response_body_len', 'status_code', 'status_msg', 'info_code', 'info_msg', 'tags', 'username', 'password', 'proxied', 'orig_fuids', 'orig_filenames', 'orig_mime_types', 'resp_fuids', 'resp_filenames', 'resp_mime_types']
const HTTP_T = ['time', 'string', 'addr', 'port', 'addr', 'port', 'count', 'string', 'string', 'string', 'string', 'string', 'string', 'string', 'count', 'count', 'count', 'string', 'count', 'string', 'set[enum]', 'string', 'string', 'set[string]', 'vector[string]', 'vector[string]', 'vector[string]', 'vector[string]', 'vector[string]', 'vector[string]']
const DNS_F = ['ts', 'uid', 'id.orig_h', 'id.orig_p', 'id.resp_h', 'id.resp_p', 'proto', 'trans_id', 'rtt', 'query', 'qclass', 'qclass_name', 'qtype', 'qtype_name', 'rcode', 'rcode_name', 'AA', 'TC', 'RD', 'RA', 'Z', 'answers', 'TTLs', 'rejected']
const DNS_T = ['time', 'string', 'addr', 'port', 'addr', 'port', 'enum', 'count', 'interval', 'string', 'count', 'string', 'count', 'string', 'count', 'string', 'bool', 'bool', 'bool', 'bool', 'count', 'vector[string]', 'vector[interval]', 'bool']

const UA = ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  'Microsoft-CryptoAPI/10.0', 'Debian APT-HTTP/1.3 (2.7.14)', 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36']
const SITES: [string, string, string][] = [['198.51.100.21', 'ocsp.trustca.example', '/MFEwTzBNMEswSTAJBgUrDgMCGgUA'], ['198.51.100.34', 'crl.trustca.example', '/r3.crl'], ['203.0.113.81', 'connectivity.osvendor.example', '/generate_204'],
  ['198.51.100.60', 'mirror.debian.example', '/debian/dists/bookworm/InRelease'], ['203.0.113.95', 'news.punetimes.example', '/'], ['192.0.2.45', 'update.officeapp.example', '/v2/check?ch=stable']]
const DOMAINS = ['mail.workspace.example', 'meet.workspace.example', 'api.github-like.example', 'cdn.videostream.example', 'slack-like.example', 'docs.workspace.example', 'upi.payments.example', 'maps.example', 'news.punetimes.example', 'login.cloudsso.example']

const conn: [number, string][] = []
const http: [number, string][] = []
const dns: [number, string][] = []
const AFFECTED = new Set<string>()

function addConn(t: number, c: { ip: string; mac: string }, dst: string, dport: number, proto: 'tcp' | 'udp', service: string, dstMac: string): string {
  const id = uid()
  const ob = proto === 'udp' ? int(30, 60) : int(300, 4000), rb = proto === 'udp' ? int(60, 300) : int(800, 90000)
  const op = int(3, 40), rp = int(3, 70)
  const local = dst.startsWith('10.')
  conn.push([t, [ts(t), id, c.ip, int(49152, 65535), dst, dport, proto, service, (r() * 30).toFixed(6), ob, rb, 'SF', 'T', local ? 'T' : 'F', 0, proto === 'udp' ? 'Dd' : 'ShADadFf', op, ob + op * 40, rp, rb + rp * 40, '-', c.mac, dstMac].join('\t')])
  if (dstMac === ATT_MAC && c.ip !== ATT) AFFECTED.add(c.ip)
  return id
}
function addHttp(t: number, id: string, c: { ip: string }, dst: string, host: string, uri: string, status: number, user = '-', method = 'GET') {
  http.push([t, [ts(t), id, c.ip, int(49152, 65535), dst, 80, 1, method, host, uri, '-', '1.1', pick(UA), '-', 0, int(0, 40000), status, status === 200 ? 'OK' : status === 401 ? 'Unauthorized' : 'Not Modified', '-', '-', '(empty)', user, '-', '-', '-', '-', '-', `F${uid().slice(1)}`, '-', 'text/html'].join('\t')])
}
function addDns(t: number, c: { ip: string }, q: string, answer: string) {
  dns.push([t, [ts(t), uid(), c.ip, int(49152, 65535), GW, 53, 'udp', int(1, 65535), (r() * 0.05).toFixed(6), q, 1, 'C_INTERNET', 1, 'A', 0, 'NOERROR', 'F', 'F', 'T', 'T', 0, answer, answer === '-' ? '-' : `${int(30, 300)}.000000`, 'F'].join('\t')])
}
const extIp = () => `${pick(['192.0.2', '198.51.100', '203.0.113'])}.${int(2, 250)}`

function traffic() {
  const present = (t: number) => CLIENTS.filter((c) => c.arrive < t)
  const nextHop = (c: Client, t: number) => (t >= SPOOF_START && c.victim ? ATT_MAC : GW_MAC)
  for (let t = at(13, 0, 4); t < at(15, 10); t += int(28, 60)) {
    const c = pick(present(t))
    const roll = r()
    if (roll < 0.62) addConn(t, c, extIp(), 443, 'tcp', 'ssl', nextHop(c, t))
    else if (roll < 0.82) { const [ip, host, uri] = pick(SITES); const id = addConn(t, c, ip, 80, 'tcp', 'http', nextHop(c, t)); addHttp(t, id, c, ip, host, uri, pick([200, 200, 304])) }
    else addConn(t, c, extIp(), pick([443, 3478, 993]), pick(['tcp', 'udp']), '-', nextHop(c, t))
    if (r() < 0.6) addDns(t - 1, c, pick(DOMAINS), extIp())
  }
  // every victim keeps working after the spoof starts, so each one shows up at least once
  for (const c of CLIENTS.filter((x) => x.victim)) addConn(int(SPOOF_START + 60, at(15, 5)), c, extIp(), 443, 'tcp', 'ssl', ATT_MAC)
  // the attacker's own traffic: it forwards victims' packets on to the real gateway
  for (let i = 0; i < 9; i++) addConn(int(ATT_JOIN + 30, at(15, 5)), { ip: ATT, mac: ATT_MAC }, extIp(), 443, 'tcp', 'ssl', GW_MAC)
  for (const q of ['mirror.tools.example', 'mirror.tools.example', 'time.example']) addDns(int(ATT_JOIN + 10, ATT_JOIN + 200), { ip: ATT }, q, extIp())
  // the reception iPad logs in to the printer's web page on the local LAN (Basic auth, before the spoof, never via the gateway)
  { const id = addConn(at(13, 12, 9), PRINTER_ADMIN, PRINTER, 80, 'tcp', 'http', PRINTER_MAC); addHttp(at(13, 12, 9), id, PRINTER_ADMIN, PRINTER, 'printer.hivehammock.internal', '/admin/status', 200, 'reception') }
  // spoofed DNS: the bank's login name answered with the attacker's address
  for (const c of CLIENTS.filter((x) => x.victim).slice(0, 7)) {
    const t = int(SPOOF_START + 300, at(15, 0))
    addDns(t, c, BANK, ATT)
    addConn(t + 1, c, ATT, 443, 'tcp', 'ssl', ATT_MAC)
  }
  addDns(at(13, 20, 30), CLIENTS[4], BANK, '198.51.100.200') // before the spoof: the real answer
  // a member's invoicing portal still uses HTTP Basic auth: the username crosses the wire in cleartext, through the attacker
  { const t = at(14, 21, 36); const id = addConn(t, BLUEORBIT, '198.51.100.152', 80, 'tcp', 'http', ATT_MAC); addHttp(t, id, BLUEORBIT, '198.51.100.152', 'invoices.printhub.example', '/portal/', 401, '-'); const id2 = addConn(t + 4, BLUEORBIT, '198.51.100.152', 80, 'tcp', 'http', ATT_MAC); addHttp(t + 4, id2, BLUEORBIT, '198.51.100.152', 'invoices.printhub.example', '/portal/', 200, USERNAME) }
}
traffic()
const zeek = (head: string[], ev: [number, string][]) => [...head, ...ev.sort((a, b) => a[0] - b[0]).map((x) => x[1]), '#close\t2026-12-10-15-10-00'].join('\n') + '\n'

const HELPDESK = `HELPDESK THREAD - Thursday 10 December 2026

14:02  Tanvi (desk 9):     wifi super slow since lunch?? video calls breaking
14:06  Rohan (Wi-Fi):      same. also my bank site gave a big red "your connection is not private" page
14:07  Front desk:         please don't click through any warnings, IT is checking
14:31  Kabir (desk 21):    wired is slow too
14:40  Front desk:         escalated to Hive & Hammock IT (network analyst on call)
`

const README = `HIVE & HAMMOCK COWORK - IT (read-only lab)

Date: Thursday 10 December 2026, about 15:15 IST. Members report slow internet and a certificate
warning on a bank login page. You have exports from the network sensors:

  /evidence/helpdesk.txt                         what members reported
  /evidence/mon-01/arpwatch.log                  arpwatch on the monitoring box (watches IP-to-MAC pairings)
  /evidence/dhcp/dhcpd.leases                    DHCP leases from the member LAN (ISC dhcpd format)
  /evidence/switch/sw-access-01_mac-table.txt    "show mac address-table" from the access switch (Cisco format)
  /evidence/zeek/conn.log                        Zeek connection log, 13:00-15:10 (with orig_l2_addr / resp_l2_addr MACs)
  /evidence/zeek/http.log                        Zeek HTTP log (plain HTTP only)
  /evidence/zeek/dns.log                         Zeek DNS log

Member LAN: 10.40.1.0/24 (VLAN 40), wired hot desks on Gi1/0/1-24, Wi-Fi APs on Gi1/0/41-44.
Gateway rtr-01: ${GW}, MAC ${GW_MAC}, on uplink Gi1/0/48. It is also the LAN's DNS resolver.
Printer: ${PRINTER}.  Zeek runs on mon-01, fed by a SPAN of VLAN 40.
Zeek logs are tab-separated: cut -f N picks column N; the #fields line names the columns.

Rules for this job: you look at evidence only. Credentials you find are reported so the owner can
change them; they are never tried, copied or shared.

Type help to see the commands. Tickets are in the panel on the left.
Everything here is a training lab: the company, people, addresses and domains are invented.
`

const RUNBOOK = `LAN MAN-IN-THE-MIDDLE RUNBOOK
1. Who claims the gateway? Compare the gateway's real MAC with what arpwatch saw.
2. Whose device is it? MAC -> DHCP lease (hostname) -> switch port (MAC table, Cisco writes aaaa.bbbb.cccc).
3. Since when? First time the gateway IP moved to the wrong MAC.
4. Who was affected? Flows whose next hop (resp_l2_addr) was the impostor.
5. What was exposed? Cleartext protocols (HTTP, FTP, Telnet) and spoofed DNS answers.
6. Contain: shut the switch port, keep the evidence, tell affected users what to change.
`

export const NET_OFFICE_ARP_SPOOF: Project = {
  id: 'net-office-arp-spoof',
  field: 'cyber',
  category: 'network',
  reportName: 'Incident report',
  date: 'Thu Dec 10 15:14:52 IST 2026',
  where: {
    who: 'Network analysts and network administrators in a company\'s IT team, an IT support provider that runs networks for small offices and co-working spaces, or a SOC that watches network sensors such as Zeek.',
    when: 'When users report slow or "weird" connections, certificate warnings, or when a sensor such as arpwatch or a switch alerts that the gateway\'s MAC address has changed.',
    why: [
      'ARP has no authentication: any device on the same LAN can claim to be the gateway and sit in the middle of everyone\'s traffic. Shared networks like co-working spaces, hostels and cafes are the easiest place to try it.',
      'A machine in the middle can read anything sent without encryption (plain HTTP, FTP, Telnet) and can answer DNS with fake addresses to send people to look-alike login pages.',
      'Finding the device, the port and the time window fast decides who must change passwords and whether personal data was exposed, which matters under India\'s Digital Personal Data Protection Act 2023 and for CERT-In incident reporting.',
      'The fix is a switch feature (DHCP snooping plus Dynamic ARP Inspection) that most managed switches already have; the investigation is what justifies turning it on.',
    ],
  },
  role: 'Network Analyst',
  title: 'Who is pretending to be the gateway?',
  company: 'Hive & Hammock Cowork',
  summary: 'Members of a co-working space complain of slow internet and a certificate warning on their bank\'s login page. Use arpwatch, DHCP leases, a switch MAC table and Zeek logs to find the ARP spoofer, the port, the victims and what was exposed.',
  minutes: 55,
  premium: true,
  host: 'noc-ws-02',
  user: 'netops',
  brief: [
    'You are the on-call network analyst for Hive & Hammock, an invented co-working space in Baner, Pune, with about 40 members on one shared LAN. Since lunch, members say the internet is slow, and one got a big "your connection is not private" warning on his bank\'s login page.',
    'That combination (slowness plus certificate warnings) is a classic sign of a man-in-the-middle on the local network. You have read-only exports from arpwatch, the DHCP server, the access switch and a Zeek sensor. Each ticket unlocks the next.',
    'Your job is to find the device, prove the impact, and recommend the fix. You never use anything you find: credentials are reported so their owners can change them. At the end you get an incident report built from your answers.',
  ],
  team: [
    { name: 'Shalini Kulkarni', role: 'IT manager, Hive & Hammock' },
    { name: 'Arjun Deshpande', role: 'Senior network engineer (vendor support)' },
  ],
  files: {
    '/home/netops/README.txt': README,
    '/home/netops/runbooks/lan-mitm.txt': RUNBOOK,
    '/evidence/helpdesk.txt': HELPDESK,
    '/evidence/mon-01/arpwatch.log': arpwatch(),
    '/evidence/dhcp/dhcpd.leases': leases(),
    '/evidence/switch/sw-access-01_mac-table.txt': macTable(),
    '/evidence/zeek/conn.log': zeek(zeekHead('conn', CONN_F, CONN_T), conn),
    '/evidence/zeek/http.log': zeek(zeekHead('http', HTTP_F, HTTP_T), http),
    '/evidence/zeek/dns.log': zeek(zeekHead('dns', DNS_F, DNS_T), dns),
  },
  tickets: [
    {
      id: 'HH-301', level: 'Easy', from: 'Arjun Deshpande (senior network engineer)', title: 'Who claims to be the gateway?',
      body: [`The gateway rtr-01 is ${GW} with MAC ${GW_MAC}. arpwatch records every time an IP address shows up with a different MAC.`, 'Look at /evidence/mon-01/arpwatch.log. Which OTHER MAC address claimed the gateway\'s IP?'],
      answer: { kind: 'text', placeholder: 'MAC address aa:bb:cc:dd:ee:ff', accept: [ATT_MAC, ATT_CISCO, ATT_MAC.replace(/:/g, '-')],
        near: [{ answer: GW_MAC, says: 'That is the real gateway\'s MAC (given in the ticket). Which other MAC appears next to the gateway IP?' }, { answer: '00:e0:4c:68:12:aa', says: 'That change is for a member\'s laptop moving to a USB-C dock, not the gateway. Filter on the gateway IP.' }] },
      hints: [`grep for the gateway IP. Add a space after it so 10.40.1.1 does not also match 10.40.1.10-19: grep "${GW} " /evidence/mon-01/arpwatch.log`,
        '"changed ethernet address" and "flip flop" lines show the new MAC first and the old MAC in brackets.'],
      solve: `grep "${GW} " /evidence/mon-01/arpwatch.log | head -3`,
      review: `Yes. The gateway IP keeps flipping between two MACs: the real router and ${ATT_MAC}. That "flip flop" pattern is ARP spoofing: a device keeps sending forged ARP replies saying "${GW} is at my MAC", and the real router keeps answering correctly, so caches swing back and forth. Clients that believe the forged reply send all their internet traffic to the impostor first. MITRE ATT&CK calls this ARP Cache Poisoning (T1557.002).`,
      report: `The gateway IP ${GW} was claimed by a second MAC address, {answer}, alongside the real router (${GW_MAC}): ARP spoofing.`,
    },
    {
      id: 'HH-302', level: 'Easy', from: 'Shalini Kulkarni (IT manager)', title: 'Which device is it?',
      body: ['I need to know which device that is before I walk round the floor. Our DHCP server records the hostname each device sends.', 'What is the device\'s hostname in /evidence/dhcp/dhcpd.leases?'],
      answer: { kind: 'text', placeholder: 'hostname', accept: [ATT_HOST],
        near: [{ answer: 'rtr-01', says: 'That is the real router. Look up the impostor MAC in the leases file.' }] },
      hints: ['Each lease is a block: "lease IP {", then lines including "hardware ethernet MAC;" and "client-hostname".', 'grep -A prints lines after a match: grep -A 2 "MAC" /evidence/dhcp/dhcpd.leases'],
      solve: `grep -A 2 "${ATT_MAC}" /evidence/dhcp/dhcpd.leases`,
      review: `${ATT_HOST} at ${ATT}. Remember that a DHCP hostname is chosen by the device itself, so it is a lead, not proof of who owns it. The switch port and the desk booking tell you where it physically is. The lease also shows it joined only minutes before the spoofing began.`,
      report: `The impostor MAC belongs to the device "{answer}" (DHCP lease ${ATT}).`,
    },
    {
      id: 'HH-303', level: 'Medium', from: 'Arjun Deshpande (senior network engineer)', title: 'Which switch port?',
      body: ['To cut it off we shut its switch port. The access switch\'s MAC table is in /evidence/switch/sw-access-01_mac-table.txt.', 'Which port is the impostor on? Careful: this switch writes MAC addresses differently.'],
      answer: { kind: 'text', placeholder: 'port, e.g. Gi1/0/5', accept: [ATT_PORT, 'gi1/0/17', 'gigabitethernet1/0/17', '1/0/17'],
        near: [{ answer: 'Gi1/0/48', says: 'That is the uplink to the real router. Look up the impostor MAC.' }, { answer: 'Gi1/0/41', says: 'That is a Wi-Fi access point port with many MACs behind it. The impostor is wired.' }] },
      hints: ['Cisco writes MACs as three groups of four hex digits: aa:bb:cc:dd:ee:ff becomes aabb.ccdd.eeff.', `So ${ATT_MAC} becomes ${ATT_CISCO.slice(0, 4)}.????.????. grep for it in the MAC table.`],
      solve: `grep "${ATT_CISCO}" /evidence/switch/sw-access-01_mac-table.txt`,
      review: `${ATT_PORT} is a wired hot desk. One MAC on one access port is what you want to see: it means a single physical device you can disconnect with "shutdown" on that interface. Before you do, photograph or note the port and the time, and keep the evidence: this may end in a membership complaint or a police report.`,
      report: 'The device is connected to access switch port {answer} (wired hot desk).',
    },
    {
      id: 'HH-304', level: 'Medium', from: 'Shalini Kulkarni (IT manager)', title: 'When did it start?',
      body: ['For the timeline: at what time did that MAC FIRST claim the gateway\'s IP? (HH:MM:SS)'],
      answer: { kind: 'text', placeholder: 'HH:MM:SS', accept: [hms(SPOOF_START)],
        near: [{ answer: hms(ATT_JOIN), says: 'That is when the device first joined the network with its own IP. When did it first claim the GATEWAY\'s IP?' }, { answer: '08:55:03', says: 'That is when arpwatch first saw the real gateway this morning.' }] },
      hints: ['You need lines that contain both the gateway IP and the impostor MAC.', `grep "${GW} ${ATT_MAC}" /evidence/mon-01/arpwatch.log | head -1`],
      solve: `grep "${GW} ${ATT_MAC}" /evidence/mon-01/arpwatch.log | head -1`,
      review: `${hms(SPOOF_START)}, about six minutes after the device joined. The helpdesk complaints start at 14:02, so users noticed within a quarter of an hour. Anything sent through the impostor from this moment on must be treated as exposed.`,
      report: 'ARP spoofing of the gateway began at {answer} IST on 10 Dec 2026, about six minutes after the device joined the LAN.',
    },
    {
      id: 'HH-305', level: 'Medium', from: 'Arjun Deshpande (senior network engineer)', title: 'How many members were affected?',
      body: ['Zeek logs the MAC addresses of each connection. resp_l2_addr is the MAC the packet was sent to on our LAN: for internet traffic that should be the router.', 'How many DIFFERENT member devices (IP addresses) sent traffic to the impostor MAC? Do not count the impostor itself.'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(AFFECTED.size)],
        near: [{ answer: String(AFFECTED.size + 1), says: 'You are counting the impostor\'s own address too. Remove it.' }, { answer: String(CLIENTS.length), says: 'That is every member device. Count only those whose traffic went to the impostor MAC.' }] },
      hints: ['grep the impostor MAC in /evidence/zeek/conn.log. The originator IP (id.orig_h) is column 3.',
        `cut -f 3 picks column 3; sort -u removes duplicates; grep -v "${ATT}" drops the impostor; wc -l counts.`,
        `grep "${ATT_MAC}" /evidence/zeek/conn.log | cut -f 3 | sort -u | grep -v "${ATT}" | wc -l`],
      solve: `grep "${ATT_MAC}" /evidence/zeek/conn.log | cut -f 3 | sort -u | grep -v "${ATT}" | wc -l`,
      review: `${AFFECTED.size} devices sent their internet traffic through the impostor. Not every device was poisoned: some kept the router's MAC, for example because their ARP cache did not accept the forged reply or they were idle. This list is your notification list: each of these members should be told what happened and what to change.`,
      report: '{answer} member devices sent traffic through the impostor (Zeek conn.log resp_l2_addr = impostor MAC).',
    },
    {
      id: 'HH-306', level: 'Hard', from: 'Shalini Kulkarni (IT manager)', title: 'The fake bank page',
      body: ['Rohan saw a certificate warning on his bank\'s login page. Our router is the DNS resolver, but the impostor sits in the middle and can answer DNS queries itself.', 'In /evidence/zeek/dns.log, which domain name was answered with the impostor\'s IP address?'],
      answer: { kind: 'text', placeholder: 'domain name', accept: [BANK],
        near: [{ answer: 'mirror.tools.example', says: 'That is a name the impostor itself looked up (its IP is the originator in those lines). Look for lines where its IP is in the answers column.' }, { answer: 'time.example', says: 'That is a name the impostor itself looked up. Look for lines where its IP is the ANSWER.' }] },
      hints: [`grep "${ATT}" /evidence/zeek/dns.log matches both the impostor's own lookups and answers that point to it.`, 'The query is column 10 and the answers are column 22: cut -f 3,10,22 shows who asked, what, and what came back.',
        `grep "${ATT}" /evidence/zeek/dns.log | cut -f 3,10,22`],
      solve: `grep "${ATT}" /evidence/zeek/dns.log | cut -f 3,10,22`,
      review: `The bank's login name was answered with ${ATT}, a laptop on our LAN. Victims' browsers were sent to the impostor, which could not show the bank's real certificate, so the browser warned. That warning was the only thing protecting them: anyone who clicked through would have typed their banking password into the attacker's page. Those members must change their banking passwords and tell their bank. This is why HSTS and "never click through certificate warnings" matter.`,
      report: 'DNS spoofing: {answer} was answered with the impostor\'s address, sending victims to a fake login page (browsers showed certificate warnings).',
    },
    {
      id: 'HH-307', level: 'Hard', from: 'Arjun Deshpande (senior network engineer)', title: 'What crossed the wire in cleartext?',
      body: ['Plain HTTP is readable by anyone in the middle. Zeek\'s http.log records the username of HTTP Basic authentication (not the password: Zeek does not capture those by default).', 'Which username was sent over plain HTTP through the impostor? We only need the username so we can tell its owner to change the password.'],
      answer: { kind: 'text', placeholder: 'username', accept: [USERNAME],
        near: [{ answer: 'reception', says: 'That login went to our own printer on the LAN at 13:12, before the spoofing and never through the gateway. Look for one that went to the internet during the spoofing.' }] },
      hints: ['username is column 22 of http.log. cut -f 22 /evidence/zeek/http.log | sort | uniq -c shows every value; "-" means none.',
        'Two usernames appear. For each, check the time (column 1, Unix time), the destination (column 5) and whether that connection\'s uid (column 2) shows the impostor MAC in conn.log.',
        'Show only lines whose last column is a name: cut -f 1,2,5,9,22 /evidence/zeek/http.log | grep "[a-z]$"'],
      solve: 'cut -f 22 /evidence/zeek/http.log | sort | uniq -c',
      review: `Right. The member's invoicing portal still uses HTTP Basic authentication over plain HTTP, so the username and password crossed the LAN in readable form (Basic auth is only base64, not encryption), straight through the impostor. We report the username only, the owner changes the password today, and we ask the vendor to move the portal to HTTPS. The printer login is a lesson too: local admin pages over HTTP are just as readable to anyone on the LAN.`,
      report: 'Cleartext exposure: HTTP Basic authentication for user "{answer}" to invoices.printhub.example passed through the impostor at 14:21; the owner has been asked to change the password.',
    },
    {
      id: 'HH-308', level: 'Hard', from: 'Shalini Kulkarni (IT manager)', title: 'How do we stop this for good?',
      body: [`Port ${ATT_PORT} is shut and the device owner is talking to management. Which change on the access switch would stop the next person doing the same thing?`],
      answer: { kind: 'choice', options: [
        { text: 'Turn on DHCP snooping on VLAN 40 (uplink to the router trusted, member ports untrusted), then Dynamic ARP Inspection, so the switch drops ARP replies whose IP-to-MAC pair is not in the DHCP binding table.', right: true, why: 'DAI checks every ARP packet on untrusted ports against the DHCP snooping bindings, so a member port claiming to be 10.40.1.1 is dropped at the switch. This stops the attack itself, for every member.' },
        { text: 'Port security with a maximum of one MAC address per hot-desk port.', why: 'Port security limits how many MACs a port learns, but the attacker used one MAC, its own. It does not check what IP that MAC claims in ARP, so the spoofing still works.' },
        { text: 'Change the Wi-Fi password and give it only to paying members.', why: 'The attacker was a member on a wired desk. ARP spoofing works from inside the LAN, so a better Wi-Fi password does not touch it.' },
        { text: 'Block the impostor\'s MAC address on the switch.', why: 'Worth doing for this device, but MAC addresses can be changed in seconds. The next attempt, or the same person with a new MAC, works again.' },
      ] },
      hints: ['The weak point is that the switch forwards any ARP reply. Which option makes the switch check them?', 'Dynamic ARP Inspection needs a trusted record of which IP belongs to which MAC. Where does it get that record?'],
      review: 'DHCP snooping builds a table of which MAC got which IP on which port, and Dynamic ARP Inspection uses that table to drop forged ARP on untrusted ports. Mark the router uplink (and any static devices, via ARP ACLs) as trusted, or you will cut off the gateway. On the Wi-Fi side, enable the controller\'s equivalent (client isolation or ARP inspection). Longer term: put members on separate VLANs or isolated ports so one member cannot reach another at layer 2, and make sure every member-facing service uses HTTPS.',
      report: 'Fix: enable DHCP snooping and Dynamic ARP Inspection on VLAN 40 (uplink trusted), the equivalent on the Wi-Fi controller, and isolate members from each other at layer 2.',
    },
  ],
  skills: [
    { label: 'Find rogue devices by MAC vendor prefix (challenge)', href: '#c-cyber-mac-oui-rogue' },
    { label: 'Spot DHCP starvation on a campus LAN (challenge)', href: '#c-cyber-dhcp-starvation' },
    { label: 'Parse a DNS packet by hand (challenge)', href: '#c-cyber-dns-packet-parse' },
    { label: 'Glossary: DNS', href: '#term-dns' },
    { label: 'Glossary: TLS', href: '#term-tls' },
  ],
  debrief: [
    'ARP trusts whoever answers. On a shared LAN, one laptop can become everyone\'s gateway, so the defence has to live in the switch (DHCP snooping plus Dynamic ARP Inspection), not in each device.',
    'You moved from MAC to hostname to switch port to time window to victims, each step from a different log. Correlating identifiers across sources (and converting formats like aa:bb:cc to aabb.cc) is most of network forensics.',
    'Encryption limited the damage: HTTPS turned the fake bank page into a loud warning, while the one plain-HTTP login leaked. Everything that carries a password should be HTTPS, and users should never click through certificate warnings.',
  ],
  refs: [
    { label: 'MITRE ATT&CK T1557.002: ARP Cache Poisoning', url: 'https://attack.mitre.org/techniques/T1557/002/' },
    { label: 'RFC 826: An Ethernet Address Resolution Protocol', url: 'https://www.rfc-editor.org/rfc/rfc826' },
    { label: 'Cisco: Troubleshoot Dynamic ARP Inspection', url: 'https://www.cisco.com/c/en/us/support/docs/switches/lan-switch-software/222274-troubleshoot-dynamic-arp-inspection-dai.html' },
    { label: 'Zeek documentation: conn.log', url: 'https://docs.zeek.org/en/lts/logs/conn.html' },
    { label: 'Zeek documentation: http.log', url: 'https://docs.zeek.org/en/lts/logs/http.html' },
    { label: 'arpwatch(8) manual page', url: 'https://man.archlinux.org/man/arpwatch.8.en' },
  ],
}
