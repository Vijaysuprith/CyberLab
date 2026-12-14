import type { Project } from './types'

// Vulnerability management at Indrayani Pay, an invented fintech in Pune. A scanner export, an asset inventory and an
// excerpt of CISA's Known Exploited Vulnerabilities (KEV) catalog. The CVEs are real: every KEV row below was copied
// from CISA's KEV data (catalog version 2026.12.11, github.com/cisagov/kev-data) and CVSS scores come from the CVE
// records (CNA or CISA-ADP CVSS v3.1). CVE-2024-6387, CVE-2023-38545, CVE-2024-38063 and CVE-2023-25690 were NOT in
// KEV in that catalog version. Hosts, people and addresses are invented. Findings are generated the same way every
// time (seeded), so answers never change. scripts/check_projects.ts proves each ticket is solvable.

const VPN_FQDN = 'vpn.indrayanipay.example'
const VPN_IP = '203.0.113.30'
const VPN_OWNER = 'Nikhil Joshi'

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const r = rng(20261214)
const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))

// ---------------------------------------------------------------- /evidence/kev/known_exploited_vulnerabilities_excerpt.csv
const KEV_ROWS = [
  ['CVE-2018-13379', 'Fortinet', 'FortiOS', 'Fortinet FortiOS SSL VPN Path Traversal Vulnerability', '2021-11-03', '2022-05-03', 'Known'],
  ['CVE-2019-0708', 'Microsoft', 'Remote Desktop Services', 'Microsoft Remote Desktop Services Remote Code Execution Vulnerability', '2021-11-03', '2022-05-03', 'Known'],
  ['CVE-2019-19781', 'Citrix', 'Application Delivery Controller (ADC), Gateway, and SD-WAN WANOP Appliance', 'Citrix ADC, Gateway, and SD-WAN WANOP Appliance Code Execution Vulnerability', '2021-11-03', '2022-05-03', 'Known'],
  ['CVE-2021-26855', 'Microsoft', 'Exchange Server', 'Microsoft Exchange Server Remote Code Execution Vulnerability', '2021-11-03', '2022-05-03', 'Known'],
  ['CVE-2021-34527', 'Microsoft', 'Windows', 'Microsoft Windows Print Spooler Remote Code Execution Vulnerability', '2021-11-03', '2022-05-03', 'Known'],
  ['CVE-2021-44228', 'Apache', 'Log4j2', 'Apache Log4j2 Remote Code Execution Vulnerability', '2021-12-10', '2021-12-24', 'Known'],
  ['CVE-2017-0144', 'Microsoft', 'SMBv1', 'Microsoft SMBv1 Remote Code Execution Vulnerability', '2022-02-10', '2022-08-10', 'Known'],
  ['CVE-2022-22965', 'VMware', 'Spring Framework', 'Spring Framework JDK 9+ Remote Code Execution Vulnerability', '2022-04-04', '2022-04-25', 'Unknown'],
  ['CVE-2014-0160', 'OpenSSL', 'OpenSSL', 'OpenSSL Information Disclosure Vulnerability', '2022-05-04', '2022-05-25', 'Unknown'],
  ['CVE-2022-26134', 'Atlassian', 'Confluence Server/Data Center', 'Atlassian Confluence Server and Data Center Remote Code Execution Vulnerability', '2022-06-02', '2022-06-06', 'Known'],
  ['CVE-2023-34362', 'Progress', 'MOVEit Transfer', 'Progress MOVEit Transfer SQL Injection Vulnerability', '2023-06-02', '2023-06-23', 'Known'],
  ['CVE-2023-44487', 'IETF', 'HTTP/2', 'HTTP/2 Rapid Reset Attack Vulnerability', '2023-10-10', '2023-10-31', 'Unknown'],
  ['CVE-2023-4966', 'Citrix', 'NetScaler ADC and NetScaler Gateway', 'Citrix NetScaler ADC and NetScaler Gateway Buffer Overflow Vulnerability', '2023-10-18', '2023-11-08', 'Known'],
  ['CVE-2023-46604', 'Apache', 'ActiveMQ', 'Apache ActiveMQ Deserialization of Untrusted Data Vulnerability', '2023-11-02', '2023-11-23', 'Known'],
  ['CVE-2024-3400', 'Palo Alto Networks', 'PAN-OS', 'Palo Alto Networks PAN-OS Command Injection Vulnerability', '2024-04-12', '2024-04-19', 'Known'],
  ['CVE-2024-4577', 'PHP Group', 'PHP', 'PHP-CGI OS Command Injection Vulnerability', '2024-06-12', '2024-07-03', 'Known'],
]
const KEV_CSV = ['cveID', 'vendorProject', 'product', 'vulnerabilityName', 'dateAdded', 'dueDate', 'knownRansomwareCampaignUse'].map((x) => `"${x}"`).join(',') + '\n'
  + KEV_ROWS.map((row) => row.map((x) => `"${x}"`).join(',')).join('\n') + '\n'
const KEV_IDS = KEV_ROWS.map((x) => x[0])
const KEV_RE = KEV_IDS.join('|')

// ---------------------------------------------------------------- assets
type Asset = { name: string; ip: string; pub: string; fqdn: string; role: string; os: string; exposure: 'internet' | 'internal'; owner: string; team: string; crit: string }
const OWN = {
  net: ['Nikhil Joshi', 'Network & Remote Access'],
  pay: ['Pooja Kulkarni', 'Payments Platform'],
  win: ['Sameer Shaikh', 'Windows Infrastructure'],
  web: ['Aditi Rao', 'Marketing Web'],
  int: ['Varun Iyer', 'Integration'],
  plat: ['Harish Nair', 'Platform Engineering'],
  data: ['Shruti Deshmukh', 'Data Engineering'],
  collab: ['Neha Patil', 'Corporate IT'],
}
const assets: Asset[] = []
const A = (name: string, ip: string, role: string, os: string, o: keyof typeof OWN, crit: string, pub = '-', fqdn = '-') =>
  assets.push({ name, ip, pub, fqdn, role, os, exposure: pub === '-' ? 'internal' : 'internet', owner: OWN[o][0], team: OWN[o][1], crit })
A('vpn-gw-01', '10.50.0.4', 'Remote-access VPN for staff and vendors (NetScaler Gateway)', 'NetScaler 13.1', 'net', 'High', VPN_IP, VPN_FQDN)
A('www-01', '10.50.0.10', 'Marketing website (Apache httpd)', 'Ubuntu 22.04', 'web', 'Low', '203.0.113.31', 'www.indrayanipay.example')
A('api-gw-01', '10.50.0.11', 'Public payments API gateway (nginx)', 'Ubuntu 22.04', 'pay', 'High', '203.0.113.32', 'api.indrayanipay.example')
A('sftp-01', '10.50.0.12', 'Partner settlement file drop (OpenSSH sftp)', 'RHEL 9', 'int', 'High', '203.0.113.33', 'sftp.indrayanipay.example')
for (let i = 1; i <= 4; i++) A(`app-pay-0${i}`, `10.50.2.${10 + i}`, 'UPI payment switch (Java)', 'RHEL 8', 'pay', 'High')
A('batch-01', '10.50.2.20', 'Nightly settlement batch (Java)', 'RHEL 8', 'pay', 'High')
for (let i = 1; i <= 3; i++) A(`api-int-0${i}`, `10.50.2.${30 + i}`, 'Internal APIs (Go)', 'Ubuntu 22.04', 'plat', 'Medium')
for (let i = 1; i <= 3; i++) A(`db-pg-0${i}`, `10.50.3.${10 + i}`, 'PostgreSQL (transactions)', 'RHEL 9', 'data', 'High')
A('redis-01', '10.50.3.20', 'Session cache', 'Ubuntu 22.04', 'plat', 'Medium')
for (let i = 1; i <= 6; i++) A(`k8s-node-0${i}`, `10.50.4.${10 + i}`, 'Kubernetes worker', 'Ubuntu 22.04', 'plat', 'Medium')
A('mq-01', '10.50.2.40', 'Message broker (Apache ActiveMQ)', 'RHEL 8', 'int', 'Medium')
A('wiki-01', '10.50.6.10', 'Internal wiki (Confluence Server)', 'Ubuntu 20.04', 'collab', 'Low')
A('git-01', '10.50.6.11', 'Source code (GitLab)', 'Ubuntu 22.04', 'plat', 'High')
A('jenkins-01', '10.50.6.12', 'CI server', 'Ubuntu 22.04', 'plat', 'Medium')
A('monitor-01', '10.50.6.13', 'Monitoring (Prometheus, Grafana)', 'Ubuntu 22.04', 'plat', 'Low')
A('log-01', '10.50.6.14', 'Log collector', 'Ubuntu 22.04', 'plat', 'Medium')
A('sftp-int-01', '10.50.6.15', 'Internal file transfer', 'RHEL 9', 'int', 'Low')
A('win-ad-01', '10.50.5.10', 'Active Directory domain controller', 'Windows Server 2019', 'win', 'High')
A('win-ad-02', '10.50.5.11', 'Active Directory domain controller', 'Windows Server 2019', 'win', 'High')
A('win-jump-01', '10.50.5.20', 'Admin jump host', 'Windows Server 2019', 'win', 'High')
A('win-print-01', '10.50.5.30', 'Print server', 'Windows Server 2016', 'win', 'Low')
A('win-fs-01', '10.50.5.40', 'Legacy finance file share (scanned KYC documents)', 'Windows Server 2008 R2', 'win', 'High')
A('win-hr-01', '10.50.5.41', 'HR application server', 'Windows Server 2019', 'win', 'Medium')
A('win-acct-01', '10.50.5.42', 'Accounting application server', 'Windows Server 2019', 'win', 'Medium')

// ---------------------------------------------------------------- findings
type Vuln = { cve: string; name: string; cvss: number; port: number }
const V = {
  log4shell: { cve: 'CVE-2021-44228', name: 'Apache Log4j 2 JNDI remote code execution (Log4Shell)', cvss: 10.0, port: 8080 },
  citrixBleed: { cve: 'CVE-2023-4966', name: 'NetScaler Gateway sensitive information disclosure (Citrix Bleed)', cvss: 9.4, port: 443 },
  eternal: { cve: 'CVE-2017-0144', name: 'Microsoft SMBv1 remote code execution (MS17-010)', cvss: 8.8, port: 445 },
  bluekeep: { cve: 'CVE-2019-0708', name: 'Remote Desktop Services remote code execution (BlueKeep)', cvss: 9.8, port: 3389 },
  spooler: { cve: 'CVE-2021-34527', name: 'Windows Print Spooler remote code execution (PrintNightmare)', cvss: 8.8, port: 445 },
  activemq: { cve: 'CVE-2023-46604', name: 'Apache ActiveMQ OpenWire deserialization remote code execution', cvss: 10.0, port: 61616 },
  confluence: { cve: 'CVE-2022-26134', name: 'Confluence Server OGNL injection remote code execution', cvss: 9.8, port: 8090 },
  regresshion: { cve: 'CVE-2024-6387', name: 'OpenSSH sshd signal handler race condition (regreSSHion)', cvss: 8.1, port: 22 },
  curl: { cve: 'CVE-2023-38545', name: 'curl SOCKS5 heap buffer overflow', cvss: 8.8, port: 0 },
  ipv6: { cve: 'CVE-2024-38063', name: 'Windows TCP/IP IPv6 remote code execution', cvss: 9.8, port: 0 },
  httpd: { cve: 'CVE-2023-25690', name: 'Apache HTTP Server mod_proxy request splitting', cvss: 9.8, port: 443 },
}
const NOISE: Vuln[] = [
  { cve: '-', name: 'TLS 1.0 protocol enabled', cvss: 6.5, port: 443 },
  { cve: '-', name: 'SSL certificate cannot be trusted', cvss: 6.5, port: 443 },
  { cve: '-', name: 'SSL certificate expired', cvss: 5.3, port: 443 },
  { cve: '-', name: 'HTTP TRACE method enabled', cvss: 5.3, port: 80 },
  { cve: '-', name: 'SSH weak MAC algorithms enabled', cvss: 2.6, port: 22 },
  { cve: '-', name: 'SSH CBC mode ciphers enabled', cvss: 2.6, port: 22 },
  { cve: '-', name: 'ICMP timestamp request disclosure', cvss: 2.1, port: 0 },
  { cve: '-', name: 'NTP mode 6 queries allowed', cvss: 5.3, port: 123 },
  { cve: '-', name: 'Web server directory listing enabled', cvss: 5.3, port: 80 },
]
const WIN_NOISE: Vuln[] = [
  { cve: '-', name: 'SMB signing not required', cvss: 5.3, port: 445 },
  { cve: '-', name: 'RDP server does not enforce Network Level Authentication', cvss: 4.8, port: 3389 },
  { cve: '-', name: 'Windows SMBv1 protocol enabled', cvss: 5.9, port: 445 },
  { cve: '-', name: 'ICMP timestamp request disclosure', cvss: 2.1, port: 0 },
  { cve: '-', name: 'TLS 1.0 protocol enabled', cvss: 6.5, port: 3389 },
]
const sev = (c: number) => (c >= 9 ? 'Critical' : c >= 7 ? 'High' : c >= 4 ? 'Medium' : 'Low')
const rows: [Asset, Vuln][] = []
const linuxPatched = ['git-01', 'db-pg-02', 'monitor-01']
for (const a of assets) {
  const add = (v: Vuln) => rows.push([a, v])
  const win = a.os.startsWith('Windows')
  if (a.name === 'vpn-gw-01') { add(V.citrixBleed); add(NOISE[0]); add(NOISE[6]); continue }
  if (a.name === 'www-01') add(V.httpd)
  if (a.name.startsWith('app-pay') || a.name === 'batch-01') add(V.log4shell)
  if (a.name === 'mq-01') add(V.activemq)
  if (a.name === 'wiki-01') add(V.confluence)
  if (a.name === 'win-fs-01') { add(V.eternal); add(V.bluekeep); add(V.spooler); add({ cve: '-', name: 'Unsupported Windows operating system', cvss: 10.0, port: 0 }) }
  if (a.name === 'win-print-01') add(V.spooler)
  if (win && a.name !== 'win-fs-01' && a.name !== 'win-print-01') add(V.ipv6)
  const publicNoSsh = a.exposure === 'internet' && a.name !== 'sftp-01' // SSH on these is reachable only from the admin VPN, not scanned externally
  if (!win && !linuxPatched.includes(a.name) && !publicNoSsh) add(V.regresshion)
  if (!win && ['api-int-01', 'api-int-02', 'api-int-03', 'jenkins-01', 'k8s-node-01', 'k8s-node-02', 'k8s-node-03', 'log-01', 'batch-01', 'sftp-int-01'].includes(a.name)) add(V.curl)
  const pool = win ? WIN_NOISE : publicNoSsh ? NOISE.filter((v) => v.port !== 22) : NOISE
  const used = new Set<string>()
  for (let i = 0, n = int(win ? 3 : 4, win ? 5 : 8); i < n; i++) {
    const v = pick(pool)
    if (used.has(v.name)) continue
    used.add(v.name); add(v)
  }
  // every host also gets a few informational items, like a real scanner export
  for (const info of ['OS identification', 'Open port enumeration', 'Traceroute information']) if (r() < 0.8) add({ cve: '-', name: info, cvss: 0, port: 0 })
}
// shuffle so the export is not grouped neatly by host (scanners sort by plugin or by time, not by what you need)
for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]] }

const SCAN_CSV = 'finding_id,host,ip,cve,plugin_name,cvss,severity,exposure,port\n' + rows.map(([a, v], i) => [
  `F-${20410 + i}`, a.exposure === 'internet' ? a.fqdn : a.name, a.exposure === 'internet' ? a.pub : a.ip, v.cve, v.name,
  v.cvss.toFixed(1), v.cvss === 0 ? 'Info' : sev(v.cvss), a.exposure, v.port,
].join(',')).join('\n') + '\n'
const CRITICALS = rows.filter(([, v]) => v.cvss >= 9).length
const KEV_FINDINGS = rows.filter(([, v]) => KEV_IDS.includes(v.cve)).length

const INVENTORY = 'asset,internal_ip,public_ip,fqdn,role,os,exposure,owner,owner_email,team,business_criticality\n' + assets.map((a) =>
  [a.name, a.ip, a.pub, a.fqdn, a.role, a.os, a.exposure, a.owner, `${a.owner.toLowerCase().replace(' ', '.')}@indrayanipay.example`, a.team, a.crit].join(',')).join('\n') + '\n'

const README = `INDRAYANI PAY - VULNERABILITY MANAGEMENT workstation (read-only lab)

Date: Monday 14 December 2026. Weekly external + internal scan finished on Sunday night.
Change advisory board meets at 16:00 today. The next patch window is Saturday 19 December, 22:00 - 02:00,
and the infra team can safely make only THREE changes in it.

  /evidence/scanner/weekly-scan-2026-12-13.csv   scanner export, one finding per line
                                                  (external scan: host = public DNS name, ip = public address)
  /evidence/cmdb/asset-inventory.csv             asset inventory: owner, team, role, exposure, business criticality
  /evidence/kev/known_exploited_vulnerabilities_excerpt.csv
                                                  excerpt of CISA's Known Exploited Vulnerabilities catalog
                                                  (real entries, catalog version 2026.12.11)

Scanner severity follows CVSS v3.x base score: Critical 9.0-10.0, High 7.0-8.9, Medium 4.0-6.9, Low below 4.0.

Type help to see the commands. Tickets are in the panel on the left.
Everything here is a training lab: the company, people, hosts and addresses are invented (the CVEs and KEV entries are real).
`

const POLICY = `PATCH PRIORITY POLICY (draft v0.3 - Security Governance)
P1  Known exploited (CISA KEV or vendor-confirmed exploitation) AND reachable from the internet -> fix within 48 hours
P2  Known exploited, internal only; or critical on internet-facing assets                     -> next patch window
P3  Critical / High, internal, no known exploitation                                         -> within 30 days
P4  Medium / Low                                                                             -> normal maintenance cycle
Business criticality (from the CMDB) breaks ties. Record every exception with an owner and a date.
`

export const DEF_PATCH_PRIORITY: Project = {
  id: 'def-patch-priority',
  field: 'cyber',
  category: 'defence',
  reportName: 'Vulnerability triage report',
  date: 'Mon Dec 14 10:12:40 IST 2026',
  where: {
    who: 'Vulnerability management analysts and engineers in a company\'s security team (often inside the SOC or GRC function), working with system owners in IT and engineering. Managed security providers and audit firms do the same for clients.',
    when: 'After every scheduled scan (weekly or monthly), whenever a big vulnerability hits the news, and before each change window, when someone must decide what gets patched first because there is never time to patch everything.',
    why: [
      'Scanners report hundreds of findings; teams can fix only a few per window. Picking the wrong few leaves the door attackers actually use wide open.',
      'Attackers mostly use a small set of vulnerabilities that are known to be exploited. CISA\'s KEV catalog lists them, and its directive BOD 22-01 makes US federal agencies fix them on a deadline; CISA encourages every organisation to use the catalog for prioritisation.',
      'CVSS measures how severe a flaw is, not how risky it is for you. FIRST\'s own guidance says to add context such as exposure and threat, which is exactly what this triage does.',
      'Banks and payment companies are expected by regulators (for example RBI\'s Cyber Security Framework in Banks, 2016) to test for vulnerabilities regularly and act on what they find.',
    ],
  },
  role: 'Vulnerability Management Analyst',
  title: 'Patch priority: three slots, three hundred findings',
  company: 'Indrayani Pay',
  summary: 'A weekly scan dumps hundreds of findings and the patch window fits three changes. Cross-check the scanner export with CISA\'s Known Exploited Vulnerabilities list and the asset inventory to decide what really gets fixed first.',
  minutes: 50,
  premium: true,
  host: 'vm-ws-01',
  user: 'vmanalyst',
  brief: [
    'You are a vulnerability management analyst at Indrayani Pay, a payments company in Pune that runs a UPI payment switch for partner banks. The weekly scan finished last night with a few hundred findings across nearly forty servers.',
    'The infra team can make only three changes in Saturday\'s patch window. At 16:00 the change advisory board will ask you which three, and why. "Highest CVSS first" is the answer they expect; your job is to check whether it is the right one.',
    'Work through the tickets in order; each answer unlocks the next. The vulnerability triage report at the end is built from your answers.',
  ],
  team: [
    { name: 'Meenal Gokhale', role: 'Head of security operations' },
    { name: 'Sameer Shaikh', role: 'Windows infrastructure lead' },
  ],
  files: {
    '/home/vmanalyst/README.txt': README,
    '/home/vmanalyst/policy/patch-priority-policy.txt': POLICY,
    '/evidence/scanner/weekly-scan-2026-12-13.csv': SCAN_CSV,
    '/evidence/cmdb/asset-inventory.csv': INVENTORY,
    '/evidence/kev/known_exploited_vulnerabilities_excerpt.csv': KEV_CSV,
  },
  tickets: [
    {
      id: 'VM-401', level: 'Easy', from: 'Meenal Gokhale (Head of SecOps)', title: 'How many criticals?',
      body: ['The board always asks for the headline number first. How many findings in this week\'s scan are rated Critical?', 'Evidence: /evidence/scanner/weekly-scan-2026-12-13.csv'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(CRITICALS)],
        near: [{ answer: String(rows.length), says: 'That is every finding. Count only the rows whose severity column says Critical.' }] },
      hints: ['The severity is its own CSV column. Match it with the commas around it so you do not count the word somewhere else.', 'grep -c ",Critical," /evidence/scanner/weekly-scan-2026-12-13.csv'],
      solve: 'grep -c ",Critical," /evidence/scanner/weekly-scan-2026-12-13.csv',
      review: `Good: ${CRITICALS} criticals out of ${rows.length} findings. That number is useful for trends week to week, but it is not a plan: three slots cannot fix ${CRITICALS} criticals, and some criticals matter far more than others. The rest of the tickets are about choosing.`,
      report: `This week's scan: ${rows.length} findings, of which {answer} rated Critical (CVSS 9.0 or above).`,
    },
    {
      id: 'VM-402', level: 'Easy', from: 'Meenal Gokhale (Head of SecOps)', title: 'The most widespread CVE',
      body: ['Which CVE appears on the most hosts? (Each row is one finding on one host.)'],
      answer: { kind: 'text', placeholder: 'CVE-YYYY-NNNN', accept: ['CVE-2024-6387'],
        near: [{ answer: 'CVE-2021-44228', says: 'Log4Shell is the famous one, but count: it is on fewer hosts than another CVE.' }, { answer: '-', says: 'Those are findings with no CVE (configuration issues). Filter to real CVE IDs.' }] },
      hints: ['The CVE is column 4. cut -d , -f 4 prints it.', 'cut -d , -f 4 /evidence/scanner/weekly-scan-2026-12-13.csv | grep CVE | sort | uniq -c | sort -nr | head'],
      solve: 'cut -d , -f 4 /evidence/scanner/weekly-scan-2026-12-13.csv | grep CVE | sort | uniq -c | sort -nr | head -1',
      review: 'CVE-2024-6387 ("regreSSHion") is a race condition in OpenSSH\'s sshd. It is on almost every Linux box, so it looks like the biggest problem. But it is rated High (8.1), exploitation is reported to be hard and slow, it is not in CISA\'s KEV catalog, and all but one of these hosts accept SSH only from the internal admin network. Widespread is not the same as urgent: it belongs in the normal Linux update cycle, starting with the one host that exposes SSH to the internet (the partner SFTP server).',
      report: 'Most widespread: {answer} (OpenSSH regreSSHion, CVSS 8.1, not KEV-listed), scheduled for the regular Linux update cycle.',
    },
    {
      id: 'VM-403', level: 'Medium', from: 'Meenal Gokhale (Head of SecOps)', title: 'Known exploited, in our scan',
      body: ['CISA keeps a list of vulnerabilities that attackers are known to exploit in the wild (KEV). I put an excerpt in /evidence/kev/.', 'How many findings in our scan are for a CVE on that list?'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(KEV_FINDINGS)],
        near: [{ answer: String(CRITICALS), says: 'That is the number of criticals. Not every critical is known-exploited, and some known-exploited ones are only High. Match the CVE IDs against the KEV file.' }] },
      hints: ['First see which CVEs the scan contains: cut -d , -f 4 on the scan, sort -u. Then check each against the KEV file with grep.',
        'grep -E accepts a list separated by |, so you can count rows that match any KEV CVE: grep -cE "CVE-A|CVE-B|..." scan.csv',
        `grep -cE "${KEV_RE}" /evidence/scanner/weekly-scan-2026-12-13.csv`],
      solve: `grep -cE "${KEV_RE}" /evidence/scanner/weekly-scan-2026-12-13.csv`,
      review: `${KEV_FINDINGS} out of ${rows.length}. That is the short list that matters most: these are not theoretical, attackers have working exploits and use them. Notice which criticals are NOT on it: the 9.8 on the marketing web server and the 9.8 Windows IPv6 bug have higher scores than some KEV items, but no confirmed exploitation in the catalog.`,
      report: `{answer} findings match CVEs in CISA's Known Exploited Vulnerabilities catalog.`,
    },
    {
      id: 'VM-404', level: 'Medium', from: 'Meenal Gokhale (Head of SecOps)', title: 'Exploited and exposed',
      body: ['Now the worst combination: a known-exploited CVE on a host that is reachable from the internet. Which host is it? (Host name or IP as it appears in the scan.)'],
      answer: { kind: 'text', placeholder: 'host name or IP', accept: [VPN_FQDN, VPN_IP, 'vpn-gw-01'],
        near: [{ answer: 'www.indrayanipay.example', says: 'The marketing site is internet-facing with a 9.8, the highest score there. But is CVE-2023-25690 on the KEV list? Check.' }, { answer: '203.0.113.31', says: 'The marketing site is internet-facing with a 9.8. But is CVE-2023-25690 on the KEV list? Check.' }, { answer: 'win-fs-01', says: 'That host has several KEV CVEs, but it is internal only. Look at the exposure column.' }] },
      hints: ['The exposure column says internet or internal. Filter to internet first.', 'Then keep only rows whose CVE is in the KEV list (same pattern as the last ticket).',
        `grep ",internet," /evidence/scanner/weekly-scan-2026-12-13.csv | grep -E "${KEV_RE}"`],
      solve: `grep ",internet," /evidence/scanner/weekly-scan-2026-12-13.csv | grep -E "${KEV_RE}"`,
      review: `That is P1 under our policy. CVE-2023-4966, "Citrix Bleed", leaks memory from NetScaler ADC and Gateway appliances, including session tokens, which let attackers take over logged-in sessions without a password or MFA. It was used widely, including by ransomware groups, as the KEV "knownRansomwareCampaignUse: Known" flag shows. A remote-access gateway is the front door to everything else, and it is facing the internet right now.`,
      report: `P1: {answer} (vpn-gw-01, NetScaler Gateway) has CVE-2023-4966 (Citrix Bleed), listed in CISA KEV with known ransomware use, and is internet-facing.`,
    },
    {
      id: 'VM-405', level: 'Medium', from: 'Meenal Gokhale (Head of SecOps)', title: 'Who do we call?',
      body: ['P1 means we do not wait for Saturday. The scanner does not know who owns what; the asset inventory does. Who is the owner of that host? I am calling them before the board meeting.', 'Evidence: /evidence/cmdb/asset-inventory.csv'],
      answer: { kind: 'text', placeholder: 'owner name', accept: [VPN_OWNER, 'nikhil', 'nikhil.joshi@indrayanipay.example', 'nikhil.joshi'],
        near: [{ answer: 'Aditi Rao', says: 'Aditi owns the marketing website. Look up the host with the KEV finding.' }, { answer: 'Sameer Shaikh', says: 'Sameer owns the Windows servers. Look up the internet-facing host with the KEV finding.' }] },
      hints: ['The scan shows the public name and address. The inventory has a public_ip and fqdn column for internet-facing assets.', `grep ${VPN_IP} /evidence/cmdb/asset-inventory.csv`],
      solve: `grep ${VPN_IP} /evidence/cmdb/asset-inventory.csv`,
      review: 'Right. Matching scanner output to owners is half of real vulnerability management: a finding without an owner never gets fixed. With Citrix Bleed, patching alone is not enough: because stolen session tokens stay valid, the vendor and CISA guidance was to end all active sessions after upgrading, and to hunt for signs that sessions were already hijacked. Ask Nikhil to do both and to check the gateway logs.',
      report: `Owner contacted: {answer} (Network & Remote Access). Emergency change raised to patch vpn-gw-01 within 48 hours, terminate active sessions afterwards, and review gateway logs for hijacked sessions.`,
    },
    {
      id: 'VM-406', level: 'Hard', from: 'Sameer Shaikh (Windows infra)', title: 'The internal host attackers would love',
      body: ['After the VPN, which single internal host has the MOST known-exploited (KEV) findings? Ransomware crews move sideways through exactly these.'],
      answer: { kind: 'text', placeholder: 'host name', accept: ['win-fs-01'],
        near: [{ answer: 'win-print-01', says: 'It has PrintNightmare, one KEV finding. Count KEV findings per host.' }, { answer: 'app-pay-01', says: 'The payment servers have Log4Shell, one KEV finding each. Another host has more.' }] },
      hints: ['Filter the scan to KEV CVEs (as in VM-403), then count rows per host (column 2).',
        `grep -E "${KEV_RE}" /evidence/scanner/weekly-scan-2026-12-13.csv | cut -d , -f 2 | sort | uniq -c | sort -nr`],
      solve: `grep -E "${KEV_RE}" /evidence/scanner/weekly-scan-2026-12-13.csv | cut -d , -f 2 | sort | uniq -c | sort -nr | head -1`,
      review: 'win-fs-01 is a Windows Server 2008 R2 file share holding scanned KYC documents, with EternalBlue (MS17-010), BlueKeep and PrintNightmare, all used by ransomware, and an unsupported operating system. Its real fix is not a patch but a migration, so the realistic action for Saturday is containment: firewall SMB and RDP to it from everything except the few systems that need it, disable SMBv1, and set a migration date with Sameer. That also removes most of the risk while the migration is planned.',
      report: 'Highest concentration of exploited vulnerabilities internally: {answer} (EternalBlue, BlueKeep, PrintNightmare on unsupported Windows Server 2008 R2 holding KYC documents).',
    },
    {
      id: 'VM-407', level: 'Hard', from: 'Meenal Gokhale (Head of SecOps)', title: 'Pick the three for Saturday',
      body: ['The VPN is being fixed as an emergency today. The board will now ask what goes into Saturday\'s three slots. Which plan do you present?'],
      answer: { kind: 'choice', options: [
        { text: 'Highest CVSS first: the marketing site\'s Apache 9.8, the Windows IPv6 9.8 on the domain controllers and other Windows servers, and the ActiveMQ 10.0.', why: 'Raw CVSS ignores whether a flaw is being exploited and where the host sits. It leaves Log4Shell on the payment switch and the KEV-ridden file server untouched.' },
        { text: 'Log4Shell on the four payment servers and the batch server (KEV, critical, business-critical), containment of win-fs-01 (block SMB/RDP, disable SMBv1, migration date), and ActiveMQ on mq-01 (KEV; CVSS 10.0 from Apache, 9.8 from NVD). Schedule OpenSSH and the non-KEV criticals for the 30-day cycle.', right: true, why: 'It follows exploited-in-the-wild first, then exposure and business criticality, which is how CISA\'s KEV guidance and our policy rank risk. Each slot removes a vulnerability attackers are actually using.' },
        { text: 'OpenSSH regreSSHion everywhere, because it is on the most hosts and one change fixes the most findings.', why: 'It makes the finding count drop nicely on a dashboard, but it is not known-exploited here and is reachable mainly from the admin network. Counting findings is not the same as reducing risk.' },
        { text: 'Patch nothing on Saturday; wait for next month\'s full maintenance window so all servers can be done together.', why: 'Known-exploited bugs on payment systems cannot wait a month. BOD 22-01 sets two weeks as the default deadline for newer KEV entries, and these have been public for years.' },
      ] },
      hints: ['Order by: known exploited? reachable by an attacker? how important is the system? Only then the CVSS score.', 'Which option contains no KEV item at all, and which contains only KEV items?'],
      review: 'That is the risk-based approach: KEV status and exposure first, then business impact, then CVSS. FIRST\'s CVSS documentation itself says the base score measures severity, not risk, and should be combined with your own context. Write the deferred items down with owners and dates, so "not this window" does not become "never".',
      report: 'Saturday window: (1) Log4Shell on app-pay-01..04 and batch-01, (2) contain win-fs-01 (restrict SMB/RDP, disable SMBv1, migration date), (3) ActiveMQ on mq-01. Deferred with owners and dates: OpenSSH, Windows IPv6, Apache httpd, curl.',
    },
  ],
  skills: [
    { label: 'Glossary: CVE', href: '#term-cve' },
    { label: 'Glossary: CVSS', href: '#term-cvss' },
    { label: 'Glossary: vulnerability', href: '#term-vulnerability' },
    { label: 'Glossary: risk', href: '#term-risk' },
    { label: 'Glossary: exploit', href: '#term-exploit' },
  ],
  debrief: [
    'Severity is not priority. The scanner\'s highest scores and most widespread CVE were not the most urgent items; known exploitation and internet exposure were.',
    'Vulnerability management is mostly joining data: scanner output, a threat list such as CISA KEV, and the asset inventory with owners. The same grep/cut/sort skills do the join for small data, and real tools do it at scale.',
    'Some findings cannot be patched in a weekend (an unsupported OS). Containment and a dated plan with an owner are legitimate, professional answers.',
  ],
  refs: [
    { label: 'CISA Known Exploited Vulnerabilities Catalog', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog' },
    { label: 'CISA BOD 22-01: Reducing the Significant Risk of Known Exploited Vulnerabilities', url: 'https://www.cisa.gov/binding-operational-directive-22-01' },
    { label: 'CISA KEV data on GitHub (CSV/JSON)', url: 'https://github.com/cisagov/kev-data' },
    { label: 'FIRST: CVSS v3.1 User Guide (severity is not risk)', url: 'https://www.first.org/cvss/v3-1/cvss-v31-user-guide_r1.pdf' },
    { label: 'CISA: Guidance for Citrix NetScaler CVE-2023-4966 (Citrix Bleed)', url: 'https://www.cisa.gov/guidance-addressing-citrix-netscaler-adc-and-gateway-vulnerability-cve-2023-4966-citrix-bleed' },
    { label: 'RBI: Cyber Security Framework in Banks (2 June 2016)', url: 'https://rbi.org.in/Scripts/NotificationUser.aspx?Id=10435' },
  ],
}
