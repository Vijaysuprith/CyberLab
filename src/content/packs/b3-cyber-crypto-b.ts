import type { Challenge } from '../challenges'

// Batch 3, Crypto & auth and Detection & logs: six challenges (code in ../<slug>/*.py).
export default [
  {
    slug: 'cyber-dictionary-attack',
    title: 'Crack unsalted hashes with a wordlist',
    domain: 'cyber',
    side: 'attack',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Easy',
    points: 100,
    minutes: 20,
    attack: { label: 'T1110.002 Password Cracking', url: 'https://attack.mitre.org/techniques/T1110/002/' },
    owasp: 'A02:2021 Cryptographic Failures',
    live: true,
    summary: 'A leaked table of unsalted password hashes lands in your lap during a college CTF. Hash a small wordlist and match every password you can.',
    lesson: [
      'Picture the security club at an invented campus, NIT Rourkela, running its yearly capture-the-flag. One challenge hands you a tiny database dump: a list of SHA-256 hashes, one per account, with no salt. Your job is to show how fast weak passwords fall.',
      'When a site stores a password it should store only a slow, salted hash. This dump did neither. Because the hashes are unsalted, the same password always gives the same hash, so you can hash each word in a list once and compare it against every hash at the same time. Because the hash is fast (plain SHA-256), you can try millions of guesses a second.',
      'This is a dictionary attack: you do not try every possible string, you try a curated list of likely passwords. Real attackers use lists such as rockyou, built from past breaches. In this lab you only ever crack hashes of invented test passwords, from a small wordlist written into the task.',
    ],
    hood: {
      diagram: 'hashing',
      text: [
        'A hash function such as SHA-256 is one-way: given a password it is quick to compute the digest, but given the digest there is no formula to get the password back. So cracking is not reversing the maths, it is guessing the input and checking.',
        'The attack turns that around cheaply. Put every target digest in a set. Walk the wordlist, hash each candidate once with hashlib, and ask "is this digest in the set?". A set membership test is O(1) on average, so one pass over the wordlist cracks as many hashes as it can, no matter how many targets there are.',
        'Salting is what breaks this. A random salt per user means the same password gives a different hash for each account, so the attacker can no longer test one guess against the whole table at once. A slow function (PBKDF2, bcrypt, Argon2id) then makes each of those guesses cost thousands of times more.',
      ],
    },
    task: {
      statement: [
        'Write crack_hashes(hashes, wordlist, algo="sha256"). hashes is a list of lowercase hex digests, all made with the same algo ("md5", "sha1" or "sha256"). wordlist is a list of candidate passwords.',
        'Return a dict mapping each hash you cracked to its password. Leave hashes you cannot crack out of the dict entirely.',
      ],
      example:
        'import hashlib\nwords = ["letmein", "cricket", "monsoon99"]\nh = hashlib.sha256(b"cricket").hexdigest()\ncrack_hashes([h], words)\n  ->  {"1134e4f4a1...": "cricket"}   # the full digest maps to the word',
      rules: [
        'Use hashlib.new(algo, candidate.encode()).hexdigest() to hash a candidate.',
        'Hash each candidate once and test it against all the target hashes.',
        'Only crack hashes whose password is in the given wordlist; standard library only.',
      ],
    },
    hints: [
      'Put the target hashes in a set so you can test membership quickly.',
      'Loop over the wordlist, not over the hashes: hash each word once, then check if that digest is one of the targets.',
      'When a word\'s digest is in the set, record cracked[digest] = word. You can stop early once every target is found.',
    ],
    flip: {
      title: 'How defenders stop this',
      points: [
        'Add a random salt per user, so one guess no longer tests the whole table at once and precomputed rainbow tables are useless.',
        'Use a slow key-derivation function (Argon2id, bcrypt, PBKDF2 with a high work factor) so each guess costs thousands of times more.',
        'Screen new passwords against a breached-password list and require length, so the weak candidates a wordlist contains never get stored in the first place.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'LinkedIn password leak',
          year: '2012',
          text: 'About 6.5 million LinkedIn passwords stored as unsalted SHA-1 were posted to a Russian forum and many were cracked within days. In 2016 a far larger set, about 117 million email and password pairs from the same 2012 breach, was put up for sale.',
          url: 'https://techcrunch.com/2016/05/18/117-million-linkedin-emails-and-passwords-from-a-2012-hack-just-got-posted-online/',
        },
      ],
      tools: ['Hashcat', 'John the Ripper', 'SecLists wordlists', 'Have I Been Pwned (Pwned Passwords)'],
      refs: [
        { label: 'MITRE ATT&CK T1110.002 Password Cracking', url: 'https://attack.mitre.org/techniques/T1110/002/' },
        { label: 'OWASP Password Storage Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html' },
        { label: 'Python hashlib docs', url: 'https://docs.python.org/3/library/hashlib.html' },
      ],
    },
    editorial: [
      'Build a set from the target hashes, then make a single pass over the wordlist. For each candidate compute hashlib.new(algo, word.encode()).hexdigest() and, if that digest is in the set, record it. One hash per word, one cheap lookup, so the whole attack is O(w) hash operations for a wordlist of w words, whatever the number of targets.',
      'This is exactly why unsalted fast hashes are unsafe for passwords. A salt would force you to re-hash every word for every user, and a slow function would make each of those hashes cost much more. The weakness here is the storage choice, not the length of your wordlist.',
    ],
    terms: ['hashing', 'salt', 'brute-force', 'password-spraying'],
  },
  {
    slug: 'cyber-password-entropy',
    title: 'Estimate how guessable a password is',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Easy',
    points: 100,
    minutes: 20,
    owasp: 'A07:2021 Identification and Authentication Failures',
    live: true,
    summary: 'Write a small strength meter that scores a password in bits from the character classes it uses, and gives a flat zero to anything on a common-password list.',
    lesson: [
      'A student-run fintech society at an invented campus, PES University, is building a sign-up page. They want a quick strength meter: a green bar for strong, red for weak. You will write the number behind that bar.',
      'A rough way to score a password is its entropy in bits: how many guesses, roughly, an attacker trying every combination would need. More character types (lowercase, uppercase, digits, symbols) make the alphabet bigger, and a longer password multiplies that up. But none of that saves a password that is simply on everyone\'s guess list, so a password found in a common-password set is scored zero.',
      'Be honest about the limits. Real estimators such as zxcvbn are far smarter: they spot "P@ssw0rd" as "password" with swaps, catch keyboard walks like "qwerty", dates and repeats, and would rate many "complex-looking" passwords as weak. This lab teaches the idea with a simple, testable rule, not a production meter.',
    ],
    hood: {
      text: [
        'The rule for this lab: work out the alphabet size from the classes the password uses. Lowercase letters contribute 26, uppercase 26, digits 10, and any other character (symbols, spaces, anything else) 33. Add up the ones that appear. The estimate is length times log2(alphabet size), because each position could have been any of that many characters.',
        'So "chai" (4 lowercase) scores 4 * log2(26) = 18.8 bits, while "Monsoon@2024" uses all four classes (26+26+10+33 = 95) and scores 12 * log2(95) = 78.8 bits. A long passphrase wins easily: it is length, not punctuation, that drives the number up.',
        'The common-list check overrides everything. If the password, lowercased, is in the provided set of breached or common passwords, it returns 0.0, because an attacker guessing from that list finds it almost at once no matter how many classes it mixes.',
      ],
    },
    task: {
      statement: [
        'Write estimate_entropy(password, common=()). common is a set of common or breached passwords.',
        'Return the estimate in bits, rounded to 1 decimal place, as a float. Return 0.0 for a password whose lowercase form is in common, and 0.0 for an empty password.',
      ],
      example:
        'estimate_entropy("chai")                         ->  18.8\nestimate_entropy("Monsoon@2024")                 ->  78.8\nestimate_entropy("cricket", {"cricket"})         ->  0.0',
      rules: [
        'Alphabet size: lowercase +26, uppercase +26, digits +10, anything else +33; add only the classes that appear.',
        'Entropy is round(length * log2(alphabet_size), 1).',
        'The common-list check is case-insensitive and overrides the score; standard library only (math).',
      ],
    },
    hints: [
      'Use flags: does the password contain any lowercase letter, any uppercase, any digit, any other character? Add the matching sizes.',
      'math.log2 gives log base two. Multiply by len(password) and round to one decimal.',
      'Check the common list first: if password.lower() is in the set, return 0.0 before doing any maths.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Bit-counting assumes random choices. People do not choose randomly, so "P@ssw0rd" looks strong to this meter but is near the top of every cracking list.',
        'Cracking tools apply rules (swap a for @, append a year, capitalise the first letter) that match exactly how humans "complicate" a base word, collapsing the real search space.',
        'That is why a blocklist of breached passwords, plus length over complexity and MFA, protects far better than a complexity meter alone.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['zxcvbn (Dropbox)', 'Have I Been Pwned Pwned Passwords API', 'NIST SP 800-63B guidance', 'KeePassXC / Bitwarden generators'],
      refs: [
        { label: 'NIST SP 800-63B password guidance', url: 'https://pages.nist.gov/800-63-4/sp800-63b/passwords/' },
        { label: 'zxcvbn: Low-Budget Password Strength Estimation (USENIX Security 2016)', url: 'https://www.usenix.org/conference/usenixsecurity16/technical-sessions/presentation/wheeler' },
        { label: 'OWASP Authentication Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html' },
      ],
    },
    editorial: [
      'Decide the alphabet from which classes appear, sum their sizes, then return round(len(password) * math.log2(alphabet), 1). The common-list check comes first and short-circuits to 0.0, case-insensitively, because membership of that list beats any amount of apparent complexity.',
      'The work is O(n) in the password length to scan the classes, plus a single set lookup. Modern guidance (NIST SP 800-63B) has moved away from forced composition rules towards length and breached-password screening, which is exactly why the common-list override matters more than the class count.',
    ],
    terms: ['brute-force', 'hashing', 'password-spraying'],
  },
  {
    slug: 'cyber-cert-expiry',
    title: 'Find certificates about to expire',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    summary: 'An inventory of TLS certificates has one job for you: list every certificate that has already expired or will expire within a warning window, soonest first.',
    lesson: [
      'A small SaaS start-up in Pune runs a handful of services, each behind its own TLS certificate. Certificates do not last forever: each has a not_after date, the last day a browser or client will trust it. Miss a renewal and the service simply stops working for everyone, even though nothing was attacked.',
      'The fix is boring and effective: a job that reads the certificate inventory every morning and warns the on-call engineer about anything expiring soon. You will write the core of that job: given the inventory and today\'s date, return what needs attention, with the most urgent first.',
      'This is unglamorous but it is where real outages come from. Treat an expired certificate as an availability incident waiting to happen, and give the team enough days of warning to renew calmly.',
    ],
    hood: {
      text: [
        'Each certificate carries a validity window with two dates, not_before and not_after. Clients reject it outside that window. For this task you only need not_after, the expiry date, as an ISO string like "2027-01-15".',
        'Work out days_left as (not_after - today) in whole days. A certificate needs attention when days_left is at most the warning window: that single test covers both "expires soon" (small positive days_left) and "already expired" (negative days_left). Sorting by days_left ascending then puts the most urgent, including anything already past, at the top.',
        'datetime.date.fromisoformat parses an ISO date, and subtracting two date objects gives a timedelta whose .days is exactly the whole-day gap. No time zones or clock times are involved here, which keeps the arithmetic clean.',
      ],
    },
    task: {
      statement: [
        'Write expiring_soon(certs, today, within_days=30). certs is a list of dicts like {"host": "mail.example.com", "not_after": "2027-01-15"}. today is an ISO date string.',
        'Return a list of dicts [{"host": ..., "days_left": N}] for every certificate that has expired or expires within within_days days (the window edge is inclusive). days_left is (not_after - today) in whole days and may be negative. Sort soonest-to-expire first, breaking ties by host.',
      ],
      example:
        'certs = [{"host": "a.example.com", "not_after": "2026-12-20"},\n         {"host": "b.example.org", "not_after": "2026-12-10"}]\nexpiring_soon(certs, "2026-12-17", within_days=30)\n  ->  [{"host": "b.example.org", "days_left": -7},\n       {"host": "a.example.com", "days_left": 3}]',
      rules: [
        'Use datetime.date.fromisoformat to parse the dates.',
        'Include a certificate when days_left <= within_days (so already-expired certs are always included).',
        'Sort by (days_left, host); standard library only.',
      ],
    },
    hints: [
      'Parse today once, then parse each certificate\'s not_after inside the loop.',
      'days_left = (not_after - today).days. Keep the certificate if days_left <= within_days.',
      'Build a list of {"host", "days_left"} dicts, then sort with key=lambda r: (r["days_left"], r["host"]).',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'A warning list only helps if someone acts on it: attackers count on alert fatigue and renewals that slip, and an expired internal certificate can push teams into disabling validation "just to get back up", which is far worse.',
        'Expiry is about availability, not only trust. An attacker who can delay or block a renewal (or tamper with the clock on a host) can cause the same outage as a forgotten certificate.',
        'Defenders answer with automated issuance and renewal (ACME / Let\'s Encrypt), short-lived certificates, monitoring from outside the network, and Certificate Transparency logs to spot certificates they did not expect.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Ericsson expired certificate outage',
          year: '2018',
          text: 'On 6 December 2018 expired software certificates in Ericsson equipment knocked out data service for millions of O2 customers in the UK and SoftBank users in Japan, until the certificates were replaced.',
          url: 'https://techcrunch.com/2018/12/07/heres-what-caused-yesterdays-o2-and-softbank-outages/',
        },
        {
          name: 'Microsoft Teams outage',
          year: '2020',
          text: 'On 3 February 2020 Microsoft Teams went down for about three hours after Microsoft let an authentication certificate expire without renewing it.',
          url: 'https://www.techradar.com/news/microsoft-teams-outage-was-caused-by-a-really-embarrassing-oversight',
        },
      ],
      tools: ['Let\'s Encrypt / ACME (certbot)', 'OpenSSL (openssl x509 -enddate)', 'Prometheus blackbox exporter', 'crt.sh (Certificate Transparency search)'],
      refs: [
        { label: 'Let\'s Encrypt: DST Root CA X3 expiration (Sept 2021)', url: 'https://letsencrypt.org/docs/dst-root-ca-x3-expiration-september-2021/' },
        { label: 'Python datetime docs', url: 'https://docs.python.org/3/library/datetime.html' },
        { label: 'ssl.SSLSocket.getpeercert (reading not_after)', url: 'https://docs.python.org/3/library/ssl.html#ssl.SSLSocket.getpeercert' },
      ],
    },
    editorial: [
      'Parse today once with date.fromisoformat. For each certificate, parse not_after, compute days_left = (not_after - today).days, and keep it when days_left <= within_days. One test handles both the soon-to-expire and already-expired cases. Finally sort by (days_left, host) so the most urgent, negatives first, lead the list.',
      'The routine is O(n log n) for n certificates, dominated by the sort. In production you would read not_after straight from each live certificate, warn well before the edge (30 days is common), and page someone if a renewal has not happened inside that window.',
    ],
    terms: ['tls', 'encryption', 'asymmetric-encryption'],
  },
  {
    slug: 'cyber-merkle-root',
    title: 'Prove file integrity with a Merkle root',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Hash a list of evidence files into a single Merkle root the RFC 6962 way, so any later change to any file is obvious.',
    lesson: [
      'A digital forensics team at an invented lab, C-DAC Thiruvananthapuram, images a seized laptop and ends up with hundreds of files. For the evidence to stand up later, they must be able to prove nothing changed after collection. Hashing every file separately works but leaves a long list to protect. A Merkle tree folds all those hashes into one short value, the Merkle root.',
      'The idea: hash each file to get the leaves, then hash pairs of leaves to get parent nodes, then pair those, and so on up to a single root. Change one byte of one file and its leaf hash changes, which changes its parent, and the change ripples all the way to the root. So one 32-byte root commits to the exact content and order of every file.',
      'This is not a toy. Git names every commit by a hash of a tree of file hashes, and Certificate Transparency logs use exactly the RFC 6962 Merkle tree you are about to build, so browsers can check that a certificate was publicly logged.',
    ],
    hood: {
      text: [
        'RFC 6962 pins down the exact bytes so every implementation agrees. The hash of an empty list is SHA-256 of the empty string. A single leaf d hashes to SHA-256(0x00 || d): the 0x00 prefix marks it as a leaf. An internal node over a left and right subtree hashes to SHA-256(0x01 || left || right): the 0x01 prefix marks it as a node.',
        'Those distinct prefixes matter for security. Without them an attacker could present an internal node\'s two child hashes as if they were a single leaf\'s data and find two different inputs with the same root, a second-preimage attack. The 0x00 / 0x01 tags keep leaf hashes and node hashes in separate worlds.',
        'The tree is not always balanced. For n > 1 leaves, let k be the largest power of two strictly less than n (so k < n <= 2k). The first k leaves form the left subtree and the remaining n - k form the right. That rule makes the shape deterministic for any n, not just powers of two.',
      ],
    },
    task: {
      statement: [
        'Write merkle_root(blocks) where blocks is a list of bytes objects (the leaves, in order). Return the RFC 6962 Merkle Tree Hash as a lowercase hex string.',
        'Follow the three rules exactly: empty list is SHA-256 of the empty string; one leaf d is SHA-256(0x00 || d); n > 1 splits at the largest power of two below n and combines as SHA-256(0x01 || left || right).',
      ],
      example:
        'import hashlib\nmerkle_root([]) == hashlib.sha256(b"").hexdigest()   # e3b0c442...\nmerkle_root([b"alpha.log"])\n  ->  "6908fc29989116d63ed799ccd1130b2db7aaa8c630b2aa0f50200cbce38500be"\nmerkle_root([b"a", b"b"])   # SHA-256(0x01 || leaf_a || leaf_b)',
      rules: [
        'Prefix leaves with the byte 0x00 and internal nodes with 0x01 before hashing.',
        'For n > 1, k is the largest power of two < n; left is blocks[:k], right is blocks[k:].',
        'Work on raw bytes with hashlib.sha256; return the root as hex. Standard library only.',
      ],
    },
    hints: [
      'Write a helper that returns the raw 32-byte digest (not hex) so parents can hash their children\'s bytes directly; convert to hex only at the very end.',
      'Handle the base cases first: empty list, then a single leaf with the 0x00 prefix.',
      'For n > 1 find k by doubling from 1 while k*2 < n, then recurse on blocks[:k] and blocks[k:] and hash b"\\x01" + left + right.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'A root only proves integrity if the root itself is protected: an attacker who can rewrite the stored root along with the files leaves no trace, so the root must be signed, timestamped or published somewhere append-only.',
        'Hash agility matters. Merkle trees built on a broken hash (MD5, SHA-1) inherit its collision weaknesses, so the RFC fixes SHA-256; a downgrade to a weak hash reopens second-preimage tricks.',
        'Defenders publish roots to append-only logs (Certificate Transparency, signed Git tags, transparency logs) and keep chain-of-custody records, so a changed root is caught by someone other than the person holding the evidence.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'DigiNotar mis-issuance',
          year: '2011',
          text: 'A breach of the DigiNotar certificate authority led to at least 531 fraudulent certificates, including one used to intercept Gmail users in Iran. The incident drove the creation of Certificate Transparency, which uses RFC 6962 Merkle trees so mis-issued certificates can be spotted in public logs.',
          url: 'https://queue.acm.org/detail.cfm?id=2668154',
        },
      ],
      tools: ['Git (content-addressed object store)', 'Certificate Transparency logs', 'crt.sh', 'OpenSSL / hashlib'],
      refs: [
        { label: 'RFC 6962, section 2.1: Merkle Hash Trees', url: 'https://www.rfc-editor.org/rfc/rfc6962#section-2.1' },
        { label: 'Certificate Transparency: how CT works', url: 'https://certificate.transparency.dev/howctworks/' },
        { label: 'Python hashlib docs', url: 'https://docs.python.org/3/library/hashlib.html' },
      ],
    },
    editorial: [
      'Recurse on the list. Empty returns SHA-256(b""); one leaf returns SHA-256(b"\\x00" + leaf); otherwise find k, the largest power of two below n, hash the left k and the right n-k subtrees, and return SHA-256(b"\\x01" + left + right). Keep the recursion in raw digest bytes and only call .hex() on the final root.',
      'Each leaf is hashed once and each internal node once, so the work is O(n) hashes with recursion depth O(log n). The two prefix bytes are not decoration: drop them and the tree becomes vulnerable to second-preimage attacks, which is why RFC 6962 writes them into the specification.',
    ],
    terms: ['hashing', 'digital-forensics', 'chain-of-custody', 'tls'],
  },
  {
    slug: 'cyber-shamir-secret',
    title: 'Split a secret with Shamir sharing',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'Implement Shamir Secret Sharing over a prime field: split a secret into n shares so that any k rebuild it, using Lagrange interpolation at x=0 with a modular inverse.',
    lesson: [
      'A student blockchain society at an invented campus, IIIT Hyderabad, holds one master key that signs everything. Giving it to one person is too risky, and giving a full copy to each of five is five ways to leak it. They want: split the key so any three of the five officers together can rebuild it, but any two learn nothing at all.',
      'Adi Shamir solved this in 1979. The trick: a polynomial of degree k-1 is pinned down by exactly k points. Hide the secret as the constant term of a random degree k-1 polynomial, hand each person one point (x, f(x)) on the curve, and any k points let you reconstruct the whole polynomial and read the secret at x=0. With only k-1 points, every possible secret is still equally likely, so fewer than k shares reveal nothing.',
      'To keep the maths exact, all of it is done modulo a prime, in a finite field. This is real infrastructure: the kind of threshold scheme that guards HSM backups and root keys, where no single person should ever hold the whole secret.',
    ],
    hood: {
      text: [
        'Work in GF(p) for a prime p (this lab uses the Mersenne prime 2**127 - 1). To split, pick random coefficients a1..a(k-1) in [0, p) and set a0 = secret, giving f(x) = a0 + a1*x + ... mod p. Each share is (i, f(i) mod p) for i = 1..n. The secret is f(0) = a0.',
        'To recover from any k shares, interpolate back to x=0. Lagrange interpolation says f(0) = sum over each share j of y_j times the product over m != j of (0 - x_m) / (x_j - x_m). Every one of those divisions is in the field, so a / b means a times the modular inverse of b.',
        'The modular inverse is the one step that trips people up. In Python 3.8+ pow(b, -1, p) returns b^-1 mod p directly (it works in Pyodide too). Plain integer division with // gives the wrong answer in a field, which is the bug you must fix.',
      ],
    },
    task: {
      statement: [
        'Write split_secret(secret, n, k, prime=PRIME) returning a list of n (x, y) tuples, with x from 1..n and y = f(x) mod prime for a random degree k-1 polynomial whose constant term is the secret.',
        'Write recover_secret(shares, prime=PRIME) that rebuilds the secret from k shares via Lagrange interpolation at x=0, using a modular inverse for every division.',
      ],
      example:
        'shares = split_secret(987654321, n=5, k=3)\nrecover_secret(shares[:3])    ->  987654321\nrecover_secret(shares[2:5])   ->  987654321   # any 3 of the 5 work',
      rules: [
        'Use the secrets module for the random coefficients.',
        'Do every division as a multiply by pow(denominator, -1, prime).',
        'recover_secret must work for any k-subset of the shares; standard library only.',
      ],
    },
    hints: [
      'Split: coeffs = [secret] + [secrets.randbelow(prime) for _ in range(k-1)], then each share is (x, sum(a * x**power) % prime) for x in 1..n.',
      'Recover: for each share j build num = product of (-x_m) and den = product of (x_j - x_m) over m != j, all mod prime.',
      'Combine with the inverse: term = y_j * num % prime * pow(den, -1, prime) % prime; sum the terms mod prime. Never use // in the field.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'The maths is sound, but the reconstruction moment is the weak point: the full secret exists in memory on one machine when k shares are combined, so attackers target that host, not the shares.',
        'Shamir sharing gives confidentiality, not integrity: a dishonest shareholder can submit a wrong share and silently corrupt the result. Verifiable secret sharing (Feldman, Pedersen) adds commitments so bad shares are caught.',
        'Operational slips undo it: shares stored together, a reused or non-random polynomial, or a weak prime. Defenders separate custody, use vetted libraries and audited ceremonies.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'DNSSEC root key ceremony',
          year: '2010',
          text: 'ICANN protects the backup of the DNSSEC root key-signing key with a secret-sharing scheme: the recovery material is split among seven trusted community representatives, and at least five must come together to restore it, so no single person can.',
          url: 'https://www.schneier.com/blog/archives/2010/07/dnssec_root_key.html',
        },
      ],
      tools: ['Hashicorp Vault (Shamir unseal keys)', 'ssss (Shamir Secret Sharing command line)', 'HSM key ceremonies', 'Python secrets module'],
      refs: [
        { label: 'Shamir, How to Share a Secret, CACM 22(11), 1979', url: 'https://dl.acm.org/doi/10.1145/359168.359176' },
        { label: 'Python pow() with modular inverse', url: 'https://docs.python.org/3/library/functions.html#pow' },
        { label: 'Wikipedia: Shamir\'s Secret Sharing', url: 'https://en.wikipedia.org/wiki/Shamir%27s_secret_sharing' },
      ],
    },
    editorial: [
      'Split builds a polynomial with the secret as its constant term and random field elements above it, then evaluates it at x = 1..n. Recover is Lagrange interpolation specialised to x=0: for each share form the numerator product of the other -x values and the denominator product of the x differences, then multiply by the modular inverse of the denominator and sum, all mod p.',
      'Splitting is O(n*k) field operations and recovery is O(k^2). The whole scheme rests on doing division in the field: pow(den, -1, prime) is the modular inverse, and swapping it for integer // is the classic bug, because // does not undo multiplication modulo a prime. Any k shares interpolate to the same constant term, which is the secret.',
    ],
    terms: ['encryption', 'asymmetric-encryption', 'incident-response'],
  },
  {
    slug: 'cyber-ioc-matcher',
    title: 'Match logs against a list of IOCs',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Easy',
    points: 100,
    minutes: 25,
    attack: { label: 'T1071 Application Layer Protocol', url: 'https://attack.mitre.org/techniques/T1071/' },
    live: true,
    summary: 'A threat-intel feed gives you bad IPs, domains and file hashes. Scan a batch of log events and flag every one that matches, handling case and sub-domains properly.',
    lesson: [
      'A fresh SOC analyst at an invented managed-security firm in Bengaluru starts most mornings the same way: a threat-intelligence feed drops a list of indicators of compromise (IOCs) such as known-bad IP addresses, command-and-control domains and malware file hashes, and the job is to check whether anything in the company\'s logs touched them.',
      'An IOC is just an observable that, if it shows up in your environment, suggests trouble. Feeds publish them in standard formats (STIX over TAXII, CISA advisories) so tools can ingest them automatically. You will write the matcher at the heart of that check: given today\'s events and today\'s IOCs, return every hit.',
      'The detail that separates a useful matcher from a noisy one is normalisation. Domains and hashes must match regardless of letter case, a bad domain should also catch its sub-domains, and an IOC of one type must not accidentally match a value sitting in a different field. Get those right and you cut both misses and false alarms.',
    ],
    hood: {
      text: [
        'Each event is a record with some of these fields: src_ip and dst_ip (the two ends of a connection), domain (a name looked up or visited) and sha256 (a file hash seen on a host). Each IOC is a {type, value} pair where type is "ip", "domain" or "sha256".',
        'Matching is per type. An IP IOC matches if its value equals the event\'s src_ip or dst_ip. A domain IOC matches if the event\'s domain equals it, or is a sub-domain of it, meaning the domain ends with "." + value, compared in lowercase. A sha256 IOC matches the event\'s sha256 compared in lowercase.',
        'The sub-domain rule needs the dot boundary. "panel.bad-c2.example" is a sub-domain of "bad-c2.example", but "notbad-c2.example" is not, even though it ends with the same letters. Checking endswith("." + value) rather than a bare suffix is what keeps look-alike domains from raising false alerts.',
      ],
    },
    task: {
      statement: [
        'Write match_iocs(events, iocs). events is a list of dicts with any of src_ip, dst_ip, domain, sha256. iocs is a list of {"type", "value"} dicts with type in {"ip", "domain", "sha256"}.',
        'Return a list of {"event": i, "type": t, "value": v} dicts, one per (event, IOC) match, with no duplicates, sorted by (event index, type, value).',
      ],
      example:
        'events = [{"dst_ip": "198.51.100.23", "domain": "panel.bad-c2.example"}]\niocs = [{"type": "ip", "value": "198.51.100.23"},\n        {"type": "domain", "value": "bad-c2.example"}]\nmatch_iocs(events, iocs)\n  ->  [{"event": 0, "type": "domain", "value": "bad-c2.example"},\n       {"event": 0, "type": "ip", "value": "198.51.100.23"}]',
      rules: [
        'Compare domains and hashes case-insensitively; a domain IOC also matches sub-domains via endswith("." + value).',
        'An IOC type only looks at its own fields (an ip IOC never matches a domain field).',
        'No duplicate matches; sort by (event, type, value). Standard library only.',
      ],
    },
    hints: [
      'Loop over events with enumerate, and for each event loop over the IOCs, branching on ioc["type"].',
      'For a domain, lowercase both sides and test dom == value or dom.endswith("." + value). For a hash, lowercase both and compare.',
      'Collect matches in a set of (event_index, type, value) tuples to drop duplicates, then return them as sorted dicts.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'IOCs are brittle by nature: attackers rotate domains and IPs constantly (fast-flux, domain generation algorithms) and recompile malware so its hash changes, so a feed is always a little behind.',
        'They hide inside trusted services (cloud storage, popular CDNs, legitimate SaaS) whose IPs and domains you cannot simply blocklist, and they encrypt or tunnel traffic to avoid leaving a clean indicator.',
        'Defenders answer by also hunting on behaviour (TTPs in MITRE ATT&CK), not just atomic indicators, and by enriching matches with context before alerting a human.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'SUNBURST / SolarWinds indicators',
          year: '2020',
          text: 'After the SolarWinds supply-chain compromise became public in December 2020, FireEye released indicators and countermeasures on GitHub, including the beaconing domain avsvmcloud.com, so defenders worldwide could scan their DNS and network logs for matches.',
          url: 'https://isc.sans.edu/diary/SolarWinds+Breach+Used+to+Infiltrate+Customer+Networks+%28Solarigate%29/26884',
        },
      ],
      tools: ['MISP (threat-intel sharing)', 'CISA Automated Indicator Sharing (STIX/TAXII)', 'Sigma / YARA rules', 'SIEM watchlists (Splunk, Elastic)'],
      refs: [
        { label: 'MITRE ATT&CK T1071 Application Layer Protocol', url: 'https://attack.mitre.org/techniques/T1071/' },
        { label: 'CISA: How Automated Indicator Sharing works', url: 'https://www.cisa.gov/topics/cyber-threats-and-advisories/information-sharing/automated-indicator-sharing-ais' },
        { label: 'OASIS STIX 2.1 specification', url: 'https://docs.oasis-open.org/cti/stix/v2.1/stix-v2.1.html' },
      ],
    },
    editorial: [
      'For each event and each IOC, branch on the IOC type and test only the relevant fields: ip against src_ip and dst_ip, domain against a lowercased equality-or-sub-domain check, sha256 against a lowercased hash compare. Collect hits as (event_index, type, value) tuples in a set to kill duplicates, then emit them as dicts sorted by that same tuple.',
      'With e events and c indicators the scan is O(e*c), which is fine for a daily batch; a large feed would index IOCs by type in dicts or sets for O(1) lookups. The real engineering is in the matching rules: case-folding and the dot-boundary sub-domain test are what keep the alert queue honest.',
    ],
    terms: ['ioc', 'log', 'siem', 'soc', 'mitre-attack', 'incident-response'],
  },
] satisfies Challenge[]
