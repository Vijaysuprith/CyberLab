// Industry Pulse: until the live feed (CISA KEV, NVD) is wired up,
// these are well-documented past incidents every student should know.
export const PULSE = [
  {
    year: '2023',
    name: 'MOVEit Transfer mass exploitation',
    id: 'CVE-2023-34362',
    text: 'A SQL injection in an internet-facing file transfer product let the CL0P group steal data from hundreds of organisations in weeks.',
    lesson: 'One unparameterised query in a public app can become a supply-chain breach.',
    slug: 'fix-sql-injection',
    url: 'https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-158a',
  },
  {
    year: '2023',
    name: 'Citrix Bleed',
    id: 'CVE-2023-4966',
    text: 'A memory leak in NetScaler appliances exposed session tokens, letting attackers take over logged-in sessions without passwords or MFA.',
    lesson: 'Session tokens are as valuable as passwords; MFA does not protect a stolen session.',
    slug: 'jwt-none-alg',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2023-4966',
  },
  {
    year: '2021',
    name: 'Log4Shell',
    id: 'CVE-2021-44228',
    text: 'A logging library would fetch and run remote code when it logged a crafted string, so simply logging attacker input was enough to be compromised.',
    lesson: 'Your logs are input too, and dependency inventories matter.',
    slug: 'yara-first-rule',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2021-44228',
  },
  {
    year: '2017',
    name: 'Equifax breach',
    id: 'CVE-2017-5638',
    text: 'Attackers exploited a known Apache Struts flaw that had a patch available months earlier, exposing personal data of about 147 million people.',
    lesson: 'Patch management is a security control, not an IT chore.',
    slug: 'fix-sql-injection',
    url: 'https://nvd.nist.gov/vuln/detail/CVE-2017-5638',
  },
  {
    year: '2016',
    name: 'Mirai botnet',
    id: 'Default credentials',
    text: 'IoT cameras and routers were taken over by trying factory default logins over Telnet, then used for some of the largest DDoS attacks seen at the time.',
    lesson: 'Brute force needs no exploit when defaults are never changed.',
    slug: 'brute-force-detector',
    url: 'https://attack.mitre.org/techniques/T1110/001/',
  },
  {
    year: '2012',
    name: 'LinkedIn password leak',
    id: 'Unsalted SHA-1',
    text: 'Millions of unsalted SHA-1 password hashes were posted online and cracked at scale.',
    lesson: 'Fast, unsalted hashes turn a database leak into a password leak.',
    slug: 'salted-passwords',
    url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html',
  },
]

// Zeek-style conn.log for the DNS exfiltration investigation.
export interface Conn { ts: string; src: string; dst: string; port: number; proto: string; service: string; out: number; inb: number; dur: number }
const rows: [string, string, string, number, string, string, number, number, number][] = [
  ['09:58:02', '10.0.4.11', '10.0.0.2', 53, 'udp', 'dns', 74, 190, 0.01],
  ['09:58:02', '10.0.4.11', '203.0.113.40', 443, 'tcp', 'ssl', 2310, 48220, 4.2],
  ['09:59:15', '10.0.4.30', '192.0.2.15', 443, 'tcp', 'ssl', 18450, 3120, 1.9],
  ['10:01:40', '10.0.4.23', '10.0.0.2', 53, 'udp', 'dns', 71, 230, 0.02],
  ['10:01:41', '10.0.4.23', '203.0.113.12', 443, 'tcp', 'ssl', 3980, 612400, 12.6],
  ['10:03:05', '10.0.4.23', '198.51.100.77', 53, 'tcp', 'dns', 12402881, 9214, 310.5],
  ['10:04:22', '10.0.4.11', '10.0.0.2', 53, 'udp', 'dns', 68, 154, 0.01],
  ['10:06:10', '10.0.4.30', '10.0.0.2', 53, 'udp', 'dns', 80, 212, 0.01],
  ['10:08:59', '10.0.4.23', '198.51.100.77', 53, 'tcp', 'dns', 11906112, 8870, 296.1],
  ['10:10:31', '10.0.4.11', '203.0.113.40', 443, 'tcp', 'ssl', 1904, 22516, 2.7],
  ['10:12:47', '10.0.4.30', '192.0.2.15', 443, 'tcp', 'ssl', 17996, 2980, 1.8],
  ['10:14:58', '10.0.4.23', '198.51.100.77', 53, 'tcp', 'dns', 12815440, 9402, 322.8],
  ['10:15:30', '10.0.4.11', '10.0.0.2', 53, 'udp', 'dns', 75, 201, 0.01],
  ['10:17:02', '10.0.4.30', '203.0.113.88', 22, 'tcp', 'ssh', 4120, 3880, 60.2],
  ['10:20:44', '10.0.4.23', '198.51.100.77', 53, 'tcp', 'dns', 11198003, 8511, 280.4],
  ['10:21:10', '10.0.4.11', '192.0.2.200', 80, 'tcp', 'http', 812, 14330, 0.6],
  ['10:22:18', '10.0.4.30', '192.0.2.15', 443, 'tcp', 'ssl', 18120, 3044, 1.9],
  ['10:25:03', '10.0.4.23', '10.0.0.2', 53, 'udp', 'dns', 70, 188, 0.01],
  ['10:26:40', '10.0.4.11', '203.0.113.40', 443, 'tcp', 'ssl', 2104, 31870, 3.0],
  ['10:30:12', '10.0.4.30', '10.0.0.2', 53, 'udp', 'dns', 77, 205, 0.01],
]
export const CONN: Conn[] = rows.map(([ts, src, dst, port, proto, service, out, inb, dur]) => ({ ts, src, dst, port, proto, service, out, inb, dur }))

export const EXFIL_QUESTIONS = [
  { q: 'Which internal host sent the data out?', check: (a: string) => a.trim() === '10.0.4.23', placeholder: 'e.g. 10.0.4.99' },
  { q: 'Which external IP address received it?', check: (a: string) => a.trim() === '198.51.100.77', placeholder: 'e.g. 192.0.2.1' },
  { q: 'Which destination port did it use?', check: (a: string) => a.trim() === '53', placeholder: 'e.g. 8080' },
  {
    q: 'About how many megabytes left in total? Whole number.',
    check: (a: string) => {
      const n = parseFloat(a.replace(/[^0-9.]/g, ''))
      return n >= 46 && n <= 49
    },
    placeholder: 'MB',
  },
]
