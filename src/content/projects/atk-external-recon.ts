import type { HttpResp, Project } from './types'

// Authorised external penetration test of Godavari Freight, an invented logistics company, by Nilgiri Assurance Labs,
// an invented consultancy. The "internet" is a lab range from the documentation block 203.0.113.0/24 (RFC 5737):
// nmap prints stored scans, curl stored responses, dig stored records. Nothing leaves the page.
// scripts/check_projects.ts proves every ticket can be solved with its `solve` command.

const NET = '203.0.113.16/28'
const WWW = '203.0.113.18'
const MAIL = '203.0.113.20'
const VPN = '203.0.113.21'
const OPS = '203.0.113.25'
const SHARED = '203.0.113.29' // live, inside the range, but owned by the hosting provider: excluded
const PRINT = '203.0.113.27'
const DOMAIN = 'godavarifreight.example'
const BACKUP_FILE = 'ops-portal-config.bak'
const LEAK_HOST = 'db-01.godavari.internal'

const html = (title: string, body: string) => `<!doctype html><html><head><title>${title}</title></head><body>\n${body}\n</body></html>`
const listing = (path: string, rows: [string, string, string][]) => html(`Index of ${path}`,
  `<h1>Index of ${path}</h1>\n<pre>\n<a href="../">../</a>\n${rows.map(([n, d, sz]) => `<a href="${n}">${n}</a>${' '.repeat(Math.max(1, 34 - n.length))}${d}  ${sz}`).join('\n')}\n</pre>\n<address>Apache/2.4.49 (Unix) Server at ${OPS} Port 8080</address>`)
const page = (status: number, body: string, headers: Record<string, string> = {}): HttpResp => ({ status, headers: { 'Content-Type': 'text/html', ...headers }, body })

const SCOPE = `RULES OF ENGAGEMENT - Godavari Freight external penetration test (NAL-2026-031)
Client contact:  Suresh Pillai, Head of IT, (mobile on the signed scope letter; call for any critical finding)
Tester:          you, Nilgiri Assurance Labs, test laptop on the lab uplink
Window:          Mon 14 Dec 2026, 09:30-17:30 IST

In scope:        ${NET} (Godavari Freight's public address block) and the domain ${DOMAIN}
Excluded:        ${SHARED} - shared hosting server run by the provider for many customers. Do not scan or touch it.

Allowed:         host discovery, port and version scans, browsing web content, DNS lookups,
                 reading files the servers hand to anyone who asks.
Not allowed:     denial of service or heavy brute force, logging in with any credential you find,
                 downloading customer or personal data, changing or deleting anything, phishing staff.

Critical findings (customer data exposed, working admin access, signs of a real attacker):
                 stop testing that host, call the client contact at once, then continue elsewhere.
`

const README = `NILGIRI ASSURANCE LABS - test laptop (read-only lab)

Engagement:  external penetration test for Godavari Freight (logistics, Visakhapatnam)
Date:        Monday 14 December 2026
Read first:  ~/engagement/rules-of-engagement.txt   (what you may and may not do)
Notes:       ~/engagement/methodology.txt

Lab network: the client's "public" block ${NET} and DNS for ${DOMAIN}.
Tools:       nmap, curl and dig reach only these lab hosts; they print stored results, nothing real is scanned.

Everything here is a training lab: the companies, people, addresses and domains are invented.
`

const METHOD = `EXTERNAL TEST - order of work (short version)
1. Read the scope. Write down what is excluded before you type a single command.
2. Discover live hosts, then open ports and service versions on each in-scope host.
3. Look at every web service in a browser or with curl: default pages, directory listings, robots.txt,
   old staging sites, backup files, error messages.
4. Check the domain's email security records (SPF, DMARC): spoofable domains help phishers.
5. Record evidence for each finding: the exact request, the time, and the response.
6. Rate severity, explain the business impact, and give a fix the client can act on.
`

const HOSTS_UP = `Nmap scan report for www.${DOMAIN} (${WWW})
Host is up (0.012s latency).
Nmap scan report for mail.${DOMAIN} (${MAIL})
Host is up (0.011s latency).
Nmap scan report for vpn.${DOMAIN} (${VPN})
Host is up (0.013s latency).
Nmap scan report for ${OPS}
Host is up (0.010s latency).
Nmap scan report for ${PRINT}
Host is up (0.014s latency).
Nmap scan report for shared-17.hostprovider.example (${SHARED})
Host is up (0.019s latency).
Nmap done: 16 IP addresses (6 hosts up) scanned in 2.41 seconds`

const svc = (name: string, ip: string, rows: string, extra = '') => `Nmap scan report for ${name}${name === ip ? '' : ` (${ip})`}
Host is up (0.011s latency).
Not shown: 996 filtered tcp ports (no-response)
PORT     STATE SERVICE  VERSION
${rows}${extra ? '\n' + extra : ''}
Service detection performed. Nmap done: 1 IP address (1 host up) scanned in 14.08 seconds`

const SCANS: Record<string, string> = {
  [NET]: HOSTS_UP,
  [WWW]: svc(`www.${DOMAIN}`, WWW, `80/tcp   open  http     nginx 1.26.2\n443/tcp  open  ssl/http nginx 1.26.2`),
  [MAIL]: svc(`mail.${DOMAIN}`, MAIL, `25/tcp   open  smtp     Postfix smtpd\n587/tcp  open  smtp     Postfix smtpd\n993/tcp  open  ssl/imap Dovecot imapd`),
  [VPN]: svc(`vpn.${DOMAIN}`, VPN, `443/tcp  open  ssl/http (VPN portal; vendor banner hidden)`),
  [OPS]: svc(OPS, OPS, `22/tcp   open  ssh      OpenSSH 9.6p1 Ubuntu 3ubuntu13.5 (Ubuntu Linux; protocol 2.0)\n8080/tcp open  http     Apache httpd 2.4.49 ((Unix))`, '|_http-title: Index of /'),
  [PRINT]: svc(PRINT, PRINT, `80/tcp   open  http     (printer web interface)\n9100/tcp open  jetdirect?`, '|_http-title: Print Server - Status'),
}
// typing the name instead of the address works too
SCANS[`www.${DOMAIN}`] = SCANS[WWW]
SCANS[`mail.${DOMAIN}`] = SCANS[MAIL]
SCANS[`vpn.${DOMAIN}`] = SCANS[VPN]

const BACKUP_TEXT = `# ops portal config - copied before the Nov upgrade (do not leave on server!)
[portal]
url_path      = /ops-admin/
listen        = 0.0.0.0:8080
admin_user    = opsadmin
admin_pass    = EXAMPLE-not-a-real-password
mfa           = off

[database]
host          = ${LEAK_HOST}
name          = shipments
user          = ops_ro
`

const HTTP: Record<string, HttpResp | HttpResp[]> = {
  [`http://${WWW}/`]: page(200, html('Godavari Freight - Coastal and inland logistics', '<h1>Godavari Freight</h1>\n<p>Track a shipment, book a container, careers.</p>'), { Server: 'nginx/1.26.2' }),
  [`http://www.${DOMAIN}/`]: page(200, html('Godavari Freight - Coastal and inland logistics', '<h1>Godavari Freight</h1>\n<p>Track a shipment, book a container, careers.</p>'), { Server: 'nginx/1.26.2' }),
  [`http://${WWW}/robots.txt`]: { status: 200, headers: { 'Content-Type': 'text/plain' }, body: 'User-agent: *\nDisallow: /track/api/\nDisallow: /staging-2025/\n' },
  [`http://www.${DOMAIN}/robots.txt`]: { status: 200, headers: { 'Content-Type': 'text/plain' }, body: 'User-agent: *\nDisallow: /track/api/\nDisallow: /staging-2025/\n' },
  [`http://${WWW}/staging-2025/`]: page(500, html('Server Error', `<h1>Unhandled exception (DEBUG=True)</h1>\n<pre>\nTraceback (most recent call last):\n  File "/srv/staging/app/views.py", line 88, in track\n    rows = db.query(sql, params)\nOperationalError: could not connect to server: Connection timed out\n\tIs the server running on host "${LEAK_HOST}" (10.40.3.12) and accepting\n\tTCP/IP connections on port 5432?\n</pre>\n<p>You are seeing this page because DEBUG=True in settings.</p>`), { Server: 'nginx/1.26.2' }),
  [`http://${WWW}/track/api/`]: { status: 401, headers: { 'Content-Type': 'application/json' }, body: '{"error":"api key required"}' },
  [`http://${OPS}:8080/`]: page(200, listing('/', [['assets/', '2026-03-02 11:20', '-'], ['backup/', '2026-11-18 22:41', '-'], ['docs/', '2026-06-09 16:05', '-'], ['ops-admin/', '2026-11-19 09:12', '-']]), { Server: 'Apache/2.4.49 (Unix)' }),
  [`http://${OPS}:8080/backup/`]: page(200, listing('/backup/', [['db-shipments-2026-11.sql.gz', '2026-11-18 22:40', '412M'], [BACKUP_FILE, '2026-11-18 22:41', '412'], ['nginx-old.conf', '2026-11-18 22:41', '2.1K']]), { Server: 'Apache/2.4.49 (Unix)' }),
  [`http://${OPS}:8080/backup/${BACKUP_FILE}`]: { status: 200, headers: { 'Content-Type': 'application/octet-stream', Server: 'Apache/2.4.49 (Unix)' }, body: BACKUP_TEXT },
  [`http://${OPS}:8080/backup/db-shipments-2026-11.sql.gz`]: { status: 200, headers: { 'Content-Type': 'application/gzip', 'Content-Length': '432013312', Server: 'Apache/2.4.49 (Unix)' },
    body: 'Lab note: this is a full customer database backup. The rules of engagement forbid downloading personal data, so the lab stops here.\nRecord the URL and the headers (curl -I) as your evidence, stop testing this host and call the client contact.' },
  [`http://${OPS}:8080/backup/nginx-old.conf`]: { status: 200, headers: { 'Content-Type': 'text/plain' }, body: 'server {\n  listen 80;\n  server_name ops.godavari.internal;\n  root /srv/ops;\n}\n' },
  [`http://${OPS}:8080/ops-admin/`]: page(200, html('Ops Portal - Sign in', '<form method="post" action="/ops-admin/login">\n  <input name="user"> <input name="pass" type="password">\n  <button>Sign in</button>\n</form>\n<!-- build 2026.11.19 -->'), { Server: 'Apache/2.4.49 (Unix)' }),
  [`POST http://${OPS}:8080/ops-admin/login`]: { status: 403, headers: { 'Content-Type': 'text/plain' }, body: 'Lab note: logging in with a credential you found is outside the rules of engagement for this test. Report the credential; the client confirms it.' },
  [`http://${OPS}:8080/docs/`]: page(200, listing('/docs/', [['shipping-rates-2026.pdf', '2026-06-09 16:05', '88K']])),
  [`http://${PRINT}/`]: page(200, html('Print Server - Status', '<p>Toner: 34%  Paper tray 1: OK</p>')),
}

const DNS: Record<string, string> = {
  [`www.${DOMAIN}`]: WWW,
  [`mail.${DOMAIN}`]: MAIL,
  [`vpn.${DOMAIN}`]: VPN,
  [`${DOMAIN} MX`]: `10 mail.${DOMAIN}.`,
  [`${DOMAIN} TXT`]: `"v=spf1 ip4:${MAIL} include:mailer.example ~all"\n"google-site-verification=EXAMPLEtoken123"`,
  [`_dmarc.${DOMAIN} TXT`]: `"v=DMARC1; p=none; rua=mailto:dmarc@${DOMAIN}"`,
}

export const ATK_EXTERNAL_RECON: Project = {
  id: 'atk-external-recon',
  field: 'cyber',
  category: 'attack',
  reportName: 'Penetration test report',
  date: 'Mon Dec 14 11:42:05 IST 2026',
  role: 'Junior Penetration Tester',
  title: 'External test: what does the internet see?',
  company: 'Godavari Freight',
  summary: 'An authorised external penetration test of a logistics company\'s public address block. Respect the scope, map hosts and services, and find the exposures an attacker would find first: an outdated server, an open backup folder, a debug page and a spoofable domain.',
  minutes: 50,
  premium: true,
  host: 'nal-kali-07',
  user: 'tester',
  scope: [
    `In scope: Godavari Freight's public block ${NET} and the domain ${DOMAIN}. Excluded: one shared hosting server inside that range (find it in the rules of engagement). Window: Mon 14 Dec 2026, 09:30-17:30 IST.`,
    'Allowed: host discovery, port and version scans, browsing web content, DNS lookups. Not allowed: denial of service, heavy brute force, logging in with credentials you find, downloading personal data, changing anything.',
    'Critical finding (exposed customer data, working admin access, signs of a real attacker): stop testing that host and call the client contact, Suresh Pillai, at once.',
  ],
  where: {
    who: 'Penetration testers at security consultancies (often CERT-In empanelled auditors in India), in-house red teams at banks and large companies, and bug bounty hunters working under a programme\'s published rules.',
    when: 'Once or twice a year and after big changes (new data centre, cloud move, merger), when a regulator or customer contract asks for an independent test, and before a product launch.',
    why: [
      'Attackers scan the whole IPv4 internet continuously. Forgotten servers, open folders and debug pages are found by them within days, so it is better that a tester you hired finds them first.',
      'Regulators and contracts ask for it: RBI\'s cyber security framework for banks and PCI DSS (requirement 11.4) both call for regular penetration testing of systems facing the internet.',
      'A written scope and rules of engagement are what make this legal. The same scan without the owner\'s permission can be an offence under India\'s IT Act 2000 (section 43 and 66), so testers never step outside scope.',
      'The report is the product: each finding with evidence, business impact and a fix the client can act on that week.',
    ],
  },
  brief: [
    'You joined Nilgiri Assurance Labs, a small security consultancy, three months ago. Today you run the external test for Godavari Freight, a logistics company in Visakhapatnam. They signed a scope letter for their public address block.',
    'You have a test laptop with nmap, curl and dig on the lab uplink. They only reach the lab copy of the client\'s network, and every result is stored, so nothing real is scanned. Read the rules of engagement before you type anything: one host in the range is not the client\'s.',
    'Each finding unlocks the next ticket. At the end you get a penetration test report built from your answers.',
  ],
  team: [
    { name: 'Lavanya', role: 'Lead penetration tester' },
    { name: 'Suresh Pillai', role: 'Head of IT at Godavari Freight (client contact)' },
  ],
  files: {
    '/home/tester/README.txt': README,
    '/home/tester/engagement/rules-of-engagement.txt': SCOPE,
    '/home/tester/engagement/methodology.txt': METHOD,
  },
  lab: { scan: SCANS, http: HTTP, dns: DNS },
  tickets: [
    {
      id: 'EXT-101', level: 'Easy', from: 'Lavanya (lead tester)', title: 'Read the scope before you scan',
      body: ['Rule one of this job: know what you must not touch. One live server inside the client\'s address block belongs to someone else.', 'Which IP address is excluded? Evidence: ~/engagement/rules-of-engagement.txt'],
      answer: { kind: 'text', placeholder: 'IP address', accept: [SHARED],
        near: [{ answer: NET, says: 'That is the whole in-scope range. Which single address inside it is excluded?' }, { answer: OPS, says: 'That host is in scope. Read the "Excluded" line.' }] },
      hints: ['cat the rules of engagement file and read it slowly, like a contract.', 'grep -i "excluded" ~/engagement/rules-of-engagement.txt'],
      solve: 'grep -i "excluded" /home/tester/engagement/rules-of-engagement.txt',
      review: 'Good habit. Shared hosting servers carry many other companies\' websites: scanning one means testing people who never gave permission. Put exclusions into your tool configuration (for nmap, --exclude) so a typo cannot cross the line.',
      report: `Scope confirmed: ${NET} and ${DOMAIN}; {answer} (shared hosting) excluded and not tested.`,
    },
    {
      id: 'EXT-102', level: 'Easy', from: 'Lavanya (lead tester)', title: 'How many of the client\'s hosts are alive?',
      body: [`Run host discovery on the range, leaving out the excluded host: nmap -sn --exclude ${SHARED} ${NET}`, 'How many live hosts belong to the client?'],
      answer: { kind: 'text', placeholder: 'a number', accept: ['5', 'five'],
        near: [{ answer: '6', says: 'Six would include the excluded shared server. Did you leave it out with --exclude?' }, { answer: '16', says: 'A /28 has 16 addresses, but not all are in use. How many hosts are up?' }] },
      hints: [`nmap -sn --exclude ${SHARED} ${NET} lists every client host that answered.`, `Count the "Host is up" lines: nmap -sn --exclude ${SHARED} ${NET} | grep -c "Host is up"`],
      solve: `nmap -sn --exclude ${SHARED} ${NET} | grep -c "Host is up"`,
      review: 'Five client hosts: web, mail, VPN, an unnamed server at .25 and a printer. An unnamed host with no DNS entry is always interesting: it is often something that was set up quickly and forgotten. A printer reachable from the internet is a finding on its own.',
      report: 'Host discovery: {answer} live client hosts in the range (web, mail, VPN, an unnamed server at .25 and a network printer).',
    },
    {
      id: 'EXT-103', level: 'Medium', from: 'Lavanya (lead tester)', title: 'The unnamed server',
      body: [`Scan ${OPS} for services and versions (nmap -sV).`, 'It runs a web server. Which product and version? (for example: nginx 1.2.3)'],
      answer: { kind: 'text', placeholder: 'product and version', accept: ['Apache httpd 2.4.49', 'Apache 2.4.49', 'apache/2.4.49', '2.4.49', 'httpd 2.4.49'],
        near: [{ answer: 'OpenSSH 9.6p1', says: 'That is the SSH service. Which web server answers on port 8080?' }, { answer: 'nginx 1.26.2', says: 'That is the main website on .18. Scan .25.' }] },
      hints: [`nmap -sV ${OPS}`, 'Look at the VERSION column for port 8080.'],
      solve: `nmap -sV ${OPS}`,
      review: 'Apache httpd 2.4.49 is the release with CVE-2021-41773, a path traversal flaw that was exploited in the wild within days in October 2021 and is in CISA\'s Known Exploited Vulnerabilities catalogue; the first fix in 2.4.50 was incomplete (CVE-2021-42013). We do not exploit it: the version banner plus the advisory is enough evidence, and the fix is to upgrade to a current 2.4 release. A five-year-old version also tells you nobody is patching this box.',
      report: `${OPS}:8080 runs {answer}, a release with known exploited vulnerabilities (CVE-2021-41773, CVE-2021-42013). Severity: Critical. Fix: upgrade Apache to a current release and put the host on the patch schedule.`,
    },
    {
      id: 'EXT-104', level: 'Medium', from: 'Lavanya (lead tester)', title: 'Folders anyone can read',
      body: [`The scan says the page title on ${OPS}:8080 is "Index of /". That means directory listing is on.`, 'Browse it with curl. In the backup folder, which small file holds the ops portal\'s configuration?'],
      answer: { kind: 'text', placeholder: 'file name', accept: [BACKUP_FILE, `/backup/${BACKUP_FILE}`],
        near: [{ answer: 'db-shipments-2026-11.sql.gz', says: 'That is a 412 MB database dump: do not download it. The ticket asks for the small config file.' }, { answer: 'nginx-old.conf', says: 'That is an old web server config. Which file belongs to the ops portal?' }] },
      hints: [`curl http://${OPS}:8080/ shows the top folder.`, `Then list the backup folder: curl http://${OPS}:8080/backup/`],
      solve: `curl http://${OPS}:8080/backup/`,
      review: 'Directory listing turns "nobody knows the file name" into "everyone can see the file name". Backups copied into a web root are one of the most common serious findings in external tests. Fix: switch off listing (Options -Indexes in Apache) and, more importantly, keep backups off web servers entirely.',
      report: `Directory listing is enabled on ${OPS}:8080; /backup/ exposes {answer}, an old nginx config and a 412 MB database dump.`,
    },
    {
      id: 'EXT-105', level: 'Medium', from: 'Lavanya (lead tester)', title: 'What does the backup give away?',
      body: ['Before going further you saw a 412 MB database dump in that listing. Lavanya called the client right away about it (more on that in the last ticket) and they asked you to carry on with the small text files only.', 'Read the config backup (412 bytes of text, within the rules).', 'Which internal hostname does it reveal for the database?'],
      answer: { kind: 'text', placeholder: 'host name', accept: [LEAK_HOST],
        near: [{ answer: 'opsadmin', says: 'That is the admin user name, and it goes in the report too. The ticket asks for the database host.' }, { answer: 'ops.godavari.internal', says: 'That name is in nginx-old.conf. Read the ops portal config.' }] },
      hints: [`curl http://${OPS}:8080/backup/${BACKUP_FILE}`, 'Look under [database].'],
      solve: `curl http://${OPS}:8080/backup/${BACKUP_FILE} | grep host`,
      review: 'The file also holds the portal admin user and a password, with MFA off. The rules of engagement say we do not log in with it: we report it, and the client confirms and changes it. Internal host names help an attacker plan the next step after a break-in, which is why debug pages and configs that leak them get reported too.',
      report: `The config backup reveals the admin portal path (/ops-admin/), an admin user name and password with MFA off, and the internal database host {answer}. Credential not used, per the rules of engagement. Severity: High.`,
    },
    {
      id: 'EXT-106', level: 'Medium', from: 'Lavanya (lead tester)', title: 'Staging left on the main site',
      body: [`The main website at ${WWW} looks clean. Check its robots.txt: sites often list the paths they do not want indexed, which is exactly what a tester wants to read.`, 'Open the hidden path. Which internal IP address does the error page leak?'],
      answer: { kind: 'text', placeholder: 'IP address', accept: ['10.40.3.12'],
        near: [{ answer: OPS, says: 'That is a public address. The error message names a private (10.x) address.' }] },
      hints: [`curl http://${WWW}/robots.txt`, `curl http://${WWW}/staging-2025/`],
      solve: `curl http://${WWW}/staging-2025/ | grep -oE "10\\.[0-9.]+"`,
      review: 'robots.txt is a request to search engines, not a lock: anyone can read it. The staging app runs with DEBUG on, so every error prints code paths, server names and addresses. Fix: remove the staging site from the public server (or put it behind the VPN) and never run debug mode on anything internet-facing.',
      report: `A forgotten staging app at http://${WWW}/staging-2025/ (listed in robots.txt) runs in debug mode and leaks code paths and the internal database address {answer}. Severity: Medium.`,
    },
    {
      id: 'EXT-107', level: 'Medium', from: 'Lavanya (lead tester)', title: 'Can someone send mail as them?',
      body: [`Phishers love domains with weak email policy. Check the DMARC record for ${DOMAIN}.`, 'What is the policy (the p= value)?'],
      answer: { kind: 'text', placeholder: 'policy', accept: ['none', 'p=none'],
        near: [{ answer: 'reject', says: 'That would be the strong setting. Look at the real record.' }, { answer: '~all', says: 'That is the end of the SPF record (softfail). DMARC lives at _dmarc.<domain>.' }] },
      hints: ['DMARC is a TXT record at _dmarc.<domain>.', `dig +short _dmarc.${DOMAIN} TXT`],
      solve: `dig +short _dmarc.${DOMAIN} TXT`,
      review: 'p=none means "report, but deliver anyway": mail forged with the From address of the company still reaches inboxes. Together with an SPF softfail (~all), a fake "invoice from Godavari Freight" to their customers would land easily. Fix: read the DMARC reports for a few weeks, then move to p=quarantine and then p=reject.',
      report: `${DOMAIN} has DMARC policy p={answer} and SPF ~all, so forged mail using the company domain is still delivered. Severity: Medium.`,
    },
    {
      id: 'EXT-108', level: 'Hard', from: 'Lavanya (lead tester)', title: 'The 412 MB file',
      body: ['It is 11:40. The backup folder on .25 also lists db-shipments-2026-11.sql.gz: very likely the full shipments database with customer names, phone numbers and addresses, open to the whole internet.', 'What do you do now?'],
      answer: { kind: 'choice', options: [
        { text: 'Download it to prove the data is real, then mention it in the final report next week.', why: 'Downloading personal data is explicitly not allowed, and holding it makes you part of the breach. Waiting a week leaves it open to real attackers.' },
        { text: 'Stop testing that host, record the URL, time and response headers (curl -I) as evidence, and call the client contact now so they can take the folder offline; continue with other hosts.', right: true, why: 'This is what the critical-finding clause is for: minimal evidence without touching the data, immediate notice so the exposure is closed today, and a note in the report. The client also needs to check their logs to see whether anyone else downloaded it.' },
        { text: 'Delete the file from the server so nobody else can get it.', why: 'You are not allowed to change anything, deleting destroys the client\'s evidence of who accessed it, and the server is theirs to fix.' },
        { text: 'Post about it on social media so the company is forced to act quickly.', why: 'Disclosing a client\'s live exposure publicly breaks your contract and confidentiality, and points every attacker at the file before it is fixed.' },
      ] },
      hints: ['Re-read the "Critical findings" part of the rules of engagement.', 'The right move protects the data first and keeps you inside the rules.'],
      review: 'Exactly. Suresh took the folder offline at 11:52 and his team found two downloads of the dump from an unknown address in October, so this became an incident for them, with their own reporting duties. Your report states facts: what was exposed, since when, how you found it and what to fix. That is the difference between a tester and an attacker: scope, permission and what you do the moment you find something serious.',
      report: 'Critical: a full database backup was publicly downloadable from the ops server. Testing of that host stopped and the client was called at 11:42; the folder was taken offline the same morning. Fixes: remove backups from web servers, disable directory listing, upgrade Apache, rotate the leaked admin password and turn on MFA, retire the staging site, move DMARC to reject.',
    },
  ],
  skills: [
    { label: 'Identify services from their banners (challenge)', href: '#c-cyber-banner-fingerprint' },
    { label: 'Classify scan types (challenge)', href: '#c-cyber-scan-type-classify' },
    { label: 'Plan a ping sweep (challenge)', href: '#c-cyber-ping-sweep-plan' },
    { label: 'Add the right security headers (challenge)', href: '#c-cyber-security-headers' },
    { label: 'Glossary: penetration testing', href: '#term-penetration-testing' },
  ],
  debrief: [
    'Most serious external findings are not clever exploits but forgotten things: an unpatched server, a backup in a web folder, a staging site, a weak DNS record. Careful, boring enumeration finds them.',
    'Scope and rules of engagement are part of the work, not paperwork: they decide what is legal, and the critical-finding clause decides what you do the minute you find something dangerous.',
    'Good evidence is minimal: the request, the time and the response headers prove a finding without touching anyone\'s personal data.',
  ],
  refs: [
    { label: 'NIST SP 800-115: Technical Guide to Information Security Testing and Assessment', url: 'https://csrc.nist.gov/pubs/sp/800/115/final' },
    { label: 'NVD: CVE-2021-41773 (Apache HTTP Server 2.4.49 path traversal)', url: 'https://nvd.nist.gov/vuln/detail/CVE-2021-41773' },
    { label: 'Apache HTTP Server 2.4 vulnerabilities (official list)', url: 'https://httpd.apache.org/security/vulnerabilities_24.html' },
    { label: 'Nmap reference guide', url: 'https://nmap.org/book/man.html' },
    { label: 'MITRE ATT&CK T1595: Active Scanning', url: 'https://attack.mitre.org/techniques/T1595/' },
    { label: 'RFC 9989: DMARC (2026, replaces RFC 7489; policy values none, quarantine, reject)', url: 'https://www.rfc-editor.org/rfc/rfc9989.html' },
  ],
}
