import type { Project } from './types'

// Network change review at Tulsi Bloom Diagnostics, an invented chain of diagnostic clinics in Kerala and Tamil Nadu.
// The evidence is generated the same way every time (seeded), so answers never change.
// scripts/check_projects.ts proves each ticket can be solved in the lab terminal with its `solve` command.

const LIMS = '10.10.20.15'
const APPLIANCE = '10.10.5.2'
const RDP_HOST = '10.10.30.21'
const PUBLIC_IP = '203.0.113.10'
const VENDOR = '203.0.113.40'
const BRUTE = '198.51.100.73'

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
const pad = (n: number) => String(n).padStart(2, '0')
const hms = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
const at = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s

// ---------------------------------------------------------------- iptables-save dumps
const c = (text: string) => `-m comment --comment "${text}"`
const NAT = [
  '*nat',
  ':PREROUTING ACCEPT [0:0]',
  ':INPUT ACCEPT [0:0]',
  ':OUTPUT ACCEPT [0:0]',
  ':POSTROUTING ACCEPT [0:0]',
  `-A PREROUTING -d ${PUBLIC_IP}/32 -i eth0 -p tcp -m tcp --dport 443 ${c('Patient report portal')} -j DNAT --to-destination 10.10.40.10:443`,
  `-A PREROUTING -d ${PUBLIC_IP}/32 -i eth0 -p tcp -m tcp --dport 3389 ${c('CHG-3902 vendor support')} -j DNAT --to-destination ${RDP_HOST}:3389`,
  '-A POSTROUTING -s 10.0.0.0/8 -o eth0 -j MASQUERADE',
  'COMMIT',
]
const INPUT = [
  '-A INPUT -i lo -j ACCEPT',
  '-A INPUT -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT',
  `-A INPUT -s 10.10.99.0/24 -p tcp -m tcp --dport 22 ${c('SSH from IT jump hosts')} -j ACCEPT`,
  `-A INPUT -i eth0 -p udp -m multiport --dports 500,4500 ${c('IKE for branch VPN tunnels')} -j ACCEPT`,
  '-A INPUT -i eth0 -p esp -j ACCEPT',
  '-A INPUT -s 10.0.0.0/8 -p icmp -m icmp --icmp-type 8 -m limit --limit 5/sec -j ACCEPT',
  '-A INPUT -j LOGDROP',
]
const BR = '10.32.0.0/12'
// rules that already existed yesterday, in order; null marks where today's CHG-4471 rule went in
const FORWARD_BEFORE: (string | null)[] = [
  '-A FORWARD -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT',
  '-A FORWARD -m conntrack --ctstate INVALID -j DROP',
  null,
  `-A FORWARD -s ${BR} -d 10.10.10.5/32 -p udp -m udp --dport 53 ${c('DNS for branches')} -j ACCEPT`,
  `-A FORWARD -s ${BR} -d 10.10.10.10/32 -p tcp -m multiport --dports 88,389,445,636 ${c('AD for branch PCs')} -j ACCEPT`,
  `-A FORWARD -s ${BR} -d ${LIMS}/32 -p tcp -m tcp --dport 8443 ${c('LIMS web for branches')} -j ACCEPT`,
  `-A FORWARD -s ${BR} -d 10.10.20.30/32 -p tcp -m tcp --dport 2575 ${c('HL7 results from branch analysers')} -j ACCEPT`,
  `-A FORWARD -s ${BR} -d 10.10.40.10/32 -p tcp -m tcp --dport 443 ${c('Patient report portal')} -j ACCEPT`,
  `-A FORWARD -s ${BR} -d 10.10.50.20/32 -p tcp -m multiport --dports 104,11112 ${c('PACS DICOM from branch X-ray')} -j ACCEPT`,
  `-A FORWARD -s ${BR} -d 10.10.10.25/32 -p tcp -m tcp --dport 587 ${c('SMTP relay for report emails')} -j ACCEPT`,
  `-A FORWARD -s 10.10.20.0/24 -d ${BR} -p tcp -m tcp --dport 9100 ${c('LIMS to branch label printers')} -j ACCEPT`,
  `-A FORWARD -s 10.10.99.0/24 -d 10.10.30.0/24 -p tcp -m tcp --dport 3389 ${c('RDP from IT jump hosts')} -j ACCEPT`,
  `-A FORWARD -s 10.10.99.0/24 -d ${BR} -p tcp -m multiport --dports 22,3389,5985 ${c('IT support to branches')} -j ACCEPT`,
  `-A FORWARD -s 10.10.99.0/24 -d ${APPLIANCE}/32 -p tcp -m multiport --dports 4433,8443 ${c('VPN appliance admin from IT')} -j ACCEPT`,
  `-A FORWARD -s 10.10.60.0/24 -d 10.10.70.5/32 -p tcp -m tcp --dport 8200 ${c('Backup agents to backup server')} -j ACCEPT`,
  `-A FORWARD -d 10.10.40.10/32 -i eth0 -p tcp -m tcp --dport 443 ${c('Patient report portal from internet')} -j ACCEPT`,
  `-A FORWARD -d ${RDP_HOST}/32 -i eth0 -p tcp -m tcp --dport 3389 -m conntrack --ctstate NEW -j LOG --log-prefix "RDP-IN "`,
  `-A FORWARD -d ${RDP_HOST}/32 -i eth0 -p tcp -m tcp --dport 3389 ${c('CHG-3902 vendor support')} -j ACCEPT`,
  `-A FORWARD -s 10.0.0.0/8 -o eth0 -p tcp -m multiport --dports 80,443 ${c('Web out via proxy policy')} -j ACCEPT`,
  `-A FORWARD -s 10.10.10.5/32 -o eth0 -p udp -m udp --dport 53 ${c('DNS resolver out')} -j ACCEPT`,
  '-A FORWARD -j LOGDROP',
]
const CHG4471 = `-A FORWARD -s ${BR} -p tcp -m multiport --dports 4433,8443 ${c('CHG-4471 block branch access to VPN appliance admin UI')} -j LOGDROP`
const CHG4470 = `-A FORWARD -s 10.10.20.41/32 -d 10.10.20.30/32 -p tcp -m tcp --dport 2575 ${c('CHG-4470 HL7 from new haematology analyser')} -j ACCEPT`
const CHG4468 = `-A FORWARD -s 10.10.0.0/16 -d 203.0.113.123/32 -o eth0 -p udp -m udp --dport 123 ${c('CHG-4468 NTP to new time source')} -j ACCEPT`

function save(day: string, today: boolean): string {
  const fwd: string[] = []
  for (const x of FORWARD_BEFORE) {
    if (x === null) { if (today) fwd.push(CHG4471); continue }
    fwd.push(x)
    if (today && x.includes('HL7 results from branch')) fwd.push(CHG4470)
    if (today && x.includes('DNS resolver out')) fwd.push(CHG4468)
  }
  const time = today ? 'Mon Dec 14 06:00:01 2026' : 'Sun Dec 13 06:00:01 2026'
  return [
    `# Generated by iptables-save v1.8.10 (nf_tables) on ${time}`,
    ...NAT,
    `# Completed on ${time}`,
    `# Generated by iptables-save v1.8.10 (nf_tables) on ${time}`,
    '*filter',
    ':INPUT DROP [0:0]',
    ':FORWARD DROP [0:0]',
    ':OUTPUT ACCEPT [0:0]',
    ':LOGDROP - [0:0]',
    ...INPUT,
    ...fwd,
    '-A LOGDROP -m limit --limit 20/sec -j LOG --log-prefix "FW-DROP "',
    '-A LOGDROP -j DROP',
    'COMMIT',
    `# Completed on ${time}`,
  ].join('\n') + `\n# saved by cron /etc/cron.d/fw-backup for ${day}\n`
}

// ---------------------------------------------------------------- kernel log (iptables LOG lines)
const BRANCH_PCS = ['10.33.1.21', '10.33.1.22', '10.33.1.35', '10.34.1.14', '10.34.1.19', '10.35.1.11', '10.35.1.40', '10.36.1.25', '10.36.1.26', '10.37.1.12', '10.37.1.18', '10.38.1.30']
const TUN: Record<string, string> = { '33': 'tun1', '34': 'tun2', '35': 'tun3', '36': 'tun4', '37': 'tun5', '38': 'tun6' }
let LIMS_DROPS = 0
let LIMS_OTHER = 0
const RDP_SOURCES = new Set<string>()

function kernLog(): string {
  const ev: [number, string][] = [] // seconds since Dec 13 00:00
  const up = 1196400
  const line = (t: number, prefix: string, inIf: string, outIf: string, src: string, dst: string, proto: string, spt: number, dpt: number) => {
    const day = t >= 86400 ? 'Dec 14' : 'Dec 13'
    const stamp = (up + t + r()).toFixed(6)
    const tail = proto === 'UDP' ? `PROTO=UDP SPT=${spt} DPT=${dpt} LEN=${int(40, 76)}` : `PROTO=TCP SPT=${spt} DPT=${dpt} WINDOW=${pick([64240, 65535, 29200, 1024])} RES=0x00 SYN URGP=0`
    ev.push([t, `${day} ${hms(t % 86400)} fw-core-01 kernel: [${stamp}] ${prefix}IN=${inIf} OUT=${outIf} SRC=${src} DST=${dst} LEN=${proto === 'UDP' ? int(60, 96) : 60} TTL=${int(50, 126)} ID=${int(1000, 65000)} ${proto === 'TCP' ? 'DF ' : ''}${tail}`])
  }
  const D14 = 86400
  // branch PCs trying to reach LIMS after the change (branches open at 07:30)
  for (let t = D14 + at(7, 31); t < D14 + at(10, 58); t += int(40, 110)) {
    const pc = pick(BRANCH_PCS)
    line(t, 'FW-DROP ', TUN[pc.split('.')[1]], 'eth1', pc, LIMS, 'TCP', int(49152, 65535), 8443)
    LIMS_DROPS++
  }
  // a branch engineer trying SSH to LIMS (never allowed, before and after the change)
  for (const t of [at(16, 12, 40), D14 + at(9, 2, 11), D14 + at(9, 2, 14), D14 + at(9, 2, 20)]) { line(t, 'FW-DROP ', 'tun4', 'eth1', '10.36.1.26', LIMS, 'TCP', int(49152, 65535), 22); LIMS_OTHER++ }
  // the drops CHG-4471 was meant to cause: branch PCs poking the VPN appliance admin page
  for (const t of [D14 + at(8, 14, 2), D14 + at(8, 14, 5), D14 + at(8, 14, 11), D14 + at(9, 40, 31), D14 + at(10, 21, 9)]) line(t, 'FW-DROP ', 'tun2', 'eth1', '10.34.1.19', APPLIANCE, 'TCP', int(49152, 65535), pick([8443, 4433]))
  // internet noise against our public address (INPUT chain)
  for (let t = at(0, 20); t < D14 + at(11, 0); t += int(900, 2400)) {
    line(t, 'FW-DROP ', 'eth0', '', `${pick(['192.0.2', '198.51.100', '203.0.113'])}.${int(2, 250)}`, PUBLIC_IP, 'TCP', int(1024, 65535), pick([22, 23, 445, 1433, 3306, 5900, 8080, 8443, 6379]))
  }
  // guest Wi-Fi at branches trying internal hosts
  for (let i = 0; i < 9; i++) line(int(at(9, 0), D14 + at(10, 30)), 'FW-DROP ', pick(['tun1', 'tun3', 'tun5']), 'eth1', `10.${pick([33, 35, 37])}.8.${int(20, 90)}`, pick(['10.10.10.10', '10.10.50.20']), 'TCP', int(49152, 65535), pick([445, 139, 104]))
  // the exposed RDP port: connections that the firewall let through, logged by the RDP-IN rule
  const rdp = (t: number, src: string) => { line(t, 'RDP-IN ', 'eth0', 'eth1', src, RDP_HOST, 'TCP', int(1024, 65535), 3389); RDP_SOURCES.add(src) }
  for (const t of [at(11, 2, 30), at(15, 40, 12), D14 + at(10, 5, 44)]) rdp(t, VENDOR)
  for (let i = 0, t = at(1, 12); i < 46; i++, t += int(30, 90)) rdp(t, BRUTE)
  for (let i = 0, t = D14 + at(3, 3); i < 17; i++, t += int(40, 120)) rdp(t, BRUTE)
  const scanners = ['192.0.2.14', '192.0.2.201', '198.51.100.9', '198.51.100.188', '203.0.113.66', '203.0.113.150', '192.0.2.77', '198.51.100.31']
  for (const s of scanners) for (let k = int(1, 4); k > 0; k--) rdp(int(at(0, 5), D14 + at(10, 50)), s)
  // ordinary drops before the change, for comparison: none to LIMS from branches
  return ev.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('\n') + '\n'
}

const KERN = kernLog()

// ---------------------------------------------------------------- change records
const REGISTER = `change_id,date,requested_by,summary,risk,rollback,expires,status
CHG-3815,2026-07-02,Anjali Menon,Add PACS DICOM rule for branch X-ray units,Low,remove rule,-,Closed
CHG-3870,2026-08-11,Joseph Kurian,Raise LOGDROP log limit to 20/sec,Low,restore previous ruleset,-,Closed
CHG-3902,2026-08-28,Vendor (Lumen Imaging support),Temporary RDP from internet to imaging workstation for vendor support,High,remove NAT and FORWARD rules,2026-09-30,Implemented
CHG-3931,2026-09-14,Anjali Menon,Branch VPN tunnel tun6 for Madurai,Medium,disable tunnel,-,Closed
CHG-4102,2026-10-20,Joseph Kurian,SMTP relay rule for report emails,Low,remove rule,-,Closed
CHG-4388,2026-11-30,Anjali Menon,Quarterly rule review (no changes),Low,-,-,Closed
CHG-4468,2026-12-13,Joseph Kurian,NTP to new time source 203.0.113.123,Low,remove rule,-,Implemented
CHG-4470,2026-12-13,Lab ops (Kochi),HL7 from new haematology analyser 10.10.20.41,Low,remove rule,-,Implemented
CHG-4471,2026-12-13,Joseph Kurian,Block branch access to VPN appliance admin UI (vendor advisory),Medium,not provided,-,Implemented
`

const CHG_4471 = `CHANGE REQUEST CHG-4471
Raised:      2026-12-13 18:40 IST by Joseph Kurian (network engineer, night shift)
Window:      2026-12-13 23:00-23:30 IST (emergency, approved by phone)
Device:      fw-core-01

Reason
  The VPN appliance vendor published an advisory about its web admin interface.
  Until we patch, branch networks must not reach the appliance admin UI
  (${APPLIANCE}, TCP 8443 and 4433). IT jump hosts keep access.

Implementation (as run)
  iptables -I FORWARD 3 -s ${BR} -p tcp -m multiport --dports 4433,8443 \\
      -m comment --comment "CHG-4471 block branch access to VPN appliance admin UI" -j LOGDROP
  iptables-save > /etc/iptables/rules.v4

Test plan:    none recorded
Rollback:     not provided
Peer review:  skipped (emergency)
Status:       Implemented 23:12 IST
`

const TICKET = `INCIDENT INC-20931   Priority: P1   Opened: Mon 14 Dec 2026 07:52 IST
Caller: Front desk, Madurai branch
"Since morning no branch can open the LIMS (lab results) page. The browser
just spins and then says the connection timed out. Patients are waiting for
reports. Head office staff say it works for them."

Update 08:20 (service desk): confirmed from Kochi, Thrissur and Mysuru branches too.
Update 08:35 (service desk): LIMS server is up, head office users OK. Assigned to Network.

AUDIT FINDING AF-77 (external auditor, received Fri 11 Dec 2026)
"A remote desktop service on the clinic's public address answers from any
internet source. Remote desktop must not be exposed to the internet.
Close it or restrict it, and show us the evidence."
`

const README = `TULSI BLOOM DIAGNOSTICS - NETWORK ENGINEERING (read-only lab)

Date: Monday 14 December 2026. You are reviewing the core firewall at the Kochi data centre.

Evidence under /evidence:
  /evidence/tickets/INC-20931.txt                  the outage ticket and the auditor's finding
  /evidence/fw-core-01/rules.2026-12-13.v4         iptables-save from yesterday 06:00 (before last night's changes)
  /evidence/fw-core-01/rules.2026-12-14.v4         iptables-save from today 06:00 (after them)
  /evidence/fw-core-01/kern.log                    firewall log lines (prefix FW-DROP = dropped, RDP-IN = remote desktop let in)
  /evidence/changes/register.csv                   the change register
  /evidence/changes/CHG-4471.txt                   last night's emergency change

Hosts (fw-core-01 routes between them):
  branches        10.32.0.0/12 over VPN tunnels tun1-tun6 (Kochi 10.33, Kozhikode 10.34, Thrissur 10.35,
                  Madurai 10.36, Coimbatore 10.37, Mysuru 10.38)
  lims-01         ${LIMS}     lab results system (LIMS), web UI on HTTPS
  vpn-appliance   ${APPLIANCE}      branch VPN concentrator
  imaging-ws-01   ${RDP_HOST}    imaging workstation
  IT jump hosts   10.10.99.0/24
  public address  ${PUBLIC_IP} on eth0 (internet)

iptables reads a chain from the top: the FIRST rule that matches decides. -I inserts at a position, -A appends.

Type help to see the commands. Tickets are in the panel on the left.
Everything here is a training lab: the company, people, addresses and domains are invented.
`

const CHECKLIST = `FIREWALL CHANGE REVIEW CHECKLIST
1. What changed? diff the last good ruleset against the current one.
2. Where does each new rule sit? Order matters: first match wins.
3. Is every allow as narrow as it can be (source, destination, port)? Least privilege.
4. Does anything face the internet with no source restriction? Who asked for it, and does it expire?
5. Every change needs: a window, a test plan, a peer review and a written rollback (the saved ruleset to restore).
`

export const NET_CLINIC_FIREWALL: Project = {
  id: 'net-clinic-firewall',
  field: 'cyber',
  category: 'network',
  reportName: 'Network change review',
  date: 'Mon Dec 14 11:05:40 IST 2026',
  where: {
    who: 'Network security engineers and firewall administrators in an organisation\'s own IT team, or at a managed service provider that runs firewalls for many small businesses such as clinic chains. Change advisory boards and IT auditors review their work.',
    when: 'Every time a rule changes (planned change windows and rushed emergency changes), when something stops working after a change, and during periodic rule reviews and audits.',
    why: [
      'Firewalls read rules top to bottom and the first match wins, so one misplaced rule can silently cut off a whole service, as it does here to patient reports.',
      'Rules added "temporarily" for a vendor are a classic way in: remote desktop exposed to the internet is one of the most abused entry points for ransomware.',
      'Healthcare data is personal data: India\'s Digital Personal Data Protection Act 2023 expects reasonable security safeguards, and CERT-In must be told about certain cyber incidents within 6 hours.',
      'Good change control (review, test plan, rollback) is what NIST SP 800-41 and audit frameworks such as ISO/IEC 27001 expect, and it turns a long outage into a five-minute rollback.',
    ],
  },
  role: 'Network Security Engineer',
  title: 'The rule that locked out the branches',
  company: 'Tulsi Bloom Diagnostics',
  summary: 'After a late-night firewall change, no clinic branch can open the lab results system, and an auditor has flagged remote desktop open to the internet. Diff the rulesets, find the shadowing rule, size the damage and choose a safe fix.',
  minutes: 50,
  premium: true,
  host: 'netops-01',
  user: 'netsec',
  brief: [
    'You are a network security engineer at Tulsi Bloom Diagnostics, an invented chain of diagnostic clinics with a data centre in Kochi and six branches in Kerala, Tamil Nadu and Karnataka. Branches reach the lab results system (LIMS) over VPN through one core firewall, fw-core-01, running iptables.',
    'This morning every branch lost access to LIMS. Last night an engineer made an emergency firewall change. On top of that, an external auditor reported a remote desktop port open to the whole internet. Your lead wants a change review before anyone touches the firewall again.',
    'You have read-only copies of yesterday\'s and today\'s rulesets, the firewall log, and the change records. Each ticket unlocks the next. At the end you get a network change review built from your answers.',
  ],
  team: [
    { name: 'Anjali Menon', role: 'Network lead' },
    { name: 'Joseph Kurian', role: 'Network engineer (made last night\'s change)' },
    { name: 'Farah Siddiqui', role: 'IT audit liaison' },
  ],
  files: {
    '/home/netsec/README.txt': README,
    '/home/netsec/checklists/firewall-change-review.txt': CHECKLIST,
    '/evidence/tickets/INC-20931.txt': TICKET,
    '/evidence/fw-core-01/rules.2026-12-13.v4': save('2026-12-13', false),
    '/evidence/fw-core-01/rules.2026-12-14.v4': save('2026-12-14', true),
    '/evidence/fw-core-01/kern.log': KERN,
    '/evidence/changes/register.csv': REGISTER,
    '/evidence/changes/CHG-4471.txt': CHG_4471,
  },
  tickets: [
    {
      id: 'NET-201', level: 'Easy', from: 'Anjali Menon (network lead)', title: 'What is being dropped?',
      body: [`Branches say LIMS (${LIMS}) times out. A timeout, not an error page, usually means packets are being dropped silently.`, 'Look in /evidence/fw-core-01/kern.log for dropped packets going TO the LIMS server. Which destination port are the branches trying to reach?'],
      answer: { kind: 'text', placeholder: 'port number', accept: ['8443', 'tcp/8443', '8443/tcp'],
        near: [{ answer: '443', says: 'Close, but LIMS does not use the default HTTPS port. Read the DPT= field in the drop lines.' }, { answer: '22', says: 'A few SSH attempts were dropped too, but count them: most drops are to a different port.' }] },
      hints: [`Dropped lines start with FW-DROP and show DST= (destination) and DPT= (destination port). Try: grep "DST=${LIMS}" /evidence/fw-core-01/kern.log | head`,
        'grep -o "DPT=[0-9]*" prints just the port. Then count with sort | uniq -c.',
        `grep "DST=${LIMS}" /evidence/fw-core-01/kern.log | grep -o "DPT=[0-9]*" | sort | uniq -c`],
      solve: `grep "DST=${LIMS}" /evidence/fw-core-01/kern.log | grep -o "DPT=[0-9]*" | sort | uniq -c | sort -nr | head -1`,
      review: 'Good. Each line is an iptables LOG entry: IN is the interface the packet came in on (tun1-tun6 are the branch VPN tunnels), SRC and DST the addresses, DPT the port. The SYN flag tells us these are new connection attempts that never got an answer, which is exactly what a browser timeout looks like. The firewall is the problem, not the LIMS server.',
      report: 'Branch connections to LIMS on TCP {answer} were dropped by fw-core-01 (LOGDROP, prefix FW-DROP).',
    },
    {
      id: 'NET-202', level: 'Easy', from: 'Anjali Menon (network lead)', title: 'What changed overnight?',
      body: ['The cron job saves the ruleset every morning at 06:00. Compare yesterday\'s and today\'s copies in /evidence/fw-core-01/.', 'How many new rules (lines starting with -A) appear in today\'s ruleset?'],
      answer: { kind: 'text', placeholder: 'a number', accept: ['3', 'three'],
        near: [{ answer: '1', says: 'Only one change ticket was an emergency, but more than one rule was added last night. Count every added -A line.' }, { answer: '8', says: 'You are counting every added line, including the "# Generated" and "# Completed" timestamps. Count only added lines that start with -A.' }] },
      hints: ['diff FILE1 FILE2 prints lines only in the first file with "<" and lines only in the second with ">".',
        'diff /evidence/fw-core-01/rules.2026-12-13.v4 /evidence/fw-core-01/rules.2026-12-14.v4',
        'Count the added rules: pipe the diff into grep -c "^> -A"'],
      solve: 'diff /evidence/fw-core-01/rules.2026-12-13.v4 /evidence/fw-core-01/rules.2026-12-14.v4 | grep -c "^> -A"',
      review: 'Three rules came in last night: CHG-4468 (NTP), CHG-4470 (an HL7 feed) and CHG-4471 (the emergency block). Diffing the last known-good config against the current one is the fastest way to answer "what changed?", which is the first question in any outage after a change. Keeping a dated copy of the ruleset every day is what made this possible.',
      report: 'A diff of the 13 Dec and 14 Dec rulesets shows {answer} added rules (CHG-4468, CHG-4470, CHG-4471).',
    },
    {
      id: 'NET-203', level: 'Medium', from: 'Anjali Menon (network lead)', title: 'Which rule shadows the LIMS allow?',
      body: ['The rule that allows branches to LIMS is still there. Yet the traffic is dropped. iptables stops at the first matching rule.', 'Which change ID put in the rule that matches branch-to-LIMS traffic first?'],
      answer: { kind: 'text', placeholder: 'CHG-xxxx', accept: ['CHG-4471', '4471', 'chg4471'],
        near: [{ answer: 'CHG-4470', says: 'That rule only allows one analyser to the HL7 engine. Look for a rule that matches the LIMS port from the branch range.' }, { answer: 'CHG-4468', says: 'That rule is about NTP (UDP 123). Look for a rule that matches the LIMS port.' }, { answer: 'CHG-3902', says: 'That one is a problem too (we will get to it), but it is about remote desktop, not LIMS.' }] },
      hints: ['grep -n shows line numbers, so you can see which rule comes first.',
        'Search today\'s ruleset for the LIMS port: grep -n "8443" /evidence/fw-core-01/rules.2026-12-14.v4',
        'Read the lines in order. Which FORWARD rule matches source 10.32.0.0/12 and port 8443 BEFORE the "LIMS web for branches" rule, and where does it send packets?'],
      solve: 'grep -n "8443" /evidence/fw-core-01/rules.2026-12-14.v4',
      review: 'That is rule shadowing. The emergency rule was meant to protect the VPN appliance (10.10.5.2), but it has no destination (-d), so it matches TCP 8443 from the branches to ANY host, including LIMS. Inserted with -I FORWARD 3, it sits above the LIMS allow, so the allow can never match. The fix is one missing -d. Tools such as iptables -L -v --line-numbers show packet counters per rule: an allow rule whose counter stays at zero is a hint it is being shadowed.',
      report: 'Root cause: the emergency rule {answer} has no destination address, so it matches TCP 8443 from all branches and sits above the LIMS allow rule (first match wins), shadowing it.',
    },
    {
      id: 'NET-204', level: 'Medium', from: 'Farah Siddiqui (IT audit liaison)', title: 'How big was the outage?',
      body: ['For the incident record I need a number: how many branch connection attempts to the LIMS web port were dropped this morning?', 'Count only drops to LIMS on its web port, not other ports and not other servers.'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(LIMS_DROPS)],
        near: [{ answer: String(LIMS_DROPS + LIMS_OTHER), says: 'That includes the few SSH attempts to LIMS. Count only the web port.' }, { answer: String(LIMS_DROPS + 5), says: 'That includes drops to the VPN appliance, which CHG-4471 was meant to block. Count only drops to the LIMS server.' }] },
      hints: ['grep -c counts matching lines.',
        `Filter twice: first the destination, then the port. grep "DST=${LIMS}" ... | grep -c "DPT=8443"`],
      solve: `grep "DST=${LIMS}" /evidence/fw-core-01/kern.log | grep -c "DPT=8443"`,
      review: `${LIMS_DROPS} blocked attempts over about three and a half hours, from every branch. Note that the LOGDROP chain logs at most 20 packets a second (-m limit), so under heavy load the real number can be higher than the log shows. Mention that limit in the report so nobody treats the count as exact.`,
      report: 'Impact: {answer} logged branch connection attempts to LIMS were dropped between 07:31 and 10:58 IST on 14 Dec (logging is rate-limited, so this is a minimum).',
    },
    {
      id: 'NET-205', level: 'Medium', from: 'Farah Siddiqui (IT audit liaison)', title: 'The auditor\'s finding: who is exposed?',
      body: ['Now the audit finding in /evidence/tickets/INC-20931.txt: remote desktop (TCP 3389) answers from any internet source.', 'Find the rules that expose it. Which internal host receives remote desktop connections from the internet?'],
      answer: { kind: 'text', placeholder: 'IP address', accept: [RDP_HOST],
        near: [{ answer: PUBLIC_IP, says: 'That is our public address. The NAT rule forwards it to an internal host: which one?' }, { answer: '10.10.30.0/24', says: 'That rule only allows RDP from the IT jump hosts (-s 10.10.99.0/24). Look for a 3389 rule with no -s at all.' }] },
      hints: ['grep "3389" in today\'s ruleset. Some rules are fine because they only allow a trusted source (-s ...).',
        'Look in the *nat table for a DNAT rule on eth0 (the internet side): --to-destination tells you where it goes.',
        'grep "3389" /evidence/fw-core-01/rules.2026-12-14.v4 | grep -v "\\-s "'],
      solve: 'grep "3389" /evidence/fw-core-01/rules.2026-12-14.v4 | grep -v "\\-s "',
      review: 'Right: a DNAT rule forwards our public address port 3389 to the imaging workstation, and the FORWARD rules allow it from anywhere because they have no -s. Port forwarding RDP to the internet is one of the most common ways ransomware crews get in (MITRE ATT&CK lists it under External Remote Services and Remote Desktop Protocol). Vendors should come in through the VPN with MFA, or a restricted jump host, never a raw port forward.',
      report: 'Audit finding confirmed: public TCP 3389 is forwarded (DNAT) to {answer} and allowed from any internet source.',
    },
    {
      id: 'NET-206', level: 'Medium', from: 'Anjali Menon (network lead)', title: 'Was it meant to be permanent?',
      body: ['The 3389 rules carry a change ID in their comment. Look that change up in /evidence/changes/register.csv.', 'On what date should this access have been removed? (YYYY-MM-DD)'],
      answer: { kind: 'text', placeholder: 'YYYY-MM-DD', accept: ['2026-09-30', '30-09-2026', '30/09/2026', '30 sep 2026', '30-sep-2026', '30 september 2026'],
        near: [{ answer: '2026-08-28', says: 'That is when the change was made. Which column says when it should end?' }] },
      hints: ['First get the change ID: grep "3389" on today\'s ruleset and read the comment.',
        'Then: grep "CHG-3902" /evidence/changes/register.csv and read the expires column (check the header line for the order).'],
      solve: 'grep "CHG-3902" /evidence/changes/register.csv',
      review: 'Temporary access for a vendor, due to end on 30 September, still live in December: about two and a half months of internet-facing RDP. Nothing removed it because nothing reminded anyone. Good practice: put the expiry date in the rule comment, review expired changes every week, and where possible make temporary access expire by itself (for example time-limited VPN accounts).',
      report: 'The RDP exposure came from change CHG-3902 (vendor support), which should have been removed on {answer} but was never rolled back.',
    },
    {
      id: 'NET-207', level: 'Hard', from: 'Farah Siddiqui (IT audit liaison)', title: 'Who has been knocking?',
      body: ['The firewall logs each new remote desktop connection it lets in with the prefix RDP-IN.', `Only the vendor (${VENDOR}) was supposed to use it. How many DIFFERENT internet addresses actually connected to it in this log, the vendor included?`],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(RDP_SOURCES.size)],
        near: [{ answer: String(KERN.split('\n').filter((l) => l.includes('RDP-IN')).length), says: 'That is the number of connections. The question asks for different source addresses: remove duplicates first.' }, { answer: String(RDP_SOURCES.size - 1), says: 'Close: the question asks you to include the vendor\'s address.' }] },
      hints: ['grep "RDP-IN" /evidence/fw-core-01/kern.log shows the connections. The source is in SRC=.',
        'grep -o "SRC=[0-9.]*" pulls out the sources; sort -u keeps one of each; wc -l counts lines.',
        'grep "RDP-IN" /evidence/fw-core-01/kern.log | grep -o "SRC=[0-9.]*" | sort -u | wc -l'],
      solve: 'grep "RDP-IN" /evidence/fw-core-01/kern.log | grep -o "SRC=[0-9.]*" | sort -u | wc -l',
      review: `${RDP_SOURCES.size} sources, and one of them (${BRUTE}) opened more than sixty connections over two nights: that is password guessing, not vendor support. Internet-wide scanners find an open 3389 within hours. Next step after closing it: check the imaging workstation's Windows Security log for failed and successful logons (event IDs 4625 and 4624; a successful remote desktop logon shows logon type 10) to learn whether anyone got in. If they did, this becomes an incident, not just an audit finding.`,
      report: `{answer} different internet addresses connected to the exposed RDP service; ${BRUTE} made repeated connections consistent with password guessing. The imaging workstation's logon events must be checked for compromise.`,
    },
    {
      id: 'NET-208', level: 'Hard', from: 'Anjali Menon (network lead)', title: 'What exactly do we change?',
      body: ['Branches are still down and the RDP port is still open. Joseph wants to "just flush the firewall and start clean". Pick the change you would put in front of the change board (emergency approval is available).'],
      answer: { kind: 'choice', options: [
        { text: 'Flush all rules and set the FORWARD policy to ACCEPT so everything works again, then rebuild the rules carefully over the week.', why: 'This restores LIMS but removes all protection between branches, servers and the internet at once, and it keeps RDP exposed. A fix must not create a bigger hole than the bug.' },
        { text: `Delete CHG-4471 completely and leave everything else as it is.`, why: 'LIMS comes back, but the VPN appliance admin page is exposed again to the branches (the reason for the change), and the internet-facing RDP stays open.' },
        { text: `Save the current ruleset as the rollback copy, then in one reviewed change: narrow CHG-4471 by adding -d ${APPLIANCE}/32, remove the CHG-3902 NAT and FORWARD rules, and move vendor access to the VPN with MFA. Test from one branch and keep iptables-restore of the saved file ready.`, right: true, why: 'Least privilege on both rules: the block hits only the appliance, and RDP is no longer reachable from the internet. A saved ruleset, a test and a ready rollback make the change safe to do now.' },
        { text: `Add a new ACCEPT for branches to ${LIMS} port 8443 at the bottom of the FORWARD chain.`, why: 'Rules at the bottom are read last: the CHG-4471 rule near the top still matches first, so this ACCEPT would never be reached. Order matters more than the rule itself.' },
      ] },
      hints: ['Two problems, one change: fix the shadowing rule and close RDP, while keeping what each original change was for.', 'Which option includes a rollback plan and applies least privilege?'],
      review: 'This is how a change board thinks: fix the cause precisely, keep the protection the original change wanted, and be able to undo it in seconds. iptables-save and iptables-restore make the rollback one command. Afterwards: add peer review even for emergency changes, put a test step ("can a branch still open LIMS?") in every firewall change, and set up a weekly report of rules whose change has expired.',
      report: `Recommended change: save the current ruleset for rollback; narrow CHG-4471 to destination ${APPLIANCE}; remove the CHG-3902 DNAT and FORWARD rules; give the vendor VPN access with MFA; test from one branch; roll back with iptables-restore if needed.`,
    },
  ],
  skills: [
    { label: 'Evaluate firewall rules, first match wins (challenge)', href: '#c-cyber-firewall-first-match' },
    { label: 'Find shadowed rules in an access list (challenge)', href: '#c-cyber-acl-shadowed-rules' },
    { label: 'Subnet calculator: is this IP inside that range? (challenge)', href: '#c-cyber-subnet-calc' },
    { label: 'Glossary: firewall', href: '#term-firewall' },
    { label: 'Glossary: least privilege', href: '#term-least-privilege' },
  ],
  debrief: [
    'Rule order is behaviour. A correct rule in the wrong place (or missing one field, like -d) can break a service as surely as a missing allow. When something breaks after a change, diff first.',
    'Temporary rules need an end date that something enforces. A vendor\'s "just for a week" RDP forward stayed open for months and was found by scanners long before the auditor.',
    'Change control is not paperwork: a saved ruleset, a test step and a rollback plan would have turned this morning\'s outage into a five-minute fix.',
  ],
  refs: [
    { label: 'NIST SP 800-41 Rev. 1: Guidelines on Firewalls and Firewall Policy', url: 'https://csrc.nist.gov/pubs/sp/800/41/r1/final' },
    { label: 'iptables(8) manual page', url: 'https://man7.org/linux/man-pages/man8/iptables.8.html' },
    { label: 'MITRE ATT&CK T1133: External Remote Services', url: 'https://attack.mitre.org/techniques/T1133/' },
    { label: 'MITRE ATT&CK T1021.001: Remote Desktop Protocol', url: 'https://attack.mitre.org/techniques/T1021/001/' },
  ],
}
