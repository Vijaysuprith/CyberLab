import { DATA_CHALLENGES } from './data'
import { DSA_CHALLENGES } from './dsa'
import { PLAN } from './plan'
// All challenge content lives here and in the per-challenge folders
// (starter.py / tests.py / solution.py). Later this moves to the Git content repo.

export type Domain = 'cyber' | 'data' | 'dsa' | 'cloud'
export type Side = 'attack' | 'defence' | 'forensics' | 'analysis' | 'ml' | 'ds' | 'algo' | 'cloud'
export type Kind = 'code' | 'patch' | 'lab' | 'investigate'
export type Level = 'Easy' | 'Medium' | 'Hard'

export interface Ref { label: string; url: string }
export interface Incident { name: string; year: string; text: string; url?: string }

export interface Challenge {
  slug: string
  title: string
  domain: Domain
  side: Side
  kind: Kind
  track: string
  level: Level
  points: number
  minutes: number
  attack?: Ref // MITRE ATT&CK technique (security challenges only)
  owasp?: string
  live: boolean
  summary: string
  lesson?: string[]
  hood?: { diagram?: 'hashing' | 'ssh' | 'sqli' | 'exfil'; text: string[] }
  task?: { statement: string[]; example?: string; rules: string[] }
  hints?: string[]
  flip?: { title: string; points: string[] }
  industry?: { incidents: Incident[]; tools: string[]; refs: Ref[] }
  editorial?: string[]
  visual?: string // id of an Algorithm Lab visualiser (#algo-<id>) that animates this idea
  terms?: string[] // glossary term ids worth reading first
  community?: { id: number; author: string; authorId: string; credit: string | null } // written in the in-app editor
  lab?: { target: string[] } // community lab: the simulated target, written in Python inside the tests
  evidence?: { name: string; csv: string; questions: Question[] } // community investigate: answers stay in the database
}

export interface Question { q: string; tolerance?: number }

export const SIDES: Record<Side, string> = {
  attack: 'Attack', defence: 'Defence', forensics: 'Forensics', analysis: 'Data analysis', ml: 'Machine learning', ds: 'Data structures', algo: 'Algorithms', cloud: 'Cloud',
}

export const DOMAINS: { id: Domain; name: string; short: string; blurb: string; live: boolean; sides: Side[]; daily: string }[] = [
  { id: 'cyber', name: 'Cybersecurity', short: 'Security', blurb: 'Attack sandboxed labs, write detections and investigate evidence.', live: true, sides: ['attack', 'defence', 'forensics'], daily: 'brute-force-detector' },
  { id: 'data', name: 'Data Science & ML', short: 'Data & ML', blurb: 'Clean real-looking data, find what it says and train models that hold up.', live: true, sides: ['analysis', 'ml'], daily: 'ml-spam-filter' },
  { id: 'dsa', name: 'Data Structures & Algorithms', short: 'DSA', blurb: 'Arrays, stacks, graphs and dynamic programming, with animations that show every step.', live: true, sides: ['ds', 'algo'], daily: 'dsa-two-sum' },
  { id: 'cloud', name: 'Cloud Computing', short: 'Cloud', blurb: 'Lock down access policies, fix configs and keep the bill in check.', live: true, sides: ['cloud'], daily: 'cloud-security-group-audit' },
]
export const domainOf = (id: string) => DOMAINS.find((d) => d.id === id) ?? DOMAINS[0]
export const KINDS: Record<Kind, string> = {
  code: 'Write code',
  patch: 'Fix the code',
  lab: 'Exploit the lab',
  investigate: 'Investigate',
}

export const TRACKS: { name: string; domain: Domain; blurb: string }[] = [
  { name: 'Networking basics', domain: 'cyber', blurb: 'Packets, ports, handshakes: what every attack rides on.' },
  { name: 'Web security', domain: 'cyber', blurb: 'Injection, sessions and the OWASP Top 10, from both sides.' },
  { name: 'Crypto & auth', domain: 'cyber', blurb: 'Hashing, salting, keys and logins done right.' },
  { name: 'Detection & logs', domain: 'cyber', blurb: 'Turn raw logs into alerts a SOC can act on.' },
  { name: 'Forensics', domain: 'cyber', blurb: 'Disks, memory and network captures: reconstruct what happened.' },
  { name: 'Malware analysis', domain: 'cyber', blurb: 'Headers, entropy and signatures: take a suspicious file apart safely.' },
  { name: 'Cloud & IoT security', domain: 'cyber', blurb: 'Leaked keys, default passwords and logs from the cloud and smart devices.' },
  { name: 'Data wrangling', domain: 'data', blurb: 'Messy sheets in, tidy tables out, with pandas.' },
  { name: 'Statistics', domain: 'data', blurb: 'Averages, spread and outliers: what the numbers really say.' },
  { name: 'Time series', domain: 'data', blurb: 'Sensor readings, sales and traffic over time: smooth, forecast, spot spikes.' },
  { name: 'Text & NLP', domain: 'data', blurb: 'Tokens, n-grams and TF-IDF: how computers read text.' },
  { name: 'Machine learning', domain: 'data', blurb: 'Train, evaluate and understand models, from scratch and with scikit-learn.' },
  { name: 'Deep learning basics', domain: 'data', blurb: 'Neurons, backprop, convolutions and attention, written in numpy.' },
  { name: 'Arrays & hashing', domain: 'dsa', blurb: 'Lists, dictionaries and sets: the tools behind most interview questions.' },
  { name: 'Stacks & queues', domain: 'dsa', blurb: 'Last in first out, first in first out, and where each one fits.' },
  { name: 'Linked lists', domain: 'dsa', blurb: 'Nodes and pointers: reverse, merge and find cycles.' },
  { name: 'Trees', domain: 'dsa', blurb: 'Binary trees, BSTs and tries: recursion made visible.' },
  { name: 'Balanced trees', domain: 'dsa', blurb: 'BST delete, AVL balance factors and rotations, red-black rules: trees that stay short.' },
  { name: 'Heaps', domain: 'dsa', blurb: 'Always know the smallest (or largest) item, in log time.' },
  { name: 'Searching & sorting', domain: 'dsa', blurb: 'Binary search, merge sort and the art of halving the problem.' },
  { name: 'Graphs', domain: 'dsa', blurb: 'Networks, grids and maps: BFS, DFS and shortest paths.' },
  { name: 'Strings', domain: 'dsa', blurb: 'Palindromes, pattern search and sliding windows over text.' },
  { name: 'Dynamic programming', domain: 'dsa', blurb: 'Solve each small problem once, remember it, build the big answer.' },
  { name: 'Greedy & intervals', domain: 'dsa', blurb: 'Take the best choice now, and prove it never hurts later.' },
  { name: 'Backtracking', domain: 'dsa', blurb: 'Try, check, undo: search every option without getting lost.' },
  { name: 'Identity & access', domain: 'cloud', blurb: 'Least privilege, roles and policies.' },
  { name: 'Infrastructure as code', domain: 'cloud', blurb: 'Configs that deploy the same way every time.' },
  { name: 'Cost & scale', domain: 'cloud', blurb: 'Right-size resources and read the bill.' },
  { name: 'Networking & resilience', domain: 'cloud', blurb: 'Firewall rules, failover and uptime you can actually promise.' },
]

// Content batches: each packs/*.ts file default-exports a Challenge[] (code in ./<slug>/*.py). Packs load on demand,
// per field (the field is in the file name: b3-dsa-..., b2-data-..., b1-ml-...), so the main bundle stays small.
// Until a pack arrives, its challenges show as plan.ts rows; loadPacks swaps the real ones in and bumps the version.
const PACK_LOADERS = import.meta.glob<{ default: Challenge[] }>('./packs/*.ts')
const packDomain = (path: string): Domain => {
  const f = path.split('/').pop()!.split('-')[1]
  return f === 'cyber' ? 'cyber' : f === 'dsa' ? 'dsa' : f === 'cloud' ? 'cloud' : 'data'
}
export const slugDomain = (slug: string): Domain =>
  slug.startsWith('cyber-') ? 'cyber' : slug.startsWith('dsa-') ? 'dsa' : slug.startsWith('cloud-') ? 'cloud' : /^(data|ml|ts|nlp|dl)-/.test(slug) ? 'data' : 'cyber'

export const CHALLENGES: Challenge[] = [
  {
    slug: 'brute-force-detector',
    title: 'Catch an SSH brute-force attack',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Medium',
    points: 200,
    minutes: 30,
    attack: { label: 'T1110.001 Password Guessing', url: 'https://attack.mitre.org/techniques/T1110/001/' },
    live: true,
    summary: 'Read an sshd auth log and flag every IP that fails to log in too often, too fast.',
    lesson: [
      'Any server with SSH open to the internet receives a steady stream of login attempts from bots trying common usernames and passwords. One failed login means nothing: people mistype. Fifty failures from one address in a minute is an attack.',
      'Detection rules capture that difference with two numbers: a threshold (how many failures) and a window (how much time). Tools like fail2ban, and the alert rules inside a SIEM, are built on exactly this idea. You will write the core of one.',
      'The trick is the sliding window: you cannot just count all failures per IP for the whole day, or a user who mistypes once an hour gets banned by evening.',
    ],
    hood: {
      diagram: 'ssh',
      text: [
        'The attacker opens a TCP connection to port 22, the SSH handshake sets up encryption, and then the client sends a username and password. sshd checks them and writes one line per attempt to the auth log (/var/log/auth.log on Debian/Ubuntu, /var/log/secure on RHEL).',
        'Each line carries the time, the result (Failed or Accepted), the username tried and the source IP. That source IP is what you count on.',
      ],
    },
    task: {
      statement: [
        'Write detect_bruteforce(lines, threshold=5, window=60). lines is a list of log lines in time order.',
        'Return a sorted list of source IPs that have at least threshold failed logins whose first and last attempt are at most window seconds apart.',
      ],
      example:
        '2026-12-03T10:00:00 sshd[812]: Failed password for root from 203.0.113.7 port 50000 ssh2\n2026-12-03T10:00:05 sshd[812]: Failed password for root from 203.0.113.7 port 50001 ssh2\n... 4 more within 25 seconds ...\n\ndetect_bruteforce(lines)  ->  ["203.0.113.7"]',
      rules: [
        'Only lines containing "Failed password" count.',
        'Timestamps look like 2026-12-03T10:00:05 (no time zone).',
        'Skip lines you cannot parse instead of crashing.',
        'Standard library only.',
      ],
    },
    hints: [
      'Keep a separate list of recent failure times for each IP.',
      'When a new failure arrives, drop the times that are more than window seconds older than it. collections.deque makes dropping from the left cheap.',
      'After trimming, if the IP still has threshold or more times in its deque, add it to a set of flagged IPs. Return sorted(flagged).',
    ],
    flip: {
      title: 'How attackers slip under this rule',
      points: [
        'Low and slow: 4 attempts a minute stays under a 5-per-minute threshold forever.',
        'Password spraying: one password tried against many usernames, so failures per username stay low (T1110.003).',
        'Botnets rotate source IPs, so no single address crosses the threshold. Defenders respond by also counting per username and per subnet.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Mirai botnet',
          year: '2016',
          text: 'Infected hundreds of thousands of IoT devices by trying a short list of factory default usernames and passwords over Telnet, then used them for record-breaking DDoS attacks.',
        },
      ],
      tools: ['fail2ban', 'Elastic Security / Splunk alert rules', 'CrowdSec', 'sshd MaxAuthTries'],
      refs: [
        { label: 'MITRE ATT&CK T1110.001', url: 'https://attack.mitre.org/techniques/T1110/001/' },
        { label: 'fail2ban on GitHub', url: 'https://github.com/fail2ban/fail2ban' },
      ],
    },
    editorial: [
      'Use a dictionary from IP to a deque of failure timestamps. For each failed line, append the time, then pop from the left while the oldest entry is more than window seconds before the newest. If the deque length reaches threshold, the IP is flagged.',
      'Each timestamp enters and leaves a deque once, so the whole log is processed in O(n). Wrapping the parsing in try/except keeps one malformed line from killing your detector, which matters on real logs.',
    ],
  },
  {
    slug: 'salted-passwords',
    title: 'Store passwords with salted PBKDF2',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Easy',
    points: 100,
    minutes: 20,
    attack: { label: 'T1110.002 Password Cracking', url: 'https://attack.mitre.org/techniques/T1110/002/' },
    live: true,
    summary: 'Replace a single SHA-256 with a salted, slow key-derivation function and a constant-time check.',
    lesson: [
      'Servers should never store passwords, only something derived from them. When the database leaks, and many do, attackers try to reverse those values by guessing billions of passwords per second on GPUs.',
      'A plain SHA-256 fails twice. It is fast, so guessing is cheap. And it is unsalted, so two users with the same password get the same hash, and precomputed tables crack them all at once.',
      'The fix: add a random salt per user, and use a deliberately slow function such as PBKDF2, bcrypt or Argon2id that repeats the work many thousands of times.',
    ],
    hood: {
      diagram: 'hashing',
      text: [
        'PBKDF2 runs HMAC-SHA256 over the password and salt, then feeds the output back in, again and again. 100,000 rounds take a fraction of a second for one login, but multiply the attacker\'s cost by 100,000 for every guess.',
        'The salt is not secret. It is stored next to the hash so the server can recompute it at login; its job is to make every user\'s hash unique.',
      ],
    },
    task: {
      statement: [
        'Write hash_password(password) that returns "pbkdf2_sha256$<iterations>$<salt hex>$<hash hex>".',
        'Write verify_password(password, stored) that returns True only if the password matches that stored string.',
      ],
      example: 'h = hash_password("hunter2")\n# pbkdf2_sha256$100000$9f2c...e1$5b7a...04\nverify_password("hunter2", h)   ->  True\nverify_password("Hunter2", h)   ->  False',
      rules: [
        'Use hashlib.pbkdf2_hmac with SHA-256 and at least 100,000 iterations.',
        'Generate a fresh salt of at least 16 bytes with os.urandom for every hash.',
        'verify_password reads the iterations and salt from the stored string.',
        'Compare with hmac.compare_digest.',
      ],
    },
    hints: [
      'os.urandom(16) gives 16 random bytes; .hex() turns bytes into text you can store.',
      'In verify_password, stored.split("$") gives you four parts. bytes.fromhex turns the salt back into bytes.',
      'Recompute pbkdf2_hmac with the stored salt and iterations, then hmac.compare_digest(new.hex(), stored_hash).',
    ],
    flip: {
      title: 'How attackers still crack weak passwords',
      points: [
        'Salting stops precomputed tables, not guessing: "password123" falls in seconds to a wordlist like rockyou.txt even with PBKDF2.',
        'Attackers tune Hashcat rules (append years, swap letters for digits) to match how people build passwords.',
        'That is why you also need length rules, breached-password checks and MFA.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'LinkedIn breach',
          year: '2012',
          text: 'About 6.5 million password hashes stored as unsalted SHA-1 were posted online and largely cracked; in 2016 the full set of roughly 117 million surfaced.',
        },
      ],
      tools: ['Argon2id (OWASP first choice)', 'bcrypt', 'PBKDF2 for FIPS environments', 'Hashcat / John the Ripper for audits'],
      refs: [
        { label: 'OWASP Password Storage Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html' },
        { label: 'Python hashlib docs', url: 'https://docs.python.org/3/library/hashlib.html' },
      ],
    },
    editorial: [
      'Store everything needed to verify inside one string: algorithm, iterations, salt and hash. That lets you raise the iteration count later; old hashes still verify because they carry their own count, and you rehash at the next successful login.',
      'compare_digest takes the same time whether the first byte or the last byte differs, so an attacker timing your responses learns nothing. In production, OWASP currently suggests far more PBKDF2 rounds than this exercise uses; check its cheat sheet.',
    ],
  },
  {
    slug: 'fix-sql-injection',
    title: 'Patch a SQL injection',
    domain: 'cyber',
    side: 'defence',
    kind: 'patch',
    track: 'Web security',
    level: 'Easy',
    points: 150,
    minutes: 20,
    attack: { label: 'T1190 Exploit Public-Facing Application', url: 'https://attack.mitre.org/techniques/T1190/' },
    owasp: 'A03:2021 Injection',
    live: true,
    summary: 'Two functions build SQL from user input. Make them safe without breaking a single feature.',
    lesson: [
      'SQL injection happens when user input is pasted into a SQL string. The database cannot tell your code from the attacker\'s text, so a quote character in the input ends your string and whatever follows runs as SQL.',
      'Escaping quotes by hand is fragile. The real fix is parameterised queries: you send the SQL with ? placeholders and the values separately, and the database driver guarantees values are treated only as data.',
    ],
    hood: {
      diagram: 'sqli',
      text: [
        'With an f-string, the input \' OR \'1\'=\'1 turns WHERE username = \'...\' into a condition that is true for every row.',
        'With a placeholder, the driver sends the statement and the value in separate parts of the protocol. The value \' OR \'1\'=\'1 is just a strange username that matches nobody.',
      ],
    },
    task: {
      statement: [
        'find_user and search_users build SQL by pasting input into strings. Rewrite both to use ? placeholders.',
        'Every legitimate search must still return the same results, including a user whose name contains an apostrophe.',
      ],
      example: "find_user(conn, \"vijay\")            ->  (2, 'vijay', 'vijay@lab.local')\nfind_user(conn, \"' OR '1'='1\")      ->  None\nsearch_users(conn, \"vi\")            ->  [(2, 'vijay'), (3, 'vidya')]",
      rules: ['Use sqlite3 parameters: conn.execute(sql, (value,)).', 'No f-strings, + or % to build SQL.', 'Keep the function names and return types.'],
    },
    hints: [
      'conn.execute("... WHERE username = ?", (username,)): note the trailing comma, it makes a one-item tuple.',
      'For the prefix search, the % wildcard has to be joined to the value inside SQL, not in Python string-building around the query.',
      "SQLite joins strings with ||, so LIKE ? || '%' works.",
    ],
    flip: {
      title: 'How attackers find injectable inputs',
      points: [
        'They send a single quote and watch for a database error or a changed page.',
        'Boolean tests (AND 1=1 vs AND 1=2) and timing tests reveal blind injection when nothing is shown.',
        'Tools like sqlmap automate this, which is why every input on a public site gets tested within days.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'MOVEit Transfer',
          year: '2023',
          text: 'The CL0P group exploited a SQL injection flaw (CVE-2023-34362) in this file-transfer product to steal data from hundreds of organisations.',
          url: 'https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-158a',
        },
      ],
      tools: ['Parameterised queries / ORMs', 'Static analysis (Semgrep, CodeQL)', 'sqlmap for testing your own apps', 'WAF as a backup, never the fix'],
      refs: [
        { label: 'OWASP SQL Injection Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html' },
        { label: 'PortSwigger: SQL injection', url: 'https://portswigger.net/web-security/sql-injection' },
      ],
    },
    editorial: [
      'Both fixes are one line each: keep the SQL text constant and pass the input as a parameter. The LIKE search puts the wildcard in SQL with ? || \'%\', so the user\'s text can never add its own SQL.',
      'Bonus: % and _ inside the prefix still act as wildcards. Escape them with ESCAPE \'\\\' if exact prefix matching matters.',
    ],
  },
  {
    slug: 'sqli-login-bypass',
    title: 'Log in as admin without the password',
    domain: 'cyber',
    side: 'attack',
    kind: 'lab',
    track: 'Web security',
    level: 'Easy',
    points: 100,
    minutes: 15,
    attack: { label: 'T1190 Exploit Public-Facing Application', url: 'https://attack.mitre.org/techniques/T1190/' },
    owasp: 'A03:2021 Injection',
    live: true,
    summary: 'A lab login page builds its SQL from your input. Get into the admin dashboard and capture the flag.',
    lesson: [
      'This is the attacker\'s view of the bug you patch in "Patch a SQL injection". The login page checks credentials with one query, and the query is built by pasting your input between quotes.',
      'If you can make the WHERE clause true without knowing the password, the database returns the admin row and the app logs you in. The lab shows the exact query the server runs, so you can watch your input change it.',
    ],
    hood: {
      diagram: 'sqli',
      text: [
        'The server runs: SELECT id, username FROM users WHERE username = \'<your username>\' AND password = \'<your password>\'.',
        'In SQL, -- starts a comment: everything after it is ignored. AND binds tighter than OR, which matters when you inject an OR.',
      ],
    },
    task: {
      statement: [
        'Log in to the lab target as admin. You do not know the password.',
        'The admin dashboard shows a flag like CC{...}. Paste it below to complete the lab.',
      ],
      rules: ['Attack only the lab target on this page.', 'Watch the query preview as you type.'],
    },
    hints: [
      'Type a single quote in the username and look at the query and the server\'s error.',
      'You can close the username string yourself, then comment out the rest of the query.',
      "Username: admin' --   with any password.",
    ],
    flip: {
      title: 'How defenders stop and spot this',
      points: [
        'Parameterised queries make the injection impossible (you fixed this in the Patch challenge).',
        'Store password hashes and compare in code, so the password never appears in SQL at all.',
        'Detect: web logs with quotes, -- or UNION in the username field are a strong alert signal.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'MOVEit Transfer',
          year: '2023',
          text: 'Attackers used SQL injection against an internet-facing file transfer app to reach sensitive data at scale.',
          url: 'https://www.cisa.gov/news-events/cybersecurity-advisories/aa23-158a',
        },
      ],
      tools: ['Burp Suite', 'sqlmap', 'OWASP ZAP'],
      refs: [{ label: 'PortSwigger lab: login bypass', url: 'https://portswigger.net/web-security/sql-injection/lab-login-bypass' }],
    },
    editorial: [
      "Username admin' -- closes the string after admin, and -- comments out the password check. The query becomes WHERE username = 'admin', which returns the admin row.",
      "' OR '1'='1 in the username field does not work here: AND binds tighter than OR, so the clause becomes username = '' OR ('1'='1' AND password = '...'), which is still false. Put it in the password field instead and every row matches; the app logs you in as the first row, which here happens to be admin.",
    ],
  },
  {
    slug: 'dns-exfil-hunt',
    title: 'Find the data leaving over DNS',
    domain: 'cyber',
    side: 'forensics',
    kind: 'investigate',
    track: 'Forensics',
    level: 'Medium',
    points: 200,
    minutes: 25,
    attack: { label: 'T1048 Exfiltration Over Alternative Protocol', url: 'https://attack.mitre.org/techniques/T1048/' },
    live: true,
    summary: 'A Zeek connection log from a small office. One host is quietly sending data out. Find it.',
    lesson: [
      'After attackers get in, they usually want data out. Firewalls block most outbound ports, but DNS (port 53) is almost always allowed, because nothing works without it. That makes it a favourite channel for smuggling data.',
      'Normal DNS lookups are tiny: under a few hundred bytes, mostly to the company\'s own resolver. Exfiltration looks different: huge transfers, long sessions, straight to an outside server.',
    ],
    hood: {
      diagram: 'exfil',
      text: [
        'Zeek watches network traffic and writes one conn.log line per connection: who talked to whom, on which port, how many bytes each way and for how long.',
        'You do not need packet contents to spot exfiltration. Bytes out versus bytes in, the destination and the port often tell the whole story.',
      ],
    },
    task: {
      statement: ['Use the log viewer to answer four questions. Sort columns, filter, and group by destination to see totals.'],
      rules: ['All addresses are from private or documentation ranges.', 'Answers are checked automatically.'],
    },
    hints: [
      'Sort by bytes out, largest first.',
      'Compare the destination of the big transfers with where normal DNS goes (10.0.0.2 is the office resolver).',
      'Group by destination and read the total bytes out for the suspicious server. 1 MB = 1,000,000 bytes.',
    ],
    flip: {
      title: 'How attackers hide exfiltration better',
      points: [
        'Real DNS tunnels (iodine, dnscat2) split data into many small queries through the normal resolver, so no single connection looks big.',
        'They throttle to blend with business hours, or use HTTPS to cloud storage that the company already trusts.',
        'Defenders answer with per-host byte baselines, query length and entropy checks, and blocking direct DNS to the internet.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['Zeek', 'Wireshark', 'Suricata', 'RITA (beacon and DNS tunnel detection)'],
      refs: [
        { label: 'Zeek conn.log reference', url: 'https://docs.zeek.org/en/master/logs/conn.html' },
        { label: 'MITRE ATT&CK T1048', url: 'https://attack.mitre.org/techniques/T1048/' },
      ],
    },
    editorial: [
      'Sorting by bytes out shows four connections of 11 to 13 MB, all from 10.0.4.23 to 198.51.100.77 on TCP port 53. Legitimate DNS from the same host goes to 10.0.0.2 over UDP and is about 70 bytes.',
      'Grouping by destination gives 48,322,436 bytes, about 48 MB. Next steps in a real case: isolate 10.0.4.23, image its disk and memory, and block 198.51.100.77 at the edge.',
    ],
  },
  ...DATA_CHALLENGES,
  ...DSA_CHALLENGES,
  // Planned challenges: listed so students can see the path ahead.
  ...([
    ['xss-comment-wall', 'Steal a session with stored XSS', 'attack', 'lab', 'Web security', 'Medium'],
    ['arp-spoof-detect', 'Detect ARP spoofing on a LAN', 'defence', 'code', 'Networking basics', 'Medium'],
    ['tcp-handshake', 'Read a TCP handshake in a capture', 'forensics', 'investigate', 'Networking basics', 'Easy'],
    ['port-scan-detector', 'Flag a port scan in firewall logs', 'defence', 'code', 'Networking basics', 'Easy'],
    ['jwt-none-alg', 'Forge a token with alg: none', 'attack', 'lab', 'Web security', 'Hard'],
    ['yara-first-rule', 'Write your first YARA rule', 'defence', 'code', 'Detection & logs', 'Easy'],
    ['file-carving', 'Carve deleted JPEGs from a disk image', 'forensics', 'investigate', 'Forensics', 'Medium'],
    ['volatility-pslist', 'Find a hidden process in a memory dump', 'forensics', 'investigate', 'Forensics', 'Hard'],
    ['data-join-sales', 'Join two tables without losing rows', 'analysis', 'code', 'Data wrangling', 'Easy'],
    ['data-ab-test', 'Decide if an A/B test really won', 'analysis', 'code', 'Statistics', 'Medium'],
    ['ml-overfitting', 'Catch a model that memorised the data', 'ml', 'investigate', 'Machine learning', 'Medium'],
    ['ml-kmeans-scratch', 'Write k-means from scratch', 'ml', 'code', 'Machine learning', 'Hard'],
  ] as const).map(([slug, title, side, kind, track, level]) => ({
    slug,
    title,
    domain: (side === 'analysis' || side === 'ml' ? 'data' : 'cyber') as Domain,
    side,
    kind,
    track,
    level,
    points: level === 'Easy' ? 100 : level === 'Medium' ? 200 : 300,
    minutes: 0,
    live: false,
    summary: '',
  })),
]

// Content plan rows that have no built challenge yet show as "coming soon".
const BUILT = new Set(CHALLENGES.map((c) => c.slug))
for (const [slug, title, side, kind, track, level] of PLAN) {
  if (BUILT.has(slug)) continue
  CHALLENGES.push({
    slug, title, side, kind, track, level,
    domain: slugDomain(slug),
    points: level === 'Easy' ? 100 : level === 'Medium' ? 200 : 300,
    minutes: 0, live: false, summary: '',
  })
}

/** a track's address: #track-<slug> */
export const trackSlug = (name: string) => name.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const DAILY_SLUG = 'brute-force-detector'
export const bySlug = (s: string) => CHALLENGES.find((c) => c.slug === s)

const loaded = new Map<string, Promise<void>>()
const subs = new Set<() => void>()
let version = 0
export const packsStore = {
  get: () => version,
  subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f) } },
}
/** Load the packs for these fields (all fields when left out) and swap their challenges in. */
export function loadPacks(domains?: Domain[]): Promise<void> {
  const want = Object.keys(PACK_LOADERS).filter((p) => !domains || domains.includes(packDomain(p)))
  return Promise.all(want.map((p) => {
    let job = loaded.get(p)
    if (!job) {
      job = PACK_LOADERS[p]().then((m) => {
        for (const c of m.default) {
          const at = CHALLENGES.findIndex((x) => x.slug === c.slug)
          if (at >= 0) CHALLENGES[at] = c // a built challenge always wins over its plan row or a community draft
          else CHALLENGES.push(c)
        }
        version++
        subs.forEach((f) => f())
      }).catch(() => { loaded.delete(p) })
      loaded.set(p, job)
    }
    return job
  })).then(() => undefined)
}
export const packsReady = (d: Domain) => Object.keys(PACK_LOADERS).filter((p) => packDomain(p) === d).every((p) => loaded.has(p))
