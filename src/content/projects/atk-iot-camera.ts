import type { HttpResp, Project } from './types'
import { bytesOf, sha256 } from '../../lib/shell'

// Authorised pre-launch security test of an invented smart-home startup's Wi-Fi camera (Kaveri Smart Home, model
// KSH-Cam C2). The firmware below is a tiny invented stand-in: a few text files and a fake "binary" whose only
// purpose is to carry strings. No real firmware, no exploit. The camera on the test bench is a stored lab host.
// scripts/check_projects.ts proves every ticket can be solved with its `solve` command.

const CAM = '10.60.0.50'
const OTA_HOST = 'ota.kaveri-smart.example'
const ROOT = '/home/tester/firmware/rootfs'
const FW = '/home/tester/firmware/KSH-C2-fw-1.4.2.bin'

// a fake ELF-looking daemon: magic bytes so `file` says ELF, then padding and the strings a real build would carry
const nul = (n: number) => '\x00'.repeat(n)
const CAMD = '\x7fELF\x02\x01\x01' + nul(9) + '\x02\x00\x28\x00' + nul(12) +
  ['KSH camd 1.4.2 (build 2026-11-28)', 'rtsp://0.0.0.0:554/live/ch0', '/etc/ota.conf', 'factory reset: holding button 10s',
    'svc_login', 'svc_user=support', 'svc_pass=KSH-EXAMPLE-0000', 'telnetd -l /bin/login -p 23', '/cgi-bin/debug.cgi',
    'motion: sensitivity=%d', 'cloud: %s/v2/events', 'GCC: (Buildroot 2024.02) 12.4.0']
    .map((s) => nul(3) + s + nul(2) + '\x13\x88').join('') + nul(8)

const FIRMWARE = 'KSHFW\x00\x01\x04\x02' + nul(7) + 'C2 release 1.4.2 2026-11-28' + nul(5) + '\x1f\x8b\x08\x00' + 'rootfs-squash-placeholder' + nul(16) + 'END'
const FW_HASH = sha256(bytesOf(FIRMWARE))
// the vendor published a different value: the build handed over by the contract manufacturer is not the release build
const PUBLISHED = '5f0c2a9e' + FW_HASH.slice(8, 56).split('').reverse().join('') + 'c0ffee11'

const PASSWD = `root:x:0:0:root:/root:/bin/sh
daemon:x:1:1:daemon:/usr/sbin:/bin/false
www:x:33:33:www:/var/www:/bin/false
support:x:1000:1000:factory support:/home/support:/bin/sh
`
const SHADOW_NOTE = '(shadow file present in the image; contents not included in this lab)\n'
const RCS = `#!/bin/sh
# KSH-Cam C2 startup
mount -a
/sbin/syslogd
/usr/sbin/lighttpd -f /etc/lighttpd.conf
/usr/bin/camd &
# TODO remove before release (needed by the factory line)
/usr/sbin/telnetd -l /bin/login -p 23
`
const OTA = `# over-the-air updates
update_url       = http://${OTA_HOST}/c2/latest.bin
check_interval_h = 24
verify_signature = 0
allow_downgrade  = 1
`
const LIGHTTPD = `server.document-root = "/www"
server.port = 80
cgi.assign = ( ".cgi" => "" )
# debug.cgi is for the factory test rig
`
const DEBUG_CGI = '#!/bin/sh\necho "Content-Type: text/plain"\necho\necho "DEBUG MODE"\ncat /etc/wifi.conf\n'

const NOTES = `KAVERI SMART HOME - KSH-Cam C2 release notes (vendor portal copy)
Version:  1.4.2
Date:     28 Nov 2026
SHA-256:  ${PUBLISHED}
Changes:  motion zones, night mode fix, faster cloud upload
`

const SCAN = `Nmap scan report for ${CAM}
Host is up (0.0040s latency).
Not shown: 997 closed tcp ports (reset)
PORT    STATE SERVICE VERSION
23/tcp  open  telnet  BusyBox telnetd
80/tcp  open  http    lighttpd 1.4.76
554/tcp open  rtsp
MAC Address: 02:4B:53:00:C2:50 (locally administered)
Service detection performed. Nmap done: 1 IP address (1 host up) scanned in 9.52 seconds`

const HTTP: Record<string, HttpResp> = {
  [`http://${CAM}/`]: { status: 200, headers: { 'Content-Type': 'text/html', Server: 'lighttpd/1.4.76' }, body: '<!doctype html><html><head><title>KSH-Cam C2</title></head><body><p>Set up this camera in the Kaveri Home app.</p></body></html>' },
  [`http://${CAM}/cgi-bin/debug.cgi`]: { status: 200, headers: { 'Content-Type': 'text/plain', Server: 'lighttpd/1.4.76' }, body: 'DEBUG MODE\nssid=KSH-TESTBENCH\nwifi_psk=EXAMPLE-bench-psk\ncloud_device_key=EXAMPLE-dev-key-0042\n' },
}

const README = `KAVERI SMART HOME - product security test bench (read-only lab)

Device:    KSH-Cam C2 (Wi-Fi camera), launch planned for January
Bench IP:  ${CAM}   (nmap and curl reach only this camera; results are stored)
Firmware:  ~/firmware/KSH-C2-fw-1.4.2.bin   (the image the contract manufacturer will flash)
           ~/firmware/rootfs/                (its extracted file system)
Vendor:    ~/firmware/release-notes.txt     (what the vendor portal publishes)
Scope:     ~/rules-of-engagement.txt

Everything here is a training lab: the company, people, devices, keys, addresses and domains are invented.
`

const SCOPE = `RULES OF ENGAGEMENT - KSH-Cam C2 pre-launch test (KSH-SEC-12)
Owner:        Kaveri Smart Home (the device is ours; this is our own product test)
In scope:     the bench camera ${CAM}, firmware 1.4.2 and its extracted file system
Allowed:      port scans, reading web pages and files on the bench camera, static analysis of the firmware
Not allowed:  testing customer devices or the production cloud, publishing anything before the fix ships,
              using found keys against the cloud
Report to:    Harish (product security lead) the same day for anything critical
`

export const ATK_IOT_CAMERA: Project = {
  id: 'atk-iot-camera',
  field: 'cyber',
  category: 'attack',
  reportName: 'Product security test report',
  date: 'Mon Dec 14 16:05:44 IST 2026',
  role: 'IoT Security Tester',
  title: 'Camera teardown before launch',
  company: 'Kaveri Smart Home',
  summary: 'A start-up\'s Wi-Fi camera ships next month. Test the bench unit and its firmware: open services, a hard-coded support account, an update channel with no signature check, a firmware hash that does not match, and a debug page that leaks keys.',
  minutes: 45,
  premium: true,
  host: 'ksh-bench-01',
  user: 'tester',
  scope: [
    `In scope: the bench camera ${CAM} and firmware 1.4.2 with its extracted file system. This is the company's own product, tested before launch.`,
    'Allowed: port scans, reading pages and files on the bench camera, static analysis of the firmware. Not allowed: customer devices, the production cloud, using any key you find, publishing before the fix ships.',
    'Anything critical goes to the product security lead the same day.',
  ],
  where: {
    who: 'Product security teams at device makers, IoT and hardware testers at security consultancies, test labs that check devices against security standards, and researchers in coordinated disclosure programmes.',
    when: 'Before a device launches, before each firmware release, when a large customer (a bank, a government buyer) asks for a test report, and when a researcher reports a bug.',
    why: [
      'Cameras and routers are favourite targets for botnets: Mirai (2016) took over hundreds of thousands of devices mostly by logging in over telnet with factory default passwords.',
      'Standards now require the basics: ETSI EN 303 645 forbids universal default passwords and asks for secure, verifiable software updates; the UK\'s product security law (PSTI, in force since April 2024) makes the password rule mandatory for products sold there.',
      'Once a device ships, fixing it depends on the update channel. If updates are not signed, the update channel itself becomes the attack.',
      'A camera inside a home is a privacy risk: a weak device exposes video of families, not just data.',
    ],
  },
  brief: [
    'Kaveri Smart Home, a Bengaluru start-up, launches its first Wi-Fi camera, the KSH-Cam C2, in January. You are the security tester on the product team. The contract manufacturer has sent the firmware image they will flash on 20,000 units.',
    'You have a bench camera on an isolated test network and the firmware with its extracted file system. nmap and curl reach only the bench camera, and you have strings, xxd, file and sha256sum for the firmware.',
    'Each finding unlocks the next ticket. At the end you get a product security test report built from your answers.',
  ],
  team: [
    { name: 'Harish', role: 'Product security lead' },
    { name: 'Divya', role: 'Firmware engineer' },
  ],
  files: {
    '/home/tester/README.txt': README,
    '/home/tester/rules-of-engagement.txt': SCOPE,
    '/home/tester/firmware/release-notes.txt': NOTES,
    [FW]: FIRMWARE,
    [`${ROOT}/etc/passwd`]: PASSWD,
    [`${ROOT}/etc/shadow`]: SHADOW_NOTE,
    [`${ROOT}/etc/init.d/rcS`]: RCS,
    [`${ROOT}/etc/ota.conf`]: OTA,
    [`${ROOT}/etc/lighttpd.conf`]: LIGHTTPD,
    [`${ROOT}/usr/bin/camd`]: CAMD,
    [`${ROOT}/www/index.html`]: '<p>Set up this camera in the Kaveri Home app.</p>\n',
    [`${ROOT}/www/cgi-bin/debug.cgi`]: DEBUG_CGI,
  },
  lab: { scan: { [CAM]: SCAN }, http: HTTP },
  tickets: [
    {
      id: 'IOT-301', level: 'Easy', from: 'Harish (product security)', title: 'What is listening?',
      body: [`Scan the bench camera ${CAM} with service detection.`, 'A camera needs its web page and its video stream. Which open port should not be there at all on a shipping product?'],
      answer: { kind: 'text', placeholder: 'port number', accept: ['23', '23/tcp', 'telnet'],
        near: [{ answer: '554', says: 'That is RTSP, the video stream the app uses. Which service gives a remote login shell?' }, { answer: '80', says: 'The setup page uses port 80. Which service is a remote login over plain text?' }] },
      hints: [`nmap -sV ${CAM}`, 'Telnet sends logins in clear text and gives a shell.'],
      solve: `nmap -sV ${CAM}`,
      review: 'Telnet on a consumer camera is exactly what the Mirai botnet scanned for. It is open to anyone on the same network, and in many homes that includes every guest\'s phone. Next question: why is it running?',
      report: `The bench camera exposes telnet on port {answer} (BusyBox telnetd), plus HTTP 80 and RTSP 554. Severity: High.`,
    },
    {
      id: 'IOT-302', level: 'Easy', from: 'Divya (firmware engineer)', title: 'Who starts telnet?',
      body: ['Find where telnet is started in the extracted file system (~/firmware/rootfs).', 'Give the full path of the file that starts it at boot (as it would be on the camera, starting with /etc).'],
      answer: { kind: 'text', placeholder: '/etc/...', accept: ['/etc/init.d/rcS', 'etc/init.d/rcS', `${ROOT}/etc/init.d/rcS`],
        near: [{ answer: '/usr/bin/camd', says: 'camd mentions telnetd in its strings, but which startup script actually runs it at boot?' }] },
      hints: ['grep can search a whole folder with -r, and -l prints just file names.', 'grep -rl telnetd ~/firmware/rootfs, then read the script that is not a binary.'],
      solve: `grep -rn telnetd ${ROOT}/etc`,
      review: 'The comment says it all: "TODO remove before release (needed by the factory line)". Factory and debug access that survives into production is one of the most common IoT findings. Fix: a separate factory build, or a factory mode that needs a physical button and switches itself off.',
      report: 'Telnet is started at boot by {answer} with a "TODO remove before release" comment: factory access left in the release build.',
    },
    {
      id: 'IOT-303', level: 'Medium', from: 'Harish (product security)', title: 'A password baked into the binary',
      body: ['/etc/passwd has a "support" account with a login shell. The camera daemon ~/firmware/rootfs/usr/bin/camd is a binary, but binaries keep their text in readable form.', 'Which user name does camd use for its built-in service login? (We report the password too, but the ticket only needs the user.)'],
      answer: { kind: 'text', placeholder: 'user name', accept: ['support', 'svc_user=support'],
        near: [{ answer: 'root', says: 'root exists in /etc/passwd, but which account does camd itself carry a password for?' }] },
      hints: [`file ${ROOT}/usr/bin/camd tells you it is a program, so cat shows garbage. Use strings.`, `strings ${ROOT}/usr/bin/camd | grep svc_`],
      solve: `strings ${ROOT}/usr/bin/camd | grep svc_`,
      review: 'Same user, same password on every one of the 20,000 cameras: a universal default credential, the first thing ETSI EN 303 645 (provision 5.1) rules out. Anyone who buys one camera and runs strings can log into every other one over telnet. Fix: remove the account; if support access is needed, use per-device credentials generated at manufacture and a remote path that the owner must approve.',
      report: 'Critical: camd contains a hard-coded service login (user "{answer}" with a fixed password) shared by every unit; together with telnet this allows remote login to any camera on the same network.',
    },
    {
      id: 'IOT-304', level: 'Medium', from: 'Divya (firmware engineer)', title: 'How do updates arrive?',
      body: ['Updates are how we will fix all this after launch, so the update channel must be trustworthy. Read the OTA configuration in the file system.', 'Which setting means the camera will install any image it downloads, without checking who made it? Give it as name = value.'],
      answer: { kind: 'text', placeholder: 'setting = value', accept: ['verify_signature = 0', 'verify_signature=0', 'verify_signature 0'],
        near: [{ answer: 'allow_downgrade = 1', says: 'That is a problem too (it lets an attacker install an older, vulnerable version). Which setting skips the authenticity check?' }, { answer: `update_url = http://${OTA_HOST}/c2/latest.bin`, says: 'Plain HTTP makes it worse, but which setting turns off the check of who signed the image?' }] },
      hints: [`cat ${ROOT}/etc/ota.conf`, 'Look for "signature".'],
      solve: `grep signature ${ROOT}/etc/ota.conf`,
      review: 'Unsigned updates over plain HTTP: anyone who can sit between the camera and the internet (a hacked router, a fake Wi-Fi hotspot, a DNS trick) can serve their own firmware, and the camera installs it. Fix: sign every image with a key kept offline, verify the signature on the device before installing, use HTTPS, and refuse downgrades.',
      report: `Critical: OTA updates are fetched over plain HTTP from ${OTA_HOST} and installed with {answer} (no signature check) and downgrades allowed.`,
    },
    {
      id: 'IOT-305', level: 'Medium', from: 'Harish (product security)', title: 'Is this the image we released?',
      body: ['The vendor portal publishes a SHA-256 for release 1.4.2 (~/firmware/release-notes.txt). Hash the image the contract manufacturer sent us.', 'Give the first 8 characters of the hash you get.'],
      answer: { kind: 'text', placeholder: 'first 8 hex characters', accept: [FW_HASH.slice(0, 8), FW_HASH],
        near: [{ answer: PUBLISHED.slice(0, 8), says: 'That is the published value from the release notes. What does the image itself hash to?' }] },
      hints: ['sha256sum prints the hash of a file.', `sha256sum ${FW}, then compare with grep SHA ~/firmware/release-notes.txt`],
      solve: `sha256sum ${FW}`,
      review: 'They do not match. Most often that means a wrong build was handed over (a debug build, which would also explain the telnet), but it is exactly what a tampered image would look like too, and without signed updates nothing on the camera would notice. We stop the production run until the manufacturer flashes the image built by our release pipeline, and we add a hash check to the factory process.',
      report: `The image from the contract manufacturer hashes to ${FW_HASH.slice(0, 16)}… (first 8: {answer}), which does not match the published release hash ${PUBLISHED.slice(0, 16)}…: production paused until the release build is flashed.`,
    },
    {
      id: 'IOT-306', level: 'Hard', from: 'Harish (product security)', title: 'The factory test page',
      body: ['lighttpd.conf mentions a CGI script "for the factory test rig". Find it in the web root and request it on the bench camera.', 'Which field in its output is the Wi-Fi password? Give the field name.'],
      answer: { kind: 'text', placeholder: 'field name', accept: ['wifi_psk'],
        near: [{ answer: 'ssid', says: 'That is the network name. Which field is the pre-shared key?' }, { answer: 'cloud_device_key', says: 'That is just as bad (it lets someone pose as this camera to our cloud), and goes in the report. Which field is the Wi-Fi password?' }] },
      hints: [`ls ${ROOT}/www/cgi-bin`, `curl http://${CAM}/cgi-bin/debug.cgi`],
      solve: `curl http://${CAM}/cgi-bin/debug.cgi`,
      review: 'No login, and it prints the home Wi-Fi password and the camera\'s cloud key to anyone on the network. A neighbour on a shared Wi-Fi, or malware on one laptop in the house, now owns the network and can impersonate the camera to our cloud. Debug endpoints must not exist in release builds: remove them in the build, not with a config flag.',
      report: 'High: /cgi-bin/debug.cgi needs no login and prints the Wi-Fi network name, {answer} (the Wi-Fi password) and the device\'s cloud key.',
    },
    {
      id: 'IOT-307', level: 'Hard', from: 'Harish (product security)', title: 'Launch or not?',
      body: ['Marketing wants to launch on 15 January as planned and "fix it with an update later". What is your recommendation?'],
      answer: { kind: 'choice', options: [
        { text: 'Launch on time and push a fix by update in February.', why: 'The update channel itself is unsigned, so the fix path is the weakest part. And every shipped unit carries the shared support password from day one.' },
        { text: 'Launch, but tell customers in the manual to change the admin password.', why: 'The hard-coded support account is separate from the user\'s password and cannot be changed by the customer. Telnet and the debug page stay open.' },
        { text: 'Hold the launch until the release build removes telnet, the support account and the debug page, ships with signed updates over HTTPS without downgrades, and the factory flashes only images whose hash matches the release; then retest.', right: true, why: 'These are launch blockers because each one gives remote control of every unit, and signed updates are what make any later fix trustworthy. A few weeks now is cheaper than a recall or a botnet.' },
        { text: 'Launch, and block port 23 on our cloud servers.', why: 'Telnet is reached on the home network, not through our cloud, so blocking it there changes nothing.' },
      ] },
      hints: ['Which of these problems can a later update fix, if the update channel itself is not trustworthy?', 'Look at the standards in the "where and why" section: which provisions does this firmware break?'],
      review: 'Agreed with Harish and the founders: launch moves to 5 February. The release now builds without telnet or debug pages, generates a unique credential per device at the factory, signs images, and the camera refuses unsigned or older ones. We will also publish a security contact for researchers (ETSI EN 303 645 provision 5.2: a way to report vulnerabilities).',
      report: 'Recommendation: hold the launch until telnet, the shared support account and the debug page are removed, updates are signed and fetched over HTTPS with downgrades refused, and the factory verifies image hashes; then retest. Also publish a vulnerability disclosure contact.',
    },
  ],
  skills: [
    { label: 'Identify services from their banners (challenge)', href: '#c-cyber-banner-fingerprint' },
    { label: 'Store passwords safely with salts (challenge)', href: '#c-salted-passwords' },
    { label: 'Write a password policy (challenge)', href: '#c-cyber-password-policy' },
    { label: 'Glossary: hashing', href: '#term-hashing' },
    { label: 'Glossary: vulnerability', href: '#term-vulnerability' },
  ],
  debrief: [
    'Most IoT findings are the same handful: open debug services, shared default credentials, unsigned updates and leftover factory tools. A short checklist and a few commands (nmap, strings, grep -r, sha256sum) find them.',
    'Firmware is just files. Once extracted, you read it like any Linux system: startup scripts, config files, and the text inside binaries.',
    'Hashes and signatures answer "is this the software we meant to ship?". Without them, neither the factory nor the device can tell a wrong or tampered image from the real one.',
  ],
  refs: [
    { label: 'ETSI EN 303 645 V2.1.1: Cyber Security for Consumer Internet of Things: Baseline Requirements', url: 'https://www.etsi.org/deliver/etsi_en/303600_303699/303645/02.01.01_60/en_303645v020101p.pdf' },
    { label: 'OWASP Internet of Things Project (IoT Top 10)', url: 'https://owasp.org/www-project-internet-of-things/' },
    { label: 'CISA: Heightened DDoS threat posed by Mirai and other botnets (TA16-288A)', url: 'https://www.cisa.gov/ncas/alerts/TA16-288A' },
    { label: 'NIST IR 8259A: IoT Device Cybersecurity Capability Core Baseline', url: 'https://csrc.nist.gov/pubs/ir/8259/a/final' },
    { label: 'MITRE ATT&CK T1078.001: Valid Accounts: Default Accounts', url: 'https://attack.mitre.org/techniques/T1078/001/' },
  ],
}
