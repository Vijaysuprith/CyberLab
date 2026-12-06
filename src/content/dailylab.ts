// Daily Cyber Lab: one attack, defence or forensics topic a day, written up as a short lesson
// with a hands-on lab to do on your own machine or a legal training platform.
// The nightly Daily Cyber Lab task appends one entry to the TOP of this list.

export interface DailyLab {
  date: string // YYYY-MM-DD
  track: 'Attack' | 'Defence' | 'Forensics'
  topic: string
  summary: string // 2-3 sentences: what it is and why it matters
  steps: string[] // the hands-on lab, in order
  detect: string[] // how defenders spot or stop it (attack) / how attackers try to get around it (defence)
  quiz: { q: string; a: string }[]
  challenges?: string[] // SkillDeck challenge slugs
  visuals?: string[] // Algorithm Lab ids
  terms?: string[] // glossary ids
  refs: { label: string; url: string }[]
}

export const DAILY_LABS: DailyLab[] = [
  {
    date: '2026-12-05', track: 'Attack', topic: 'Cross-site scripting (XSS), reflected and stored',
    summary: 'XSS happens when a site puts user input into a page without escaping it, so the browser runs the attacker\'s script as if the site wrote it. Reflected XSS bounces off one request; stored XSS is saved (a comment, a profile) and hits everyone who views it.',
    steps: [
      'Write a tiny Flask app with a search box that echoes the query and a comment wall that stores comments.',
      'Try <img src=x onerror=alert(1)> in both: the search shows reflected XSS, the wall shows stored XSS.',
      'On localhost, show how a script could read a demo session cookie, then set the cookie HttpOnly and watch the read fail.',
      'Fix it with output escaping (markupsafe.escape or Jinja autoescape) and add a Content-Security-Policy header.',
      'Finish the PortSwigger reflected and stored XSS apprentice labs.',
    ],
    detect: [
      'Escape output for the context it lands in (HTML, attribute, JavaScript, URL).',
      'A strict Content-Security-Policy blocks inline scripts even when escaping is missed; HttpOnly keeps cookies away from scripts.',
      'Web logs often miss POST bodies, so stored XSS payloads can be invisible in access logs: log and scan input at the application layer too.',
    ],
    quiz: [
      { q: 'What is the difference between reflected and stored XSS?', a: 'Reflected comes back in the response to one crafted request (usually a link); stored is saved by the site and served to every visitor of that page.' },
      { q: 'Does HttpOnly stop XSS?', a: 'No. It only stops scripts reading that cookie. The script can still act as the user on the page, so escaping and CSP are the real fixes.' },
      { q: 'Which CWE is cross-site scripting?', a: 'CWE-79, Improper Neutralization of Input During Web Page Generation.' },
    ],
    terms: ['xss', 'owasp-top-10'],
    refs: [
      { label: 'OWASP: Cross Site Scripting', url: 'https://owasp.org/www-community/attacks/xss/' },
      { label: 'PortSwigger Web Security Academy: XSS', url: 'https://portswigger.net/web-security/cross-site-scripting' },
      { label: 'CWE-79', url: 'https://cwe.mitre.org/data/definitions/79.html' },
    ],
  },
  {
    date: '2026-12-04', track: 'Forensics', topic: 'File carving: recovering deleted files from raw bytes',
    summary: 'When a file is deleted, the file system usually forgets where it is but the bytes stay on disk until overwritten. File carving finds files by their magic-number headers and footers (a JPEG starts FF D8 FF and ends FF D9), with no help from file system metadata.',
    steps: [
      'Make a small FAT disk image, copy in a few JPEGs and a PDF, delete them, then quick-format the image.',
      'Open the image in xxd, find a JPEG header and footer by hand, and cut the bytes out with dd.',
      'Run Foremost on the image and compare SHA-256 hashes of recovered files with the originals.',
      'Notice when a recovered file is a few bytes bigger (slack after the footer) and its hash no longer matches.',
      'Zero-wipe the image and try again to see why wiping defeats carving.',
    ],
    detect: [
      'Carving ignores metadata, so it still works after deletion and quick formats, but not after overwriting.',
      'Attackers delete files to hide tracks (MITRE ATT&CK T1070.004, File Deletion); forensic imaging early preserves the evidence.',
      'Fragmented files are hard to carve because header and footer are not contiguous.',
    ],
    quiz: [
      { q: 'What does carving rely on instead of file system metadata?', a: 'Known byte signatures: headers and footers (magic numbers) of each file type.' },
      { q: 'Why can a carved file\'s hash differ from the original?', a: 'The carver may include extra bytes after the true end (slack) or cut a fragmented file wrongly, so the bytes are not identical.' },
      { q: 'What defeats carving?', a: 'Overwriting the bytes, for example a zero-wipe of the free space.' },
    ],
    challenges: ['file-carving'],
    terms: ['file-carving', 'digital-forensics', 'hashing'],
    refs: [
      { label: 'MITRE ATT&CK T1070.004 File Deletion', url: 'https://attack.mitre.org/techniques/T1070/004/' },
      { label: 'NIST SP 800-86: Integrating Forensic Techniques into Incident Response', url: 'https://csrc.nist.gov/pubs/sp/800/86/final' },
    ],
  },
  {
    date: '2026-12-03', track: 'Defence', topic: 'MFA with TOTP (RFC 6238)',
    summary: 'Time-based one-time passwords prove you hold a device that shares a secret with the server. Both sides compute HMAC of the current 30-second time step and truncate it to 6 digits, so the code changes every 30 seconds and a stolen password alone is not enough.',
    steps: [
      'Work through one TOTP code by hand: time step = floor(unix_time / 30), HMAC-SHA1(secret, step), dynamic truncation, mod 10^6.',
      'Write TOTP from scratch in Python and check it against the RFC 6238 test vectors.',
      'Use pyotp to make a secret and a QR code, scan it with an authenticator app, and verify a login.',
      'Add rate limiting and reject a code that was already used (replay).',
    ],
    detect: [
      'Attackers get around TOTP with real-time phishing proxies (adversary-in-the-middle) that relay the code as you type it.',
      'Push-based MFA can be abused by spamming prompts until a tired user accepts (MITRE ATT&CK T1621, MFA Request Generation).',
      'Phishing-resistant MFA such as passkeys and FIDO2 security keys binds the login to the real site.',
    ],
    quiz: [
      { q: 'Why do both sides get the same code without talking?', a: 'They share a secret and a clock; the code is a function of both.' },
      { q: 'What is dynamic truncation?', a: 'Using the last 4 bits of the HMAC as an offset to pick 4 bytes, which become the number that is reduced to 6 digits.' },
      { q: 'Name one attack TOTP does not stop.', a: 'Real-time phishing that relays the code, or a user typing the code into a fake site.' },
    ],
    terms: ['mfa', 'hashing'],
    refs: [
      { label: 'RFC 6238: TOTP', url: 'https://datatracker.ietf.org/doc/html/rfc6238' },
      { label: 'MITRE ATT&CK T1621 MFA Request Generation', url: 'https://attack.mitre.org/techniques/T1621/' },
    ],
  },
  {
    date: '2026-12-02', track: 'Attack', topic: 'SQL injection: login bypass and UNION',
    summary: 'SQL injection happens when user input is pasted into a SQL query as text, so input like \' OR 1=1 -- changes what the query means. It can bypass logins and read whole tables, and it is fixed completely by parameterised queries.',
    steps: [
      'Build a small Python + SQLite login that concatenates the username into the query.',
      'Log in with admin\' -- and with \' OR 1=1 --, then use UNION SELECT to read another table.',
      'Fix it with parameterised queries (? placeholders) and try the same payloads again.',
      'Grep your web log for quotes, UNION and comment markers to spot attempts.',
      'Do the PortSwigger "retrieve hidden data" and "login bypass" labs.',
    ],
    detect: [
      'Parameterised queries are the fix; escaping by hand and WAFs are only backups.',
      'Log patterns like UNION SELECT, \' OR \'1\'=\'1 and -- in parameters are classic signs.',
    ],
    quiz: [
      { q: 'Why does \' OR 1=1 -- log you in?', a: 'It closes the string, adds a condition that is always true, and comments out the password check.' },
      { q: 'What does a UNION attack need to match?', a: 'The number of columns (and compatible types) of the original SELECT.' },
      { q: 'What is the real fix?', a: 'Parameterised queries, so input is always data and never SQL.' },
    ],
    challenges: ['sqli-login-bypass', 'fix-sql-injection'],
    terms: ['sql-injection', 'owasp-top-10'],
    refs: [
      { label: 'OWASP: SQL Injection', url: 'https://owasp.org/www-community/attacks/SQL_Injection' },
      { label: 'PortSwigger Web Security Academy: SQL injection', url: 'https://portswigger.net/web-security/sql-injection' },
    ],
  },
  {
    date: '2026-12-01', track: 'Forensics', topic: 'Forensic disk imaging and hash verification',
    summary: 'Investigators never work on the original disk. They take a bit-for-bit image, hash it, and work on copies, so anyone can later prove the evidence did not change.',
    steps: [
      'Image a USB stick or a test disk image with dc3dd, computing SHA-256 while imaging (hof= verifies the output file).',
      'Mount the image read-only through a loop device.',
      'List files, including deleted ones, with fls and recover one with icat.',
      'Change one byte in a copy and watch the hash change completely.',
    ],
    detect: [
      'Hashes recorded at acquisition, plus a chain-of-custody record, are what make evidence trustworthy in court.',
      'Write blockers (hardware or read-only mounts) stop the examiner\'s own machine from changing the evidence.',
    ],
    quiz: [
      { q: 'Why hash an image?', a: 'To prove later that the evidence is exactly what was collected: any change gives a different hash.' },
      { q: 'Why mount read-only?', a: 'Mounting read-write can change timestamps and journal data, altering evidence.' },
      { q: 'What does fls show that ls does not?', a: 'Deleted entries still present in the file system metadata.' },
    ],
    visuals: ['hash-avalanche'],
    terms: ['digital-forensics', 'chain-of-custody', 'hashing'],
    refs: [
      { label: 'NIST SP 800-86', url: 'https://csrc.nist.gov/pubs/sp/800/86/final' },
      { label: 'The Sleuth Kit', url: 'https://www.sleuthkit.org/sleuthkit/' },
    ],
  },
  {
    date: '2026-11-30', track: 'Defence', topic: 'Password hashing and salting',
    summary: 'Sites should never store passwords, only slow salted hashes of them. A salt makes identical passwords hash differently, and a slow algorithm such as Argon2id or bcrypt makes each guess expensive for an attacker who steals the database.',
    steps: [
      'Hash a few passwords with plain SHA-256 and notice identical passwords give identical hashes.',
      'Add a random salt per password and compare.',
      'Hash with bcrypt or Argon2id and time how long one hash takes.',
      'Crack your own unsalted MD5 hashes with John the Ripper and a wordlist to see why fast hashes are dangerous.',
    ],
    detect: [
      'Attackers use GPUs and wordlists against fast hashes; slow, memory-hard hashes cut their guesses per second dramatically.',
      'Salts stop precomputed rainbow tables but do not slow a targeted guess; the slow algorithm does that.',
    ],
    quiz: [
      { q: 'What does a salt protect against?', a: 'Precomputed tables and spotting users who share a password.' },
      { q: 'Why not SHA-256 for passwords?', a: 'It is designed to be fast, so attackers can try billions of guesses a second.' },
      { q: 'Name two good password hashing algorithms.', a: 'Argon2id and bcrypt (scrypt and PBKDF2 with high iterations are also accepted).' },
    ],
    challenges: ['salted-passwords'],
    visuals: ['hash-avalanche'],
    terms: ['hashing', 'salt', 'brute-force'],
    refs: [
      { label: 'OWASP Password Storage Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html' },
    ],
  },
]
