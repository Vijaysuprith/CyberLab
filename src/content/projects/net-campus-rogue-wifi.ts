import type { Project } from './types'

// Wireless incident at Kalpavriksha Institute of Engineering (KIE), an invented engineering college in Mysuru:
// an evil-twin access point near a hostel plus a deauthentication flood. The evidence is generated the same way
// every time (seeded), so answers never change. scripts/check_projects.ts proves each ticket can be solved in the
// lab terminal with its `solve` command.

const SSID = 'KIE-Campus'
const ROGUE = '02:1c:7a:4e:91:30'
const ROGUE_CH = 11
const ATT_DEV = '02-1C-7A-4E-91-31' // the attacker's second radio, as RADIUS writes MACs
const ACCOUNT = 'ug22ec118'
const OUI = '8c:7a:15'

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
const hms = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
const at = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s
const hex2 = () => int(0, 255).toString(16).padStart(2, '0')
const stamp = (t: number) => `2026-12-12 ${hms(t)}`

// ---------------------------------------------------------------- authorised access points
interface Ap { name: string; loc: string; ch: number; campus: string; guest: string }
const AP_DEFS: [string, string, number][] = [
  ['ADM-AP-01', 'Admin block - ground floor', 1], ['ADM-AP-02', 'Admin block - first floor', 6], ['LIB-AP-01', 'Library - reading hall', 11], ['LIB-AP-02', 'Library - stacks', 1],
  ['CSE-AP-01', 'CSE block - labs', 6], ['CSE-AP-02', 'CSE block - classrooms', 11], ['ECE-AP-01', 'ECE block - labs', 1], ['MECH-AP-01', 'Mechanical workshop', 6],
  ['CAN-AP-01', 'Canteen', 11], ['H1-AP-01', 'Hostel H1 (boys) - ground floor', 1], ['H1-AP-02', 'Hostel H1 (boys) - first floor', 6], ['H1-AP-03', 'Hostel H1 (boys) - second floor', 11],
  ['H1-AP-04', 'Hostel H1 (boys) - common room', 1], ['H2-AP-01', 'Hostel H2 (girls) - ground floor', 6], ['H2-AP-02', 'Hostel H2 (girls) - first floor', 1], ['H2-AP-03', 'Hostel H2 (girls) - second floor', 6],
]
const APS: Ap[] = AP_DEFS.map(([name, loc, ch], i) => {
  const base = `${OUI}:${pad(20 + i)}:${hex2()}`
  const last = int(1, 14) * 16
  return { name, loc, ch, campus: `${base}:${(last).toString(16).padStart(2, '0')}`, guest: `${base}:${(last + 1).toString(16).padStart(2, '0')}` }
})
const byName = (n: string) => APS.find((a) => a.name === n)!
const SPOOFED = byName('H2-AP-03').campus
const SPOOFED_2 = byName('H2-AP-02').campus

const AUTH_CSV = 'ap_name,bssid,ssid,security,channel,location\n' +
  APS.flatMap((a) => [`${a.name},${a.campus},${SSID},WPA2-Enterprise,${a.ch},${a.loc}`, `${a.name},${a.guest},KIE-Guest,OWE,${a.ch},${a.loc}`]).join('\n') + '\n'

// ---------------------------------------------------------------- WIPS air survey (what each AP's scanning radio heard)
const EXTENDER = 'a0:3e:6b:52:7d:10'
function survey(): string {
  const rows: [number, string][] = []
  const row = (t: number, sensor: string, bssid: string, ssid: string, ch: number, rssi: number, sec: string) => rows.push([t, `${stamp(t)},${sensor},${bssid},${ssid},${ch},${rssi},${sec}`])
  const hostel = APS.filter((a) => a.name.startsWith('H'))
  for (let t = at(21, 30); t <= at(23, 30); t += 900) {
    for (const s of hostel) {
      // each hostel sensor hears itself and two neighbours
      for (const n of [s, ...hostel.filter((x) => x !== s && x.name.slice(0, 2) === s.name.slice(0, 2)).slice(0, 2)]) {
        row(t + int(0, 40), s.name, n.campus, SSID, n.ch, n === s ? int(-35, -28) : int(-72, -55), 'WPA2-Enterprise')
        if (r() < 0.5) row(t + int(0, 40), s.name, n.guest, 'KIE-Guest', n.ch, n === s ? int(-36, -29) : int(-74, -58), 'OWE')
      }
      if (r() < 0.4) row(t + int(0, 40), s.name, `${pick(['5c', 'b4', 'd8'])}:${hex2()}:${hex2()}:${hex2()}:${hex2()}:${hex2()}`, pick(['Redmi Note 13', 'Hotspot-Ananya', 'AndroidAP_4471', 'Canteen-Hotspot']), pick([1, 6, 11]), int(-80, -62), 'WPA2-PSK')
    }
    // a student's range extender in H1: different SSID, different vendor
    row(t + int(0, 40), 'H1-AP-02', EXTENDER, `${SSID}_5G_Ext`, 6, int(-60, -52), 'WPA2-PSK')
    // the evil twin: same SSID, not ours, heard loudest near H2-AP-03
    if (t >= at(21, 45)) {
      row(t + int(0, 40), 'H2-AP-03', ROGUE, SSID, ROGUE_CH, int(-44, -38), 'WPA2-Enterprise')
      row(t + int(0, 40), 'H2-AP-02', ROGUE, SSID, ROGUE_CH, int(-63, -58), 'WPA2-Enterprise')
      row(t + int(0, 40), 'H2-AP-01', ROGUE, SSID, ROGUE_CH, int(-71, -66), 'WPA2-Enterprise')
      if (r() < 0.6) row(t + int(0, 40), 'H1-AP-04', ROGUE, SSID, ROGUE_CH, int(-81, -76), 'WPA2-Enterprise')
    }
  }
  return 'time,sensor,bssid,ssid,channel,rssi_dbm,security\n' + rows.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('\n') + '\n'
}

// ---------------------------------------------------------------- WIPS management frame capture
const STUDENTS = Array.from({ length: 60 }, (_, i) => ({ mac: [pick(['a4', 'f0', '8c', 'dc', '3c', '70', '48', 'b8', '5c', 'c8']), hex2(), hex2(), hex2(), hex2(), hex2()].join(':'), user: `ug2${pick([2, 3, 4, 5])}${pick(['cs', 'ec', 'me', 'cv', 'ee', 'is'])}${String(i * 7 + 11).padStart(3, '0')}`, hostel: i < 24 ? 'H2' : i < 44 ? 'H1' : 'DAY' }))
STUDENTS[5].user = ACCOUNT
const VICTIM = STUDENTS[5]
const ROGUE_CLIENTS = new Set<string>()
let ROGUE_ASSOCS = 0
function frames(): string {
  const rows: [number, string][] = []
  let seq = 100
  const f = (t: number, sensor: string, type: string, src: string, dst: string, bssid: string, ch: number, reason: string) => rows.push([t, `${stamp(t)},${sensor},${type},${src},${dst},${bssid},${ch},${reason},${(seq = (seq + int(1, 9)) % 4096)}`])
  // ordinary life: students leaving (reason 3) and APs timing out idle clients (reason 4)
  for (let t = at(21, 30); t < at(23, 30); t += int(60, 240)) {
    const s = pick(STUDENTS.filter((x) => x.hostel !== 'DAY')), ap = pick(APS.filter((a) => a.name.startsWith(s.hostel)))
    if (r() < 0.5) f(t, ap.name, 'deauth', s.mac, ap.campus, ap.campus, ap.ch, '3')
    else f(t, ap.name, 'deauth', ap.campus, s.mac, ap.campus, ap.ch, '4')
    const s2 = pick(STUDENTS.filter((x) => x.hostel !== 'DAY')), ap2 = pick(APS.filter((a) => a.name.startsWith(s2.hostel)))
    f(t + int(5, 50), ap2.name, 'assoc_req', s2.mac, ap2.campus, ap2.campus, ap2.ch, '-')
  }
  // the flood: frames forged with H2-AP-03's BSSID as the source, kicking everyone off channel 6
  for (let t = at(22, 4, 10); t < at(22, 38); t += int(6, 18)) {
    const dst = r() < 0.5 ? 'ff:ff:ff:ff:ff:ff' : pick(STUDENTS.slice(0, 24)).mac
    f(t, pick(['H2-AP-03', 'H2-AP-03', 'H2-AP-02']), 'deauth', SPOOFED, dst, SPOOFED, 6, '7')
  }
  // a shorter burst against H2-AP-02 (channel 1)
  for (let t = at(22, 20, 3); t < at(22, 26); t += int(10, 25)) f(t, 'H2-AP-02', 'deauth', SPOOFED_2, 'ff:ff:ff:ff:ff:ff', SPOOFED_2, 1, '7')
  // kicked-off clients rejoin the strongest "KIE-Campus" they hear: some pick the twin
  for (const s of STUDENTS.slice(0, 24)) {
    if (r() < 0.55 || s === VICTIM) {
      const n = int(1, 3)
      for (let k = 0; k < n; k++) { f(int(at(22, 5), at(22, 50)), 'H2-AP-03', 'assoc_req', s.mac, ROGUE, ROGUE, ROGUE_CH, '-'); ROGUE_ASSOCS++ }
      ROGUE_CLIENTS.add(s.mac)
    } else f(int(at(22, 5), at(22, 50)), 'H2-AP-03', 'assoc_req', s.mac, SPOOFED, SPOOFED, 6, '-')
  }
  return 'time,sensor,frame,src,dst,bssid,channel,reason,seq\n' + rows.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('\n') + '\n'
}

// ---------------------------------------------------------------- controller client events (real network)
function clientEvents(): string {
  const ev: [number, string][] = []
  for (let t = at(21, 30); t < at(23, 30); t += int(120, 420)) {
    const s = pick(STUDENTS.filter((x) => x.hostel !== 'DAY')), ap = pick(APS.filter((a) => a.name.startsWith(s.hostel)))
    ev.push([t, `${stamp(t)} wlc-01 CLIENT_ASSOC client=${s.mac} ap=${ap.name} ssid=${SSID} ch=${ap.ch} user=${s.user}`])
  }
  for (const s of STUDENTS.slice(0, 24)) {
    const t = int(at(22, 4, 30), at(22, 30))
    ev.push([t, `${stamp(t)} wlc-01 CLIENT_DEAUTH client=${s.mac} ap=H2-AP-03 ssid=${SSID} reason=7 note=deauth-not-sent-by-ap`])
  }
  ev.push([at(22, 6, 2), `${stamp(at(22, 6, 2))} wlc-01 WIPS_ALERT type=DEAUTH_FLOOD channel=6 spoofed_bssid=${SPOOFED} sensor=H2-AP-03`])
  ev.push([at(22, 6, 40), `${stamp(at(22, 6, 40))} wlc-01 WIPS_ALERT type=ROGUE_AP ssid=${SSID} channel=${ROGUE_CH} classification=unclassified sensor=H2-AP-03`])
  return ev.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('\n') + '\n'
}

// ---------------------------------------------------------------- FreeRADIUS log
function radius(): string {
  const ev: [number, string][] = []
  let id = 40210
  const day = (t: number) => `Sat Dec 12 ${hms(t)} 2026`
  const radMac = (m: string) => m.toUpperCase().replace(/:/g, '-')
  const ok = (t: number, user: string, mac: string) => ev.push([t, `${day(t)} : Auth: (${id++}) Login OK: [${user}] (from client wlc-01 port 0 cli ${mac})`])
  const bad = (t: number, user: string, mac: string) => ev.push([t, `${day(t)} : Auth: (${id++}) Login incorrect (mschap: MS-CHAP2-Response is incorrect): [${user}] (from client wlc-01 port 0 cli ${mac})`])
  for (let t = at(21, 30); t < at(23, 55); t += int(40, 150)) {
    const s = pick(STUDENTS)
    if (r() < 0.08) bad(t, s.user, radMac(s.mac))
    else ok(t, s.user, radMac(s.mac))
  }
  // the twin cannot reach our RADIUS server, so its victims never appear here while connected to it.
  // later, the attacker tries harvested accounts from its own laptop on the real network
  bad(at(23, 31, 4), STUDENTS[2].user, ATT_DEV)
  bad(at(23, 31, 40), STUDENTS[9].user, ATT_DEV)
  ok(at(23, 33, 12), ACCOUNT, ATT_DEV)
  ev.push([at(23, 40, 0), `${day(at(23, 40, 0))} : Info: (${id++}) Ready to process requests`])
  return ev.sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('\n') + '\n'
}

const FRAMES = frames()
const TICKET = `INCIDENT INC-5528   Opened: Sat 12 Dec 2026 22:19 IST   Priority: High
Reported by: Warden, Hostel H2 (girls)
"From about 10 pm Wi-Fi keeps dropping on the second floor. Some students say their
laptops reconnected to KIE-Campus but then asked them to 'accept a new certificate'.
Exams start Monday and everyone is online."

22:31 Network admin on call: WIPS alerts confirmed (deauth flood + rogue AP). Evidence exported.
`

const README = `KALPAVRIKSHA INSTITUTE OF ENGINEERING - CAMPUS NETWORK (read-only lab)

Night of Saturday 12 December 2026. Evidence exported from the wireless controller (wlc-01),
its WIPS sensors (every campus AP also scans the air) and the RADIUS server:

  /evidence/INC-5528.txt                    the warden's report
  /evidence/wlc/authorised_aps.csv          every BSSID the college owns (SSID KIE-Campus and KIE-Guest)
  /evidence/wlc/client_events.log           controller client events and WIPS alerts
  /evidence/wips/air_survey.csv             beacons heard by each sensor: bssid, ssid, channel, signal (rssi_dbm)
  /evidence/wips/mgmt_frames.csv            management frames captured by sensors (deauth, assoc_req)
  /evidence/radius/radius.log               FreeRADIUS authentication log for KIE-Campus (802.1X, PEAP)

KIE-Campus is WPA2-Enterprise: students log in with their university account through RADIUS.
Signal strength is in dBm: closer to 0 is stronger (-40 is much stronger than -70).
RADIUS writes MAC addresses as AA-BB-CC-DD-EE-FF; the WIPS uses aa:bb:cc:dd:ee:ff.

Type help to see the commands. Tickets are in the panel on the left.
Everything here is a training lab: the college, people, addresses and domains are invented.
`

const PLAYBOOK = `ROGUE AP / EVIL TWIN PLAYBOOK
1. Identify: same SSID, BSSID not in the authorised list.
2. Locate: which sensors hear it, and which hears it loudest. Note its channel.
3. Explain the disconnections: deauth frames, who they claim to come from, how many.
4. Scope: which clients joined the twin; which accounts may have been exposed.
5. Check the real network: any account used from an unknown device after the attack.
6. Respond: physical search with security staff, disable exposed accounts, reset passwords, fix client settings.
`

export const NET_CAMPUS_ROGUE_WIFI: Project = {
  id: 'net-campus-rogue-wifi',
  field: 'cyber',
  category: 'network',
  reportName: 'Network incident report',
  date: 'Sun Dec 13 00:41:27 IST 2026',
  where: {
    who: 'Campus and enterprise network administrators who run the wireless LAN, often with a wireless intrusion prevention system (WIPS) built into the controller; in larger organisations a SOC watches the WIPS alerts too.',
    when: 'When the WIPS raises a rogue-AP or deauthentication alert, when users report drops and strange certificate prompts, and during routine wireless surveys.',
    why: [
      'An evil twin copies the network name, so phones and laptops join it on their own. Devices that do not check the RADIUS server\'s certificate can hand their login exchange to the attacker, who may crack weak passwords offline.',
      'Deauthentication floods knock users off the real network, both as a denial of service and to push them onto the twin. Without protected management frames these frames are easy to forge.',
      'University accounts open email, results and fee portals: a stolen account is a privacy and fraud problem, and student personal data is protected under India\'s Digital Personal Data Protection Act 2023.',
      'Guidance such as NIST SP 800-153 expects organisations to monitor for rogue access points and to configure clients securely; WIPS evidence is what makes a physical search and a disciplinary process possible.',
    ],
  },
  role: 'Network Administrator',
  title: 'The twin in the girls\' hostel',
  company: 'Kalpavriksha Institute of Engineering',
  summary: 'Wi-Fi keeps dropping in a hostel and students are asked to accept a "new certificate". Use the WIPS survey, captured management frames and the RADIUS log to find the evil twin, explain the deauth flood, count the victims and spot a stolen account.',
  minutes: 50,
  premium: true,
  host: 'wlc-admin',
  user: 'netadmin',
  brief: [
    'You are the on-call network administrator at Kalpavriksha Institute of Engineering, an invented college in Mysuru with about 3,000 students and two hostels. On Saturday night, two days before exams, the warden of hostel H2 reports Wi-Fi dropping again and again, and laptops asking students to accept a new certificate.',
    'The wireless controller\'s intrusion prevention system (WIPS) has already raised two alerts. You have read-only exports of what its sensors heard, plus the RADIUS log. Each ticket unlocks the next.',
    'Your findings decide where security staff search, which accounts get reset, and what the college changes on every student device. At the end you get a network incident report built from your answers.',
  ],
  team: [
    { name: 'Dr. Raghavendra Bhat', role: 'Head, IT services' },
    { name: 'Nandini Rao', role: 'Senior network engineer' },
    { name: 'Imran Pasha', role: 'Campus security supervisor' },
  ],
  files: {
    '/home/netadmin/README.txt': README,
    '/home/netadmin/playbooks/rogue-ap.txt': PLAYBOOK,
    '/evidence/INC-5528.txt': TICKET,
    '/evidence/wlc/authorised_aps.csv': AUTH_CSV,
    '/evidence/wlc/client_events.log': clientEvents(),
    '/evidence/wips/air_survey.csv': survey(),
    '/evidence/wips/mgmt_frames.csv': FRAMES,
    '/evidence/radius/radius.log': radius(),
  },
  tickets: [
    {
      id: 'WIFI-401', level: 'Easy', from: 'Nandini Rao (senior network engineer)', title: 'Find the twin',
      body: [`Something is broadcasting our network name, ${SSID}, but it is not ours. The college's access points are listed in /evidence/wlc/authorised_aps.csv.`, 'In /evidence/wips/air_survey.csv, which BSSID broadcasts KIE-Campus but is not one of ours?'],
      answer: { kind: 'text', placeholder: 'BSSID aa:bb:cc:dd:ee:ff', accept: [ROGUE, ROGUE.replace(/:/g, '-')],
        near: [{ answer: EXTENDER, says: `That one broadcasts "${SSID}_5G_Ext": a student's range extender with a different name. Annoying, but not a twin. Look for the exact name ${SSID}.` }, { answer: SPOOFED, says: 'That BSSID is in the authorised list: it is H2-AP-03, one of ours.' }] },
      hints: [`Match the exact SSID with the commas around it, so "${SSID}_5G_Ext" does not match: grep ",${SSID}," /evidence/wips/air_survey.csv`,
        `Look at the authorised list: every BSSID we own starts with the same vendor prefix (OUI), ${OUI}.`,
        `grep ",${SSID}," /evidence/wips/air_survey.csv | grep -v "${OUI}" | head`],
      solve: `grep ",${SSID}," /evidence/wips/air_survey.csv | grep -v "${OUI}" | head -3`,
      review: `Right. ${ROGUE} sends the same SSID and even the same security type, so to a phone it looks like home. Its first byte, 02, has the "locally administered" bit set: the address was made up in software, not burned in by a vendor. That is common for software access points on laptops and travel routers. An SSID is only a name: anyone can broadcast it.`,
      report: `An evil twin with BSSID {answer} was broadcasting the campus SSID "${SSID}"; it is not in the authorised AP list.`,
    },
    {
      id: 'WIFI-402', level: 'Easy', from: 'Nandini Rao (senior network engineer)', title: 'Which channel?',
      body: ['To watch it live with a handheld scanner, I need its channel. Which channel is the twin on?'],
      answer: { kind: 'text', placeholder: 'channel number', accept: [String(ROGUE_CH), `ch${ROGUE_CH}`, `channel ${ROGUE_CH}`],
        near: [{ answer: '6', says: 'Channel 6 is where our own H2-AP-03 runs. The twin chose a different one: read its rows.' }] },
      hints: ['The channel is column 5 of the survey. cut -d , -f 5 picks it.', `grep "${ROGUE}" /evidence/wips/air_survey.csv | cut -d , -f 5 | sort | uniq -c`],
      solve: `grep "${ROGUE}" /evidence/wips/air_survey.csv | cut -d , -f 5 | sort | uniq -c`,
      review: `Channel ${ROGUE_CH}. Twins usually sit on a different channel from the real AP so they do not jam themselves, then use deauth frames to push clients off the real channel. Clients that roam look for the strongest "${SSID}" on any channel, which is why this works.`,
      report: 'The twin transmits on 2.4 GHz channel {answer}.',
    },
    {
      id: 'WIFI-403', level: 'Medium', from: 'Imran Pasha (campus security)', title: 'Where is it?',
      body: ['My team will walk the building, but I need a starting point. Which of your sensors hears the twin with the STRONGEST signal?', 'Give the sensor (AP) name.'],
      answer: { kind: 'text', placeholder: 'AP name, e.g. LIB-AP-01', accept: ['H2-AP-03'],
        near: [{ answer: 'H1-AP-04', says: 'That sensor hears it, but weakly (around -80 dBm). Stronger means closer to zero.' }, { answer: 'H2-AP-01', says: 'It hears the twin, but not the loudest. Sort by the signal column.' }, { answer: 'H2-AP-02', says: 'Close, but another sensor hears it louder. Sort by the signal column.' }] },
      hints: ['Signal is column 6 (rssi_dbm). sort -t , -k 6 -n sorts by it; the strongest (closest to 0) ends up last.',
        `grep "${ROGUE}" /evidence/wips/air_survey.csv | sort -t , -k 6 -n | tail -3`],
      solve: `grep "${ROGUE}" /evidence/wips/air_survey.csv | sort -t , -k 6 -n | tail -1`,
      review: 'H2-AP-03, hostel H2 second floor, around -40 dBm: the transmitter is probably within a room or two of that AP. Signal strength is a rough guide (walls, bodies and transmit power all change it), so security should search with a handheld scanner from there. Do not unplug or seize anything yourself: the warden and security handle the physical side, and the device is evidence.',
      report: 'Strongest signal at sensor {answer} (hostel H2, second floor): the physical search starts there.',
    },
    {
      id: 'WIFI-404', level: 'Medium', from: 'Nandini Rao (senior network engineer)', title: 'Who is sending the deauths?',
      body: ['Students keep getting disconnected. /evidence/wips/mgmt_frames.csv has the deauthentication frames the sensors captured.', 'Count deauth frames per source address. Which source sent the most?'],
      answer: { kind: 'text', placeholder: 'MAC / BSSID', accept: [SPOOFED, SPOOFED.replace(/:/g, '-')],
        near: [{ answer: ROGUE, says: 'The twin does not put its own address on the deauth frames. Count the src column of the deauth rows.' }, { answer: SPOOFED_2, says: 'That source sent a short burst too, but count them: another sent far more.' }, { answer: 'ff:ff:ff:ff:ff:ff', says: 'That is the broadcast address, a destination ("everyone"), not a source. Count column 4.' }] },
      hints: ['Keep only deauth rows: grep ",deauth," then cut -d , -f 4 for the src column.',
        `grep ",deauth," /evidence/wips/mgmt_frames.csv | cut -d , -f 4 | sort | uniq -c | sort -nr | head -3`],
      solve: 'grep ",deauth," /evidence/wips/mgmt_frames.csv | cut -d , -f 4 | sort | uniq -c | sort -nr | head -1',
      review: `The top source is ${SPOOFED}, which is our own H2-AP-03... except our AP did not send them. The controller logged "deauth-not-sent-by-ap" and every flood frame uses reason 7. Deauthentication frames are not authenticated unless protected management frames (802.11w) are in use, so anyone can forge them with any source address. Never block "the source" of a deauth flood: it is the victim's address.`,
      report: 'A deauthentication flood (reason 7) forged the source address of our own AP {answer} to disconnect hostel H2 clients from channel 6.',
    },
    {
      id: 'WIFI-405', level: 'Medium', from: 'Dr. Raghavendra Bhat (head of IT)', title: 'How many students joined the twin?',
      body: ['I need to know how many devices connected to the fake network, because each one may have exposed a login.', 'Count the DIFFERENT client devices that sent association requests to the twin\'s BSSID.'],
      answer: { kind: 'text', placeholder: 'a number', accept: [String(ROGUE_CLIENTS.size)],
        near: [{ answer: String(ROGUE_ASSOCS), says: 'That counts association requests, and some devices asked more than once. Count different client MACs.' }] },
      hints: [`Association requests are rows with ",assoc_req,". The client is the src column (4); the AP is the bssid column.`,
        `grep ",assoc_req," /evidence/wips/mgmt_frames.csv | grep "${ROGUE}" | cut -d , -f 4 | sort -u | wc -l`],
      solve: `grep ",assoc_req," /evidence/wips/mgmt_frames.csv | grep "${ROGUE}" | cut -d , -f 4 | sort -u | wc -l`,
      review: `${ROGUE_CLIENTS.size} devices tried to join the twin. Because it advertises WPA2-Enterprise, each one started an 802.1X (PEAP) login with it. A device that checks the server certificate stops there, and that is what the "accept a new certificate" prompt was: a correctly configured device asking. A device set to "do not validate", or a student who taps Accept, sends an MSCHAPv2 exchange that the attacker can try to crack offline. Treat all ${ROGUE_CLIENTS.size} as possibly exposed.`,
      report: '{answer} client devices sent association requests to the twin; each may have exposed its 802.1X login exchange.',
    },
    {
      id: 'WIFI-406', level: 'Hard', from: 'Nandini Rao (senior network engineer)', title: 'Was a stolen login used?',
      body: [`If the attacker cracked a password, they would log in to the REAL ${SSID}. Attackers often use one Wi-Fi adapter with several radios, and its addresses tend to look alike.`, 'In /evidence/radius/radius.log, which account logged in successfully from a device whose MAC starts with the same first three bytes as the twin\'s BSSID?'],
      answer: { kind: 'text', placeholder: 'username', accept: [ACCOUNT],
        near: [{ answer: STUDENTS[2].user, says: 'That account was tried from the attacker\'s device, but the login was rejected. Which one succeeded?' }, { answer: STUDENTS[9].user, says: 'That account was tried from the attacker\'s device, but the login was rejected. Which one succeeded?' }] },
      hints: [`RADIUS writes MACs in capitals with dashes. The twin's ${ROGUE} starts ${ROGUE.slice(0, 8)}, which RADIUS writes as ${ROGUE.slice(0, 8).toUpperCase().replace(/:/g, '-')}.`,
        'grep -i ignores case. Then keep only successful logins with grep "Login OK".',
        `grep -i "${ROGUE.slice(0, 8).replace(/:/g, '-')}" /evidence/radius/radius.log`],
      solve: `grep -i "${ROGUE.slice(0, 8).replace(/:/g, '-')}" /evidence/radius/radius.log | grep "Login OK"`,
      review: `At 23:33 the account ${ACCOUNT} logged in from ${ATT_DEV}, a made-up address next to the twin's, after two rejected tries with other students' accounts. The student's own laptop (${VICTIM.mac}) is in the list of devices that joined the twin. So the password was captured and cracked. Disable the account now, reset the password with the student in person, check what the account accessed, and keep the RADIUS lines as evidence. This is also the moment to brief the head of IT on whether this must be reported to CERT-In.`,
      report: 'The account "{answer}" was used at 23:33 from the attacker\'s device on the real network after joining the twin: the account is disabled pending a password reset.',
    },
    {
      id: 'WIFI-407', level: 'Hard', from: 'Dr. Raghavendra Bhat (head of IT)', title: 'What do we change on campus?',
      body: ['Security found a travel router and a laptop in a hostel room. I want this to fail next time. Which change protects students best?'],
      answer: { kind: 'choice', options: [
        { text: 'Hide the KIE-Campus SSID so attackers cannot see it to copy it.', why: 'Hidden SSIDs still appear in probe requests from every student device, so attackers learn the name anyway. It also makes clients call out for the network everywhere they go.' },
        { text: 'Allow only registered student MAC addresses on KIE-Campus.', why: 'MAC addresses are sent in the clear and are trivial to copy, and a MAC filter on our network does nothing to stop students joining the attacker\'s network.' },
        { text: `Push a managed Wi-Fi profile that validates the RADIUS server certificate and server name (no "accept" prompt), and move ${SSID} to WPA3-Enterprise, which requires protected management frames (802.11w).`, right: true, why: 'Certificate and name validation makes a device refuse the twin\'s fake RADIUS server, so no login exchange leaks. WPA3 requires PMF, so connected clients ignore forged deauth frames.' },
        { text: `Replace 802.1X with one strong WPA2 password shared with all students.`, why: 'Everyone who knows a shared key can build a perfect twin and, on WPA2-PSK, can decrypt others\' traffic if they capture the handshake. It also removes per-student accounts and audit trails.' },
      ] },
      hints: ['Two problems: forged deauth frames, and devices trusting any RADIUS server. Which option fixes both?', 'Look for the option that removes the "accept new certificate?" choice from students altogether.'],
      review: 'Correct. Server certificate validation (with the expected server name pinned in the profile) is the real defence against enterprise evil twins, and an onboarding tool or MDM profile makes it automatic so students are never asked. WPA3 makes PMF (802.11w) mandatory, which stops forged deauth and disassociation frames against connected clients; PMF does not stop an attacker from running a twin, so keep the WIPS watching. Older devices that cannot do WPA3 can stay on a WPA2 network with PMF set to "capable" during the move.',
      report: `Hardening: managed Wi-Fi profiles that validate the RADIUS server certificate and name; ${SSID} moved to WPA3-Enterprise (PMF / 802.11w required); continued WIPS monitoring.`,
    },
  ],
  skills: [
    { label: 'Find rogue devices by MAC vendor prefix (challenge)', href: '#c-cyber-mac-oui-rogue' },
    { label: 'Spot DHCP starvation on a campus LAN (challenge)', href: '#c-cyber-dhcp-starvation' },
    { label: 'Glossary: intrusion detection and prevention', href: '#term-ids-ips' },
    { label: 'Glossary: TLS', href: '#term-tls' },
  ],
  debrief: [
    'An SSID is just a name. Devices decide which network is "real" by the credentials and certificates they check, so client configuration matters as much as the access points.',
    'Management frames such as deauthentication are unauthenticated unless PMF (802.11w) is on; that is why one laptop could disconnect a whole hostel floor while pretending to be our own AP.',
    'The pieces only made sense together: survey (which twin, where), frames (how clients were pushed), RADIUS (what was stolen). Converting MAC formats between tools was the key to the last link.',
  ],
  refs: [
    { label: 'MITRE ATT&CK T1557.004: Adversary-in-the-Middle: Evil Twin', url: 'https://attack.mitre.org/techniques/T1557/004/' },
    { label: 'NIST SP 800-153: Guidelines for Securing Wireless Local Area Networks', url: 'https://csrc.nist.gov/pubs/sp/800/153/final' },
    { label: 'HPE Aruba Networking: Protected management frames (PMF)', url: 'https://arubanetworking.hpe.com/techdocs/aos/wifi-design-deploy/security/features/pmf/' },
  ],
}
