import type { Project } from './types'
import { sha256, bytesOf } from '../../lib/shell'

// Insider case at Sarvada Pharma R&D, an invented drug-development company in Pune. A scientist who has resigned is
// suspected of copying formulation documents. The evidence is generated the same way every time (seeded), so answers
// never change. scripts/check_projects.ts proves each ticket can be solved in the lab terminal with its `solve` command.

const CASE = '/cases/SRV-2026-031'
const EX = `${CASE}/exports`
const USER = 'kbhide'
const SERIAL = '0701432A9F3B11C4' // the personal stick (not company-issued)
const VSN = '6A1C-2F09' // its volume serial number, as recorded in LNK files
const CO_SERIAL = '5A11C09E7720' // the company-issued encrypted stick
const CO_VSN = '3C1D-88A0'
const CO2_SERIAL = '5A11C09E8814' // a team spare, also approved
const READER = '7&2f4c1a9b&0&000000' // built-in card reader: Windows-generated ID, not a real serial
const CLOUD = 'www.cloudnest.example'

function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const r = rng(20261203)
const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)]
const int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1))
const pad = (n: number) => String(n).padStart(2, '0')
const hms = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
const at = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s
const ms = () => String(int(0, 999)).padStart(3, '0')

// ---------------------------------------------------------------- setupapi.dev.log (local time, IST)
function setupapi(): string {
  const out: string[] = []
  const section = (day: string, t: number, title: string, extra: string[] = []) => {
    out.push(`>>>  [${title}]`, `>>>  Section start ${day} ${hms(t)}.${ms()}`)
    out.push(...extra.map((x) => `     ${x}`))
    out.push(`<<<  Section end ${day} ${hms(t + int(1, 4))}.${ms()}`, '<<<  [Exit status: SUCCESS]', '')
  }
  const usbstor = (ven: string, prod: string, ser: string) => `USBSTOR\\Disk&Ven_${ven}&Prod_${prod}&Rev_1.00\\${ser}`
  const disk = (day: string, t: number, ven: string, prod: string, ser: string) => {
    section(day, t, `Device Install (Hardware initiated) - ${usbstor(ven, prod, ser)}`, [
      `dvi: {Build Driver List} ${hms(t)}.${ms()}`, 'dvi:      Searching for hardware ID(s):', `dvi:           USBSTOR\\Disk${ven}${prod}1.00`, 'dvi:           GenDisk',
      'dvi: Selected Driver:', 'dvi:      Description - [Disk drive]', 'dvi:      InfFile     - [C:\\Windows\\INF\\disk.inf]', `dvi: {Build Driver List - exit(0x00000000)} ${hms(t + 1)}.${ms()}`])
    section(day, t + 2, `Device Install (Hardware initiated) - SWD\\WPDBUSENUM\\_??_USBSTOR#Disk&Ven_${ven}&Prod_${prod}&Rev_1.00#${ser}#{53f56307-b6bf-11d0-94f2-00a0c91efb8b}`, [
      'dvi: Selected Driver:', 'dvi:      Description - [Generic volume]', 'dvi:      InfFile     - [C:\\Windows\\INF\\wpdfs.inf]'])
  }
  out.push('[Device Install Log]', '     OS Version = 10.0.22631', '     Service Pack = 0.0', '     Suite = 0x0100', '     ProductType = 1', '     Architecture = amd64', '')
  out.push('[BeginLog]', '')
  section('2026/02/14', at(11, 20, 4), 'Device Install (Hardware initiated) - USB\\VID_1B2C&PID_6021\\5&1f0a33c&0&4', ['dvi: Selected Driver:', 'dvi:      Description - [USB Composite Device]'])
  disk('2026/02/14', at(11, 20, 9), 'Generic', 'SD_Card_Reader', READER)
  section('2026/02/14', at(11, 22, 40), 'Device Install (Hardware initiated) - USB\\VID_2A7E&PID_0C11\\6&3a1b9e2&0&2', ['dvi: Selected Driver:', 'dvi:      Description - [USB Video Device]'])
  disk('2026/03/10', at(10, 2, 51), 'Vaultek', 'SecureKey_16', CO_SERIAL)
  section('2026/05/06', at(14, 11, 30), 'Device Install (Hardware initiated) - USB\\VID_3D11&PID_1007\\NB0X2391', ['dvi: Selected Driver:', 'dvi:      Description - [USB Input Device]'])
  disk('2026/07/22', at(16, 45, 12), 'Vaultek', 'SecureKey_16', CO2_SERIAL)
  section('2026/09/15', at(9, 58, 2), 'Device Install (Hardware initiated) - USB\\VID_4E21&PID_2210\\PRN00A5531', ['dvi: Selected Driver:', 'dvi:      Description - [USB Printing Support]'])
  disk('2026/11/18', at(19, 42, 18), 'Kingsmrk', 'DataVault_64', `${SERIAL}&0`)
  section('2026/11/23', at(12, 4, 9), 'Device Install (Hardware initiated) - USB\\VID_3D11&PID_1009\\MS7Q11820', ['dvi: Selected Driver:', 'dvi:      Description - [HID-compliant mouse]'])
  return out.join('\n') + '\n'
}

// ---------------------------------------------------------------- usb_devices.csv (parsed from SYSTEM and NTUSER.DAT)
const USB_CSV = [
  'DeviceClass,VendorProduct,SerialNumber,FriendlyName,DriveLetter,VolumeSerial,VolumeName,LastArrival,LastRemoval',
  `USBSTOR,Generic SD_Card_Reader,${READER},Generic SD Card Reader USB Device,D:,,,2026-11-30 09:12:44,2026-11-30 17:02:10`,
  `USBSTOR,Vaultek SecureKey_16,${CO_SERIAL},Vaultek SecureKey 16 USB Device,E:,${CO_VSN},SARVADA_SK,2026-11-12 11:40:02,2026-11-12 12:15:37`,
  `USBSTOR,Vaultek SecureKey_16,${CO2_SERIAL},Vaultek SecureKey 16 USB Device,F:,7E02-11B4,SARVADA_SK2,2026-07-22 16:45:12,2026-07-22 17:30:55`,
  `USBSTOR,Kingsmrk DataVault_64,${SERIAL},Kingsmrk DataVault 64 USB Device,E:,${VSN},DATAVAULT,2026-11-21 20:05:33,2026-11-21 21:48:10`,
].join('\n') + '\n'

const APPROVED = [
  'asset_tag,device,serial,issued_to,notes',
  `SRV-USB-0112,Vaultek SecureKey 16 (hardware-encrypted),${CO_SERIAL},kbhide,issued 2026-03-10 for stability-study transfers`,
  `SRV-USB-0187,Vaultek SecureKey 16 (hardware-encrypted),${CO2_SERIAL},formulation team spare,signed out 2026-07-22 by kbhide; returned 2026-07-23`,
  `SRV-LT-0417-CR,Built-in SD card reader of laptop LT-0417,${READER},(part of the laptop),internal device; Windows-generated ID because it reports no serial`,
].join('\n') + '\n'

// ---------------------------------------------------------------- lnk_files.csv (LECmd-style, Recent folder)
function lnkCsv(): string {
  const rows: [string, string][] = []
  const recent = `C:\\Users\\${USER}\\AppData\\Roaming\\Microsoft\\Windows\\Recent`
  const sizes: Record<string, number> = {}
  const add = (day: string, t: number, path: string, type: string, vsn: string, label: string, size: number) => {
    const name = path.split('\\').pop()!
    size = sizes[path] ??= size
    const ts = `${day} ${hms(t)}`
    rows.push([ts, `${recent}\\${name}.lnk,${ts},${ts},${type},${vsn},${label},${path},${size}`])
  }
  const share = ['R:\\Formulation\\SRX-114\\SRX-114_Formulation_Master_CONFIDENTIAL.xlsx', 'R:\\Formulation\\SRX-114\\SRX-114_Stability_Data_CONFIDENTIAL.xlsx', 'R:\\Process\\SRX-209\\SRX-209_Process_Route_CONFIDENTIAL.docx',
    'R:\\QA\\QA_SOP_Deviation_Handling_v3.docx', 'R:\\Formulation\\Lab_Notebook_Index_2026.xlsx', 'R:\\Formulation\\SRX-114\\Excipient_Supplier_List.xlsx']
  const local = [`C:\\Users\\${USER}\\Documents\\Weekly_Update_Formulation.pptx`, `C:\\Users\\${USER}\\Downloads\\Conference_Agenda_Hyd.pdf`, `C:\\Users\\${USER}\\Documents\\Leave_Plan_2026.xlsx`,
    `C:\\Users\\${USER}\\Downloads\\Reimbursement_Form.pdf`, `C:\\Users\\${USER}\\Documents\\Training_GMP_Refresher.pdf`, `C:\\Users\\${USER}\\Desktop\\Dissolution_curves_draft.xlsx`]
  const days = ['2026-10-05', '2026-10-12', '2026-10-19', '2026-10-27', '2026-11-03', '2026-11-09', '2026-11-12', '2026-11-16', '2026-11-19', '2026-11-24', '2026-11-27']
  for (let i = 0; i < 46; i++) {
    const day = pick(days), t = at(int(9, 18), int(0, 59), int(0, 59))
    if (r() < 0.5) add(day, t, pick(share), 'Network', 'A71F-0C23', 'RnD', int(40000, 900000))
    else add(day, t, pick(local), 'Fixed', '8E4B-12D7', 'OS', int(30000, 2400000))
  }
  // the company encrypted stick, used properly for a stability-study transfer (also mounted as E:)
  add('2026-10-05', at(15, 2, 11), 'E:\\Transfer\\SRX-114_Formulation_Master_CONFIDENTIAL.xlsx', 'Removable', CO_VSN, 'SARVADA_SK', 412880)
  add('2026-10-05', at(15, 4, 40), 'E:\\Transfer\\Stability_Pull_Schedule_Q4.xlsx', 'Removable', CO_VSN, 'SARVADA_SK', 61220)
  add('2026-11-12', at(11, 52, 3), 'E:\\Transfer\\Team_Offsite_Photos.zip', 'Removable', CO_VSN, 'SARVADA_SK', 18400211)
  // the personal stick
  add('2026-11-21', at(20, 14, 52), 'E:\\Backup\\SRX-114_Formulation_Master_CONFIDENTIAL.xlsx', 'Removable', VSN, 'DATAVAULT', 412880)
  add('2026-11-21', at(20, 19, 7), 'E:\\Backup\\SRX-114_Stability_Data_CONFIDENTIAL.xlsx', 'Removable', VSN, 'DATAVAULT', 1033412)
  add('2026-11-21', at(20, 26, 30), 'E:\\Backup\\SRX-209_Process_Route_CONFIDENTIAL.docx', 'Removable', VSN, 'DATAVAULT', 288104)
  add('2026-11-21', at(20, 31, 2), 'E:\\Backup\\Batch_Record_Template.docx', 'Removable', VSN, 'DATAVAULT', 90112)
  add('2026-11-21', at(21, 40, 45), 'E:\\Personal\\CV_KBhide_2026.pdf', 'Removable', VSN, 'DATAVAULT', 142300)
  rows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
  return 'SourceFile,SourceCreated,SourceModified,DriveType,VolumeSerialNumber,VolumeLabel,LocalPath,FileSize\n' + rows.map((x) => x[1]).join('\n') + '\n'
}

// ---------------------------------------------------------------- browser_history.csv (IST)
function browserCsv(): string {
  const rows: [string, string][] = []
  const add = (day: string, t: number, url: string, title: string, n = 1) => rows.push([`${day} ${hms(t)}`, `${day} ${hms(t)},${url},${title},${n}`])
  const sites: [string, string][] = [
    ['https://intranet.sarvada.internal/home', 'Sarvada Intranet'], ['https://lims.sarvada.internal/samples/search', 'LIMS - Sample search'],
    ['https://mail.sarvada.internal/owa/', 'Mail - Outlook Web'], ['https://news.example/business', 'Business news'], ['https://pubchem-mirror.example/compound/ibuprofen', 'Compound summary'],
    ['https://maps.example/route?to=Hinjewadi', 'Maps'], ['https://weather.example/pune', 'Pune weather'], ['https://train-tickets.example/booking', 'Rail booking'],
    ['https://hr.sarvada.internal/leave', 'HR portal - Leave'], ['https://share.sarvada.internal/sites/RnD', 'RnD team site'], ['https://journals.example/pharm-sci/latest', 'Journal of Pharma Sciences - Latest'],
  ]
  const days = ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27']
  for (let i = 0; i < 150; i++) { const [u, ti] = pick(sites); add(pick(days), at(int(9, 22), int(0, 59), int(0, 59)), u, ti, int(1, 40)) }
  // a sanctioned company upload (decoy)
  add('2026-11-24', at(16, 2, 19), 'https://share.sarvada.internal/sites/RnD/upload?folder=SRX-114', 'Upload - RnD team site', 3)
  add('2026-11-24', at(16, 3, 1), 'https://share.sarvada.internal/sites/RnD/upload/complete?files=1', 'Upload complete - RnD team site', 1)
  // personal cloud storage
  add('2026-11-26', at(20, 58, 40), `https://${CLOUD}/login`, 'Sign in - CloudNest', 2)
  add('2026-11-26', at(20, 59, 12), `https://${CLOUD}/drive/my-files`, 'My files - CloudNest', 4)
  add('2026-11-26', at(21, 5, 30), `https://${CLOUD}/drive/upload`, 'Uploading 3 files - CloudNest', 1)
  add('2026-11-26', at(21, 6, 2), `https://${CLOUD}/drive/upload/complete?files=3`, 'Upload complete - CloudNest', 1)
  add('2026-11-26', at(21, 7, 15), `https://${CLOUD}/drive/my-files/Backup`, 'Backup - CloudNest', 1)
  rows.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
  return 'visit_time_ist,url,title,visit_count\n' + rows.map((x) => x[1]).join('\n') + '\n'
}

// ---------------------------------------------------------------- dlp_events.log (endpoint DLP agent, audit mode)
function dlpLog(): string {
  const ev: [string, string][] = []
  const add = (day: string, t: number, msg: string) => ev.push([`${day} ${hms(t)}`, `${day}T${hms(t)}+05:30 LT-0417 dlp-agent[2212]: ${msg}`])
  const users = ['kbhide', 'kbhide', 'kbhide', 'svc_backup']
  const days = ['2026-11-16', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27']
  for (let i = 0; i < 34; i++) {
    const day = pick(days), t = at(int(9, 19), int(0, 59), int(0, 59))
    add(day, t, pick([
      `policy=PII-Email action=ALLOW user=${pick(users)} channel=email dest=@sarvada.internal match=none`,
      `policy=CONF-Print action=ALLOW-AUDIT user=kbhide channel=print dest=PRN-RnD-2F file=Weekly_Update_Formulation.pptx label=INTERNAL`,
      `policy=CONF-Share action=ALLOW user=kbhide channel=web dest=share.sarvada.internal file=Lab_Notebook_Index_2026.xlsx label=INTERNAL`,
      'policy=Agent-Health action=INFO user=SYSTEM msg="policy bundle 2026.11.2 loaded"',
    ]))
  }
  add('2026-11-21', at(20, 9, 41), 'policy=CONF-Removable action=ALLOW-AUDIT user=kbhide channel=removable dest=E: device="Kingsmrk DataVault 64" encrypted=no file=SRX-114_Formulation_Master_CONFIDENTIAL.xlsx label=CONFIDENTIAL')
  add('2026-11-21', at(20, 9, 44), 'policy=CONF-Removable action=ALLOW-AUDIT user=kbhide channel=removable dest=E: device="Kingsmrk DataVault 64" encrypted=no file=SRX-114_Stability_Data_CONFIDENTIAL.xlsx label=CONFIDENTIAL')
  add('2026-11-21', at(20, 9, 47), 'policy=CONF-Removable action=ALLOW-AUDIT user=kbhide channel=removable dest=E: device="Kingsmrk DataVault 64" encrypted=no file=SRX-209_Process_Route_CONFIDENTIAL.docx label=CONFIDENTIAL')
  add('2026-11-26', at(21, 5, 41), `policy=CONF-Cloud action=ALLOW-AUDIT user=kbhide channel=web dest=${CLOUD} category="Personal cloud storage" file=SRX-114_Formulation_Master_CONFIDENTIAL.xlsx label=CONFIDENTIAL`)
  add('2026-11-26', at(21, 5, 50), `policy=CONF-Cloud action=ALLOW-AUDIT user=kbhide channel=web dest=${CLOUD} category="Personal cloud storage" file=SRX-114_Stability_Data_CONFIDENTIAL.xlsx label=CONFIDENTIAL`)
  add('2026-11-26', at(21, 5, 58), `policy=CONF-Cloud action=ALLOW-AUDIT user=kbhide channel=web dest=${CLOUD} category="Personal cloud storage" file=SRX-209_Process_Route_CONFIDENTIAL.docx label=CONFIDENTIAL`)
  add('2026-11-27', at(9, 30, 2), 'policy=CONF-Cloud action=ALERT-RAISED user=kbhide msg="3 CONFIDENTIAL files to personal cloud storage in 24h; ticket DLP-8841 sent to security@sarvada.internal"')
  ev.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
  return ev.map((x) => x[1]).join('\n') + '\n'
}

// ---------------------------------------------------------------- jumplists.csv: the copy a colleague re-saved after sorting
const JUMP_ROWS: string[] = []
function jumplists(sorted: boolean): string {
  const apps = ['Microsoft Excel', 'Microsoft Word', 'Microsoft PowerPoint', 'Adobe Acrobat', 'File Explorer']
  const rows = JUMP_ROWS
  if (!rows.length) for (let i = 0; i < 28; i++) rows.push(`${pick(apps)},2026-11-${pad(int(2, 27))} ${hms(at(int(9, 21), int(0, 59), int(0, 59)))},${pick(['R:\\Formulation', 'C:\\Users\\kbhide\\Documents', 'R:\\QA', 'C:\\Users\\kbhide\\Downloads'])}`)
  const body = sorted ? [...rows].sort() : rows
  return 'AppName,LastUsed,Folder\n' + body.join('\n') + '\n'
}

const HR_NOTE = `SARVADA PHARMA R&D - HUMAN RESOURCES (shared with Legal and Security on a need-to-know basis)
Ref: HR/ER/2026/112

Employee:        Dr. Kunal Bhide, Senior Scientist, Formulation (employee account: kbhide)
Laptop:          LT-0417 (company asset)
Resignation:     letter received by HR on 2026-11-25 (Wed) at 10:30 IST
Notice period:   30 days; last working day 2026-12-24
Joining:         a pharmaceutical company (name withheld by the employee); no restriction applies by itself

2026-11-27 11:05  Security (Anjali Rao) informed HR of DLP alert DLP-8841.
2026-11-27 15:40  Legal (Farah Siddiqui) approved a forensic review of LT-0417 under the IT Acceptable Use Policy s.7
                  (company devices may be examined; employees are told this at joining).
2026-11-30 16:50  Laptop handed over by the employee at the routine asset check, powered off. Employee not told of the review.

Reminder: the review establishes facts about the laptop. Conclusions about conduct are for the disciplinary
process and, if needed, a court. Do not discuss the case with the employee's team.
`

const files0: Record<string, string> = {
  [`${EX}/setupapi.dev.log`]: setupapi(),
  [`${EX}/usb_devices.csv`]: USB_CSV,
  [`${EX}/lnk_files.csv`]: lnkCsv(),
  [`${EX}/browser_history.csv`]: browserCsv(),
  [`${EX}/jumplists.csv`]: jumplists(true),
  [`${CASE}/dlp/dlp_events.log`]: dlpLog(),
}
const JUMP_ORIGINAL = jumplists(false)
const hashOf = (s: string) => sha256(bytesOf(s))
const IMAGE_HASH = hashOf('LT-0417 image stand-in')
const exportHash = (name: string) => (name === 'jumplists.csv' ? hashOf(JUMP_ORIGINAL) : hashOf(files0[`${EX}/${name}`]))
const EXPORTS = ['setupapi.dev.log', 'usb_devices.csv', 'lnk_files.csv', 'browser_history.csv', 'jumplists.csv']

const ACQ_LOG = `CHAIN OF CUSTODY AND ACQUISITION LOG - case SRV-2026-031 (Sarvada Pharma R&D, Security / DFIR)

ITEM E01  Laptop LT-0417, "Arka Book 14", serial ARK14-77Q2K9, with charger. Sealed in evidence bag SB-20431.
  2026-11-30 16:50  Received from HR (Neha Joshi) at the asset desk, powered off. Bag sealed.       Anjali Rao
  2026-11-30 17:20  Placed in evidence locker L-2. Seal intact.                                        Anjali Rao
  2026-12-01 10:05  Removed from L-2 for imaging. Seal SB-20431 intact, photographed.                   Rohan Kulkarni
  2026-12-01 10:15  Internal NVMe SSD removed and connected through a hardware write blocker.          Rohan Kulkarni
  2026-12-01 10:16  Full disk image LT-0417.E01 started (E01 format, 512 GB).                          Rohan Kulkarni
  2026-12-01 12:58  Acquisition hash  SHA-256 ${IMAGE_HASH}
  2026-12-01 13:31  Verification hash SHA-256 ${IMAGE_HASH}  (match)
  2026-12-01 13:40  SSD refitted, laptop resealed in bag SB-20447, returned to L-2.                     Rohan Kulkarni

ITEM E01-X  Artefacts exported from the verified image (read-only mount), 2026-12-02 11:20, Rohan Kulkarni.
  Files are in ${EX}/. Hash each one before use and compare with this list.
${EXPORTS.map((n) => `  ${exportHash(n)}  ${n}`).join('\n')}

ITEM E02  DLP agent events for LT-0417, exported from the DLP console 2026-11-27 16:02 by Anjali Rao (${CASE}/dlp/).

All times IST (UTC+05:30). Every person who handles an item signs a line here.
`

const README = `SARVADA PHARMA R&D - SECURITY / DFIR - analyst workstation (read-only lab)

Case SRV-2026-031: a review of laptop LT-0417 after a data-loss-prevention (DLP) alert.
You work on exports taken from a verified forensic image. Never on the laptop itself.

  ${CASE}/acquisition_log.txt        chain of custody and SHA-256 hashes (start here)
  ${EX}/setupapi.dev.log              Windows device installation log (first time a device is set up; local time)
  ${EX}/usb_devices.csv               USB storage history parsed from the SYSTEM and NTUSER.DAT registry hives
  ${EX}/lnk_files.csv                 shortcut (LNK) files from the Recent folder: what was opened, from which volume
  ${EX}/browser_history.csv           browser history (times converted to IST)
  ${EX}/jumplists.csv                 jump list summary
  ${CASE}/dlp/dlp_events.log          DLP agent events
  ${CASE}/it/approved_usb_devices.csv USB devices issued by IT
  ${CASE}/hr/hr_note.txt              HR facts (resignation date etc.)

Hosts: LT-0417 = the laptop under review (user kbhide). Internal sites end in .sarvada.internal.

Type help to see the commands. Tickets are in the panel on the left.
Everything here is a training lab: the company, people, devices, addresses and domains are invented.
`

const CHECKLIST = `EVIDENCE HANDLING CHECKLIST (DFIR team)
1. Before you open any evidence file, hash it and compare with the acquisition log. A mismatch means: stop, do not use it, note it, re-export from the verified image.
2. Work only on copies. The original laptop stays sealed in the locker.
3. Write down every command you run and what it showed (your notes become part of the case file).
4. Report facts, with the artefact that proves each one. "The device with serial X was first connected at T" is a fact. "He stole the formula" is a conclusion for HR, Legal or a court.
5. Keep the case need-to-know: Security, HR (Neha), Legal (Farah). Nobody talks to the employee about it.
`

export const DFIR_INSIDER_USB: Project = {
  id: 'dfir-insider-usb',
  field: 'cyber',
  category: 'forensics',
  reportName: 'Forensic case report',
  date: 'Thu Dec  3 14:20:11 IST 2026',
  where: {
    who: 'DFIR (digital forensics and incident response) analysts in a company\'s own security team, or examiners from a forensics consultancy hired by Legal. They work alongside HR and Legal, never alone.',
    when: 'When an alert (DLP, unusual downloads) or a tip suggests an employee, often one who is leaving, took confidential data. The review starts only after Legal approves it under company policy.',
    why: [
      'Formulas, process routes and source code are a company\'s most valuable secrets; finding out quickly what left, how and when decides whether Legal can act (for example, ask for the data back or seek a court order).',
      'The findings may end up in a disciplinary hearing or a court. In India, an electronic record offered as evidence needs a certificate under Section 63 of the Bharatiya Sakshya Adhiniyam, 2023, which includes the hash value of the record, so unbroken chain of custody and hash verification are not optional.',
      'Insider cases are about a real person\'s job and reputation. A fair, fact-only report protects an innocent employee as much as it protects the company, and an overreaching one can expose the company to legal claims.',
      'The same artefacts (USB history, LNK files, browser history) show how data leaves in general, so the lessons feed back into better controls: blocking unapproved USB storage, DLP in block mode for CONFIDENTIAL labels.',
    ],
  },
  role: 'DFIR Analyst',
  title: 'The resigning scientist and the USB stick',
  company: 'Sarvada Pharma R&D',
  summary: 'A DLP alert says confidential formulation files went to a personal cloud. Work from a verified laptop image: check evidence integrity, identify the USB stick, prove what was opened from it and when, and write a fair, fact-only report for HR and Legal.',
  minutes: 60,
  premium: true,
  host: 'dfir-ws-02',
  user: 'dfir',
  brief: [
    'You are a DFIR analyst at Sarvada Pharma R&D, an invented drug-development company in Pune. A senior scientist resigned on 25 November. Two days later the DLP agent on his laptop raised an alert: three files labelled CONFIDENTIAL went to a personal cloud storage site. Legal has approved a forensic review of the company laptop, LT-0417.',
    'The laptop was imaged through a write blocker and the image verified by hash. Artefacts were exported from that image for you. Your job is to establish facts: which device, which files, which times. Every answer is a line in the case report that HR and Legal will rely on.',
    'Stay fair. The evidence can show what happened on the laptop; it cannot read anyone\'s mind. The report states facts and the artefact that proves each one. Conclusions are for HR, Legal and, if it goes that far, a court.',
  ],
  team: [
    { name: 'Anjali Rao', role: 'DFIR lead' },
    { name: 'Rohan Kulkarni', role: 'Forensic examiner (imaging)' },
    { name: 'Farah Siddiqui', role: 'Legal counsel' },
  ],
  files: {
    '/home/dfir/README.txt': README,
    '/home/dfir/checklists/evidence-handling.txt': CHECKLIST,
    [`${CASE}/acquisition_log.txt`]: ACQ_LOG,
    [`${CASE}/it/approved_usb_devices.csv`]: APPROVED,
    [`${CASE}/hr/hr_note.txt`]: HR_NOTE,
    ...files0,
  },
  tickets: [
    {
      id: 'DF-201', level: 'Easy', from: 'Anjali Rao (DFIR lead)', title: 'Verify before you trust',
      body: ['Before anyone reads a single line: hash every file in the exports folder and compare with the list in the acquisition log.', `Which exported file does NOT match its logged SHA-256? (Folder: ${EX})`],
      answer: { kind: 'text', placeholder: 'file name', accept: ['jumplists.csv', `${EX}/jumplists.csv`, 'exports/jumplists.csv'],
        near: [{ answer: 'setupapi.dev.log', says: 'Compare all 64 hex characters, or at least the first 10 of each line: that one matches the log.' }, { answer: 'browser_history.csv', says: 'Look again: that file\'s hash is the same as in the log.' }] },
      hints: [`Read the list first: cat ${CASE}/acquisition_log.txt`, 'sha256sum takes several files at once: list the five export files after it (use Tab to complete names).',
        `cd ${EX} then: sha256sum setupapi.dev.log usb_devices.csv lnk_files.csv browser_history.csv jumplists.csv and compare each line with the log.`],
      solve: `sha256sum ${EX}/setupapi.dev.log ${EX}/usb_devices.csv ${EX}/lnk_files.csv ${EX}/browser_history.csv ${EX}/jumplists.csv | grep -v -E "${['setupapi.dev.log', 'usb_devices.csv', 'lnk_files.csv', 'browser_history.csv'].map((n) => exportHash(n).slice(0, 16)).join('|')}"`,
      review: 'Good catch. Rohan admits he opened jumplists.csv in a spreadsheet to sort it and pressed save: the content is the same rows in a different order, but it is no longer the exported file, and you cannot prove what else changed. We set it aside, note the mismatch in the custody log, and re-export from the verified image if we need it. This is why every file is hashed at export: a hash proves the bytes did not change between collection and court.',
      report: 'Integrity: 4 of 5 exported artefacts matched the acquisition log. {answer} did not match (re-saved after export) and was excluded from the analysis.',
    },
    {
      id: 'DF-202', level: 'Easy', from: 'Anjali Rao (DFIR lead)', title: 'Which stick is not ours?',
      body: [`IT issues hardware-encrypted sticks and keeps a register: ${CASE}/it/approved_usb_devices.csv`, `Compare it with the USB storage history in ${EX}/usb_devices.csv. What is the serial number of the storage device that IT never issued?`],
      answer: { kind: 'text', placeholder: 'serial number', accept: [SERIAL, `${SERIAL}&0`],
        near: [{ answer: READER, says: 'That ID has "&" as its second character: Windows made it up because the device reports no serial. It is the laptop\'s built-in card reader, and it is in the register.' }, { answer: CO_SERIAL, says: 'That is the encrypted stick IT issued to him (asset SRV-USB-0112). Look for a serial that is not in the register.' }, { answer: CO2_SERIAL, says: 'That is the team spare in the register. Look for a serial that is not there.' }] },
      hints: [`Print the serial column of each file: cut -d , -f 3 ${EX}/usb_devices.csv`, `Then the register: cut -d , -f 3 ${CASE}/it/approved_usb_devices.csv`,
        `Or remove the approved serials in one go: grep -v -E "${CO_SERIAL}|${CO2_SERIAL}|2f4c1a9b" ${EX}/usb_devices.csv`],
      solve: `grep -v -E "${CO_SERIAL}|${CO2_SERIAL}|2f4c1a9b" ${EX}/usb_devices.csv`,
      review: 'Right: a "Kingsmrk DataVault 64", serial 0701432A9F3B11C4, not in the register and not encrypted. The serial is what ties the laptop to a physical stick: if the stick is ever produced, its serial can be read and matched. Note it also used drive letter E:, the same letter as the company stick. Drive letters are reused, so never identify a device by its letter alone.',
      report: 'An unapproved USB storage device was used on LT-0417: Kingsmrk DataVault 64, serial {answer}, volume label DATAVAULT, volume serial 6A1C-2F09.',
    },
    {
      id: 'DF-203', level: 'Medium', from: 'Rohan Kulkarni (forensic examiner)', title: 'When was it first plugged in?',
      body: ['The USB history only has the LAST arrival and removal. For the first time a device was ever connected, Windows\' device installation log is the classic source.', `Find the first connection of that serial in ${EX}/setupapi.dev.log. Give date and time as the log shows them (local time).`],
      answer: { kind: 'text', placeholder: 'YYYY/MM/DD HH:MM:SS', accept: ['2026/11/18 19:42:18', '2026-11-18 19:42:18', '18/11/2026 19:42:18', '18-11-2026 19:42:18', '2026/11/18 19:42', '2026-11-18 19:42'],
        near: [{ answer: '2026-11-21 20:05:33', says: 'That is the LAST arrival from usb_devices.csv. The first connection is in setupapi.dev.log.' }, { answer: '2026/03/10 10:02:51', says: 'That is the company stick. Search for the personal stick\'s serial.' }, { answer: '2026/11/18 19:42:20', says: 'Close: that section is the volume being set up a moment later. Take the first section for the serial.' }] },
      hints: ['Each device gets a section: a ">>>  [Device Install ..." line naming the device, then ">>>  Section start" with the time.', `grep -n "${SERIAL}" ${EX}/setupapi.dev.log shows where the serial appears.`,
        `Print the line after each match too: grep -A 1 "${SERIAL}" ${EX}/setupapi.dev.log`],
      solve: `grep -A 1 "${SERIAL}" ${EX}/setupapi.dev.log`,
      review: 'Yes: 18 November, 19:42:18, a week before the resignation. setupapi.dev.log writes a section the first time Windows installs a driver for a device; later connections do not add a new section, which is what makes it the "first seen" source. Its times are local time, while registry timestamps are stored in UTC: always say which you are using in a report.',
      report: 'The DataVault stick was first connected to LT-0417 on {answer} IST (setupapi.dev.log), seven days before the resignation letter.',
    },
    {
      id: 'DF-204', level: 'Medium', from: 'Anjali Rao (DFIR lead)', title: 'What was opened from the stick?',
      body: [`When a user opens a file, Windows creates a shortcut (LNK) in the Recent folder recording the path and the volume serial number of the drive it came from. See ${EX}/lnk_files.csv`, 'How many files labelled CONFIDENTIAL were opened from the personal stick?'],
      answer: { kind: 'text', placeholder: 'a number', accept: ['3', 'three'],
        near: [{ answer: '4', says: 'One of those E:\\ files was opened from the company-issued encrypted stick, which was also E:. Match the volume serial number, not the drive letter.' }, { answer: '5', says: 'Count only files with CONFIDENTIAL in the name, opened from the personal stick\'s volume.' }] },
      hints: ['The personal stick\'s volume serial number is in usb_devices.csv (column VolumeSerial).', `grep "${VSN}" ${EX}/lnk_files.csv lists every file opened from that volume.`,
        `Count the confidential ones: grep "${VSN}" ${EX}/lnk_files.csv | grep -c CONFIDENTIAL`],
      solve: `grep "${VSN}" ${EX}/lnk_files.csv | grep -c CONFIDENTIAL`,
      review: 'Three: the SRX-114 formulation master and stability data, and the SRX-209 process route, all opened from E:\\Backup\\ on Saturday 21 November between 20:14 and 20:26. The DLP log shows the same three files written to the stick a few minutes earlier. Two independent artefacts agreeing is what makes a finding solid. Note what LNK files do NOT prove: who sat at the keyboard. That is why the report says "opened under the account kbhide".',
      report: '{answer} CONFIDENTIAL files (SRX-114 formulation master, SRX-114 stability data, SRX-209 process route) were opened from the DataVault volume (serial 6A1C-2F09) under the account kbhide, corroborated by DLP removable-media events.',
    },
    {
      id: 'DF-205', level: 'Medium', from: 'Farah Siddiqui (Legal)', title: 'The cloud upload',
      body: [`The DLP alert was about a personal cloud site. From the browser history (${EX}/browser_history.csv), at what time did the browser show the upload to the personal cloud as complete?`, 'Give the time as HH:MM:SS.'],
      answer: { kind: 'text', placeholder: 'HH:MM:SS', accept: ['21:06:02', '2026-11-26 21:06:02'],
        near: [{ answer: '16:03:01', says: 'That upload went to share.sarvada.internal, the company\'s own team site. That is allowed. Look for the personal cloud.' }, { answer: '21:05:30', says: 'That is when the upload page opened ("Uploading 3 files"). When did it finish?' }, { answer: '21:05:58', says: 'That is the DLP agent seeing the last file leave. The ticket asks what the browser history shows.' }] },
      hints: ['grep -i "upload" on the history file shows every upload page. Which one is not a company site?', `grep -i "upload complete" ${EX}/browser_history.csv`],
      solve: `grep -i "upload complete" ${EX}/browser_history.csv | grep cloudnest`,
      review: 'Correct: Thursday 26 November, 21:06:02, the day after the resignation, three files, matching the three DLP CONF-Cloud events at 21:05:41 to 21:05:58. Browser history shows pages visited, not file contents; the DLP log names the files. Together they make a fact pattern. Legal can now ask the cloud provider, through proper legal process, to preserve the account data.',
      report: 'At {answer} IST on 2026-11-26 the browser showed an upload of 3 files to personal cloud storage (www.cloudnest.example) as complete; DLP logged the same three CONFIDENTIAL files leaving at 21:05:41-21:05:58.',
    },
    {
      id: 'DF-206', level: 'Hard', from: 'Farah Siddiqui (Legal)', title: 'Build the timeline',
      body: ['I need one clean timeline: first connection of the stick, files opened from it, resignation, cloud upload.', 'The one date I still need: on what date were the confidential files opened from the personal stick? Put the other dates around it from your earlier answers and the HR note.'],
      answer: { kind: 'text', placeholder: 'YYYY-MM-DD', accept: ['2026-11-21', '21-11-2026', '21/11/2026', '2026/11/21', '21 nov 2026', '21 november 2026'],
        near: [{ answer: '2026-11-25', says: 'That is the resignation date from the HR note.' }, { answer: '2026-10-05', says: 'That was the company encrypted stick, an approved transfer. Use the personal stick\'s volume serial.' }, { answer: '2026-11-18', says: 'That is when the stick was first connected. When were the confidential files opened from it?' }] },
      hints: [`You already filtered the LNK file by the stick's volume serial. The second column is the date.`, `grep "${VSN}" ${EX}/lnk_files.csv | grep CONFIDENTIAL | cut -d , -f 2`],
      solve: `grep "${VSN}" ${EX}/lnk_files.csv | grep CONFIDENTIAL | cut -d , -f 2`,
      review: 'The timeline: 18 Nov 19:42 stick first connected; 21 Nov (Saturday) 20:09-20:26 three CONFIDENTIAL files written to and opened from it; 25 Nov 10:30 resignation; 26 Nov 21:05-21:06 the same three files uploaded to personal cloud; 27 Nov DLP alert. Laid out in order, with the artefact behind each line, it lets HR and Legal decide. A timeline is the core of almost every forensic report.',
      report: 'Timeline (IST): 2026-11-18 19:42 stick first connected; {answer} CONFIDENTIAL files written to and opened from it; 2026-11-25 10:30 resignation received; 2026-11-26 21:06 three files uploaded to personal cloud; 2026-11-27 DLP alert.',
    },
    {
      id: 'DF-207', level: 'Hard', from: 'Anjali Rao (DFIR lead)', title: 'What do we do with this?',
      body: ['The scientist\'s manager has heard rumours and wants to call him in this afternoon and "ask him straight". The facts are clear. What is the right next step?'],
      answer: { kind: 'choice', options: [
        { text: 'Let the manager confront him today with the findings; an honest person will explain, a guilty one will crack.', why: 'An unplanned confrontation tips him off (the cloud copy can be deleted), can turn into an accusation the evidence does not support, and bypasses HR and Legal who own the process.' },
        { text: 'Write a fact-only report (each finding with its artefact and hash), deliver it to HR and Legal through the case channel, keep the laptop sealed and the custody log updated, and let them decide the next step.', right: true, why: 'This is the professional role: establish and preserve facts, report them to the people who make decisions, and keep the evidence admissible. Legal can then act properly, for example by asking for preservation of the cloud account.' },
        { text: 'Log in to the personal cloud account with his saved browser password to check the files and delete them.', why: 'Accessing someone\'s personal account without authority is itself unlawful (unauthorised access under the IT Act, 2000) and destroys the evidence you were meant to preserve.' },
        { text: 'Write in the report that he stole the formulas to give to his new employer.', why: 'The evidence shows actions on a device under an account, not intent or what happens next. Stating conclusions beyond the evidence makes the report unfair and easy to attack.' },
      ] },
      hints: ['Who decides what happens to an employee: the analyst, the manager, or HR and Legal?', 'Which option keeps the evidence admissible and the report factual?'],
      review: 'Exactly. Our job is facts, integrity and a clear handover. The report says "the DataVault stick, serial 0701432A9F3B11C4, was connected...", not "he stole". He may even have an explanation, such as an approved transfer we were not told about, and the process must let him give it. Next: update the custody log, store the report hash with the case, brief HR and Legal, recommend blocking unapproved USB storage and switching DLP to block mode for CONFIDENTIAL files.',
      report: 'Handover: fact-only findings delivered to HR and Legal through the case channel; laptop LT-0417 remains sealed (bag SB-20447) with an unbroken custody log. Recommended controls: block unapproved USB storage, DLP block mode for CONFIDENTIAL labels on removable media and personal cloud.',
    },
  ],
  skills: [
    { label: 'Glossary: chain of custody', href: '#term-chain-of-custody' },
    { label: 'Glossary: digital forensics', href: '#term-digital-forensics' },
    { label: 'Glossary: hashing', href: '#term-hashing' },
    { label: 'Glossary: exfiltration', href: '#term-exfiltration' },
  ],
  debrief: [
    'Integrity first: you hashed the evidence before you read it, and one file failed. Without that step, any finding could be challenged as "you might have changed it".',
    'No single artefact told the story. setupapi.dev.log gave the first connection, usb_devices.csv the serial and volume serial, LNK files the opened files, DLP and browser history the upload. Matching them by serial number and volume serial (never by drive letter) is the core skill.',
    'A forensic report states facts with their source, in a timeline, and stops there. Fairness protects the employee, the company and the case.',
  ],
  refs: [
    { label: 'NIST SP 800-86: Guide to Integrating Forensic Techniques into Incident Response', url: 'https://csrc.nist.gov/pubs/sp/800/86/final' },
    { label: 'MITRE ATT&CK T1052.001: Exfiltration over USB', url: 'https://attack.mitre.org/techniques/T1052/001/' },
    { label: 'MITRE ATT&CK T1567.002: Exfiltration to Cloud Storage', url: 'https://attack.mitre.org/techniques/T1567/002/' },
    { label: 'RFC 3227: Guidelines for Evidence Collection and Archiving', url: 'https://www.rfc-editor.org/rfc/rfc3227' },
    { label: 'SANS: The truth about USB device serial numbers', url: 'https://www.sans.org/blog/the-truth-about-usb-device-serial-numbers' },
  ],
}
