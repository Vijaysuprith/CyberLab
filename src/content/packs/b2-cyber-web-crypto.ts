import type { Challenge } from '../challenges'

// Batch 2, Web security and Crypto & auth: nine challenges (code in ../<slug>/*.py).
export default [
  {
    slug: 'cyber-login-rate-limit',
    title: 'Rate-limit a login endpoint with a token bucket',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Web security',
    level: 'Medium',
    points: 200,
    minutes: 30,
    attack: { label: 'T1110.001 Password Guessing', url: 'https://attack.mitre.org/techniques/T1110/001/' },
    owasp: 'A07:2021 Identification and Authentication Failures',
    live: true,
    summary: 'The hostel portal lets anyone try passwords as fast as they can type. Add a token bucket so each account gets a small burst and then a slow, steady trickle.',
    lesson: [
      'The hostel portal shows your mess bill, gate-pass requests and Wi-Fi quota. Its /login page answers every request instantly, so a script on one laptop can try thousands of passwords against a classmate\'s account before the warden has finished his tea.',
      'The fix is not to lock accounts forever after five mistakes (then anyone can lock out anyone). Instead, give each account a bucket of tokens. Every attempt spends one token, tokens drip back at a fixed rate, and when the bucket is empty the server answers 429 Too Many Requests. A student who mistypes twice never notices; a script trying a million guesses gets about one try a minute.',
      'This is the token bucket algorithm. The same idea sits behind API gateways and the rate limits on almost every public API you will call during placement season projects.',
    ],
    hood: {
      text: [
        'A bucket is just two numbers per key: how many tokens it holds (a float) and when it was last updated. You do not need a timer that adds tokens every second. When a request arrives at time now, add (now - last) * refill_rate tokens, cap the total at capacity, set last = now, and then decide.',
        'The capacity sets the burst (how many attempts in a row are fine) and the refill rate sets the long-run speed. With capacity 5 and one token every 60 seconds, an attacker running for 100 minutes gets 5 + 100 = 105 guesses, no matter how fast the script is.',
        'The HTTP status 429 Too Many Requests is defined in RFC 6585, and the response may carry a Retry-After header saying how long to wait. That is what retry_after computes: the time until the bucket holds one whole token again.',
      ],
    },
    task: {
      statement: [
        'Complete the class LoginRateLimiter(capacity, refill_rate). Each key (for example "ravi|203.0.113.7") has its own bucket that starts full.',
        'allow(key, now) returns True and spends one token if the bucket has at least one, otherwise False. retry_after(key, now) returns 0.0 if an attempt is allowed now, otherwise the seconds until one token is back.',
      ],
      example:
        'rl = LoginRateLimiter(5, 1/60)\n[rl.allow("ravi", 0.0) for _ in range(6)]  ->  [True, True, True, True, True, False]\nrl.allow("ravi", 60.0)                     ->  True\nrl.retry_after("ravi", 60.0)               ->  60.0',
      rules: [
        'Tokens refill continuously at refill_rate per second and never go above capacity.',
        'A blocked attempt costs nothing: it does not spend a token or reset the clock.',
        'If now is earlier than the last time seen for a key, add no tokens.',
        'now is a float in seconds; standard library only.',
      ],
    },
    hints: [
      'Store [tokens, last_time] per key in a dict, and create a full bucket the first time a key is seen.',
      'Before deciding, refill: tokens = min(capacity, tokens + (now - last) * refill_rate), but only when now > last.',
      'allow: if tokens >= 1, subtract 1 and return True. retry_after: (1 - tokens) / refill_rate when tokens < 1.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Rotating source IPs: if the key is only the IP address, a botnet gets a fresh bucket per address. Key on the username as well, or on both.',
        'Password spraying (T1110.003): one common password against thousands of usernames stays under any per-account limit. Defenders also watch total failures across all accounts.',
        'Finding an unprotected path: a mobile API, an old login endpoint or a password reset form that checks passwords without the same limiter.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'iBrute and Find My iPhone',
          year: '2014',
          text: 'A proof-of-concept tool called iBrute was published on GitHub to guess Apple ID passwords through the Find My iPhone service, which reportedly did not limit login attempts. Its authors said Apple patched the gap on 1 September 2014.',
          url: 'https://www.engadget.com/2014-09-01-find-my-iphone-exploit.html',
        },
      ],
      tools: ['nginx limit_req (leaky bucket)', 'Amazon API Gateway throttling (token bucket)', 'fail2ban', 'Cloudflare and other WAF rate-limiting rules'],
      refs: [
        { label: 'OWASP Top 10 2021: A07 Identification and Authentication Failures', url: 'https://owasp.org/Top10/2021/A07_2021-Identification_and_Authentication_Failures/' },
        { label: 'AWS docs: API Gateway throttling uses the token bucket algorithm', url: 'https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-throttling.html' },
        { label: 'nginx: ngx_http_limit_req_module', url: 'https://nginx.org/en/docs/http/ngx_http_limit_req_module.html' },
        { label: 'RFC 6585, section 4: 429 Too Many Requests', url: 'https://datatracker.ietf.org/doc/html/rfc6585#section-4' },
      ],
    },
    editorial: [
      'Keep a dict from key to [tokens, last]. On every call, refill lazily from the elapsed time (only if time moved forward), cap at capacity, then spend a token if one is there. retry_after uses the same refill and returns the time for the missing fraction of a token: (1 - tokens) / refill_rate.',
      'Each call is O(1) time, and memory is O(k) for k keys seen. In production you would store buckets in Redis with an expiry so idle keys disappear, and compare tokens with a small tolerance because floating-point refills rarely land exactly on 1.0.',
    ],
    terms: ['brute-force', 'password-spraying', 'api'],
  },
  {
    slug: 'cyber-mass-assignment-fix',
    title: 'Fix mass assignment in a profile update',
    domain: 'cyber',
    side: 'defence',
    kind: 'patch',
    track: 'Web security',
    level: 'Easy',
    points: 100,
    minutes: 15,
    owasp: 'API3:2023 Broken Object Property Level Authorization',
    live: true,
    summary: 'The fest ticketing site copies every field from the Edit profile form onto your account, including role and wallet_balance. Allow-list the fields a student may change.',
    lesson: [
      'The college fest has a ticketing site where you buy passes and keep a small wallet balance. The Edit profile page has four boxes: name, bio, city and phone. The back end saves them with one convenient loop that copies every submitted field onto the account object.',
      'Nothing stops a student from opening the browser\'s developer tools and adding role=admin or wallet_balance=99999 to the request. The loop copies those too. This is mass assignment (also called autobinding or object injection): the framework binds request fields to object properties the user was never meant to control.',
      'The fix is an allow-list. Decide which fields the form may change and copy only those. Hiding the field in the HTML is not a fix, because the attacker writes the request themselves.',
    ],
    hood: {
      text: [
        'A form submission is just a request body such as name=Ananya&bio=hi&role=admin. The server parses it into a dictionary, and setattr(profile, key, value) turns any key into an attribute write. Python will happily set role, is_admin, or even __class__.',
        'Frameworks make this easy on purpose: Rails, Django forms, Spring and ASP.NET can all bind a whole request to a model in one line. Each also has a way to say which fields are bindable (strong parameters, a fields list, a DTO). Mass assignment bugs appear when that list is missing or too wide.',
      ],
    },
    task: {
      statement: [
        'update_profile(profile, form) must copy only the fields in EDITABLE = {"name", "bio", "city", "phone"} from form onto profile.',
        'Return a sorted list of the field names in form that were ignored, so the caller can log them.',
      ],
      example:
        'update_profile(p, {"bio": "Robotics club", "role": "admin", "is_admin": True})\n  -> ["is_admin", "role"]\np.bio -> "Robotics club"    p.role -> "student"    p.is_admin -> False',
      rules: [
        'Field names must match exactly (no lowercasing or trimming).',
        'Ignored fields must not change the object or add new attributes.',
        'Do not change the Profile class.',
      ],
    },
    hints: [
      'The loop is not the problem; what it trusts is.',
      'Check each key against EDITABLE before calling setattr.',
      'for key, value in form.items(): if key in EDITABLE: setattr(profile, key, value) else: ignored.append(key). Return sorted(ignored).',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'They read API responses and JavaScript bundles to learn the real property names (isAdmin, role_id, verified) and try each one in the update request.',
        'They look for a second endpoint (sign-up, admin import, a mobile API) that binds the same model without the allow-list.',
        'They try nested objects such as {"profile": {"role": "admin"}} or {"account": {...}} when the framework binds related models.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'GitHub mass assignment',
          year: '2012',
          text: 'Egor Homakov used a mass assignment flaw in a Rails form to add his public key to the rails/rails repository on GitHub and push a harmless commit, after Rails maintainers had dismissed his report about unsafe defaults. GitHub fixed the flaw and suspended, then restored, his account.',
          url: 'https://www.helpnetsecurity.com/2012/03/05/programmer-hacks-github-to-prove-a-point/',
        },
      ],
      tools: ['Rails strong parameters', 'Django ModelForm fields lists', 'DTOs / Pydantic models for request bodies', 'Burp Suite (to add hidden fields when testing)'],
      refs: [
        { label: 'OWASP Mass Assignment Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/Mass_Assignment_Cheat_Sheet.html' },
        { label: 'OWASP API Security Top 10 2023 (API3 Broken Object Property Level Authorization)', url: 'https://owasp.org/www-project-api-security/' },
        { label: 'GitHub blog: Responsible Disclosure Policy (March 2012)', url: 'https://blog.github.com/2012-03-05-responsible-disclosure-policy' },
      ],
    },
    editorial: [
      'Keep the loop and add one membership test: copy a key only if it is in EDITABLE, otherwise record it in an ignored list. Return sorted(ignored). An allow-list fails safe: a new sensitive field added to Profile next year is protected automatically, which a block-list of "dangerous" names would not do.',
      'It is O(n) time for n submitted fields and O(n) space for the ignored list. In a real app the same idea is a request schema (a DTO) that only has the editable fields, so extra fields are dropped before they reach the model.',
    ],
    terms: ['least-privilege', 'owasp-top-10', 'api'],
  },
  {
    slug: 'cyber-url-parser-confusion',
    title: 'Exploit URL parser confusion with the @ trick',
    domain: 'cyber',
    side: 'attack',
    kind: 'code',
    track: 'Web security',
    level: 'Medium',
    points: 200,
    minutes: 25,
    attack: { label: 'T1190 Exploit Public-Facing Application', url: 'https://attack.mitre.org/techniques/T1190/' },
    owasp: 'A10:2021 Server-Side Request Forgery (SSRF)',
    live: true,
    summary: 'A redirect check only asks whether the URL starts with the trusted site. Work out where a URL really points, then build one that passes the check and lands somewhere else.',
    lesson: [
      'The fest site has a login page that sends you back where you came from: /login?next=https://fest.college.example/tickets. To stop open redirects, a senior added a quick check: the next URL must start with https://fest.college.example. It looks airtight.',
      'URLs have an optional userinfo part before an @: https://user@host/. Everything before the @ is a username, and the browser connects to whatever comes after it. So https://fest.college.example@evil.example/ starts with the trusted text, yet it takes the student to evil.example.',
      'Bugs like this happen whenever two pieces of code read the same URL differently: here, a string check and the browser\'s real URL parser. You will write a small parser that finds the real host, and then craft the bypass, all on strings inside the page.',
    ],
    hood: {
      text: [
        'RFC 3986 defines the authority part of a URL as [ userinfo "@" ] host [ ":" port ]. The authority starts after // and ends at the first /, ? or #. An @ inside the path, query or fragment is just data, so https://good.example/x@evil.example still goes to good.example.',
        'Python\'s urllib.parse.urlsplit takes the host from after the last @ in the authority, lowercases it and drops the port. Browsers follow the WHATWG URL Standard, which agrees on these cases but differs on others, for example a backslash after the host is treated like a / by browsers for http and https URLs. Every such difference is a chance for a check and a fetch to disagree.',
        'RFC 3986 also says the user:password form of userinfo is deprecated and that userinfo crafted to look like a trusted domain should be shown distinctly to users.',
      ],
    },
    task: {
      statement: [
        'real_host(url) returns the host (lowercase, without port or userinfo) that an HTTP client connects to. For IPv6 literals like [2001:db8::1], return the address without brackets.',
        'bypass(trusted, evil) returns a URL that starts with "https://" + trusted but whose real host is evil (evil may carry a :port).',
      ],
      example:
        'real_host("https://fest.college.example@evil.example/login")  ->  "evil.example"\nreal_host("https://good.example/x@evil.example")              ->  "good.example"\nbypass("fest.college.example", "evil.example")\n  ->  "https://fest.college.example@evil.example/"',
      rules: [
        'The authority ends at the first /, ? or # after the scheme.',
        'Inside the authority the host starts after the last @.',
        'Your real_host must agree with urllib.parse.urlsplit(url).hostname on ordinary http(s) URLs.',
        'Practise only on the strings in this page; never on a real site.',
      ],
    },
    hints: [
      'Split the URL into scheme, authority and the rest before you look for @.',
      'authority = everything after :// up to the first of /, ? or #. Then host_port = authority.rpartition("@")[2].',
      'Strip the port with partition(":") (unless the host starts with [), lowercase it, and for the bypass put the trusted name in the userinfo: f"https://{trusted}@{evil}/".',
    ],
    flip: {
      title: 'How defenders catch this',
      points: [
        'Parse first, then compare: urlsplit(url).hostname == trusted (or membership in an allow-list), never startswith or "in" on the raw string.',
        'Use the same parser for checking and fetching, or re-serialise the parsed URL and use that string, so the two cannot disagree.',
        'Reject URLs that carry userinfo at all, and log rejected redirect targets: a stream of @ in next= parameters is a clear signal.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'A New Era of SSRF (Orange Tsai)',
          year: '2017',
          text: 'At Black Hat USA and DEF CON 25, Orange Tsai showed that URL parsers in popular languages and libraries disagree about the same URL, and used those disagreements to get past SSRF protections.',
          url: 'https://infocondb.org/con/black-hat/black-hat-usa-2017/a-new-era-of-ssrf-exploiting-url-parser-in-trending-programming-languages',
        },
        {
          name: 'Claroty and Snyk URL parsing study',
          year: '2022',
          text: 'Researchers compared 16 URL parsing libraries, grouped the inconsistencies into types such as scheme, slash and backslash confusion, and reported eight vulnerabilities in third-party libraries.',
          url: 'https://claroty.com/team82/research/exploiting-url-parsing-confusion',
        },
      ],
      tools: ['Python urllib.parse', 'WHATWG URL parser (browsers, Node.js URL)', 'Burp Suite', 'Semgrep rules for startswith-based URL checks'],
      refs: [
        { label: 'RFC 3986, section 3.2: Authority', url: 'https://datatracker.ietf.org/doc/html/rfc3986#section-3.2' },
        { label: 'OWASP Top 10 2021: A10 Server-Side Request Forgery', url: 'https://owasp.org/Top10/2021/A10_2021-Server-Side_Request_Forgery_%28SSRF%29/' },
        { label: 'Snyk: URL confusion vulnerabilities in the wild', url: 'https://snyk.io/blog/url-confusion-vulnerabilities/' },
        { label: 'Python docs: urllib.parse', url: 'https://docs.python.org/3/library/urllib.parse.html' },
      ],
    },
    editorial: [
      'Cut the string in stages, the way the grammar does: drop the scheme and ://, take the authority up to the first /, ? or #, keep what follows the last @, then remove a [IPv6] bracket pair or a :port and lowercase. The bypass is the mirror image: put the trusted name where the parser expects a username, f"https://{trusted}@{evil}/".',
      'real_host is O(n) in the URL length with O(n) extra space for the slices. The lasting lesson is about defence: once you know where the host really is, the safe check is to parse and compare whole hostnames.',
    ],
    terms: ['vulnerability', 'exploit', 'owasp-top-10'],
  },
  {
    slug: 'cyber-blind-sqli',
    title: 'Extract a secret with boolean blind SQL injection',
    domain: 'cyber',
    side: 'attack',
    kind: 'code',
    track: 'Web security',
    level: 'Hard',
    points: 300,
    minutes: 45,
    attack: { label: 'T1190 Exploit Public-Facing Application', url: 'https://attack.mitre.org/techniques/T1190/' },
    owasp: 'A03:2021 Injection',
    live: true,
    summary: 'A sign-up page only answers "username taken" or "available", but it pastes your input into SQL. Ask it yes/no questions until it spells out the admin password.',
    lesson: [
      'The practice lab has a fest sign-up page with a live check: type a username and it says Taken or Available. Behind it is SELECT 1 FROM users WHERE username = \'<your text>\', built by pasting strings. It never shows query results or errors, so classic UNION tricks have nothing to print into.',
      'But one bit is enough. admin\' AND 1=1 -- says Taken, admin\' AND 1=2 -- says Available. Swap 1=1 for any condition, such as "the first character of the admin password has a code above 77", and the page answers that question. This is boolean-based blind SQL injection.',
      'Asking about each character one value at a time is slow. Binary search halves the range with every question, so a printable character (95 possibilities) takes about 7 requests. Everything here runs against an in-memory SQLite database defined in the tests.',
    ],
    hood: {
      text: [
        'Your payload closes the string literal with a quote, adds AND <condition>, and starts a comment with -- so the original closing quote is ignored. The row for admin is returned only when the condition is true, which flips the page between Taken and Available.',
        'A subquery reads the secret: (SELECT password FROM users WHERE username=\'admin\'). length(...) gives its size, substr(x, i, 1) gives one character, and SQLite\'s unicode() gives that character\'s code point as a number you can compare with <= mid.',
        'Comparing numbers avoids quoting trouble: if you instead compared with a guessed character, a quote in the secret would break your SQL, and LIKE would treat % and _ as wildcards.',
      ],
    },
    task: {
      statement: [
        'Write extract_secret(username_taken, target="admin", max_len=64). username_taken(text) runs the vulnerable query and returns True or False.',
        'Return the password of the user called target. It is printable ASCII (codes 32 to 126) and at most max_len characters long.',
      ],
      example:
        'username_taken("ravi")                    ->  True\nusername_taken("admin\' AND 1=2 --")      ->  False\nextract_secret(username_taken)            ->  "Fest2026!Backstage"',
      rules: [
        'Use only the username_taken function you are given.',
        'Use about 7 queries per character: the hidden tests count them.',
        'If target contains a quote, double it inside SQL string literals.',
        'This is a practice lab inside the page. Never point this at a real website.',
      ],
    },
    hints: [
      'Start with a question you know the answer to: target\' AND 1=1 -- should be True and target\' AND 1=2 -- False.',
      'Find the length with a binary search on length((SELECT password FROM users WHERE username=\'admin\')) <= mid.',
      'For each position i, binary search lo=32, hi=126 on unicode(substr((SELECT ...), i, 1)) <= mid, then chr(lo).',
    ],
    flip: {
      title: 'How defenders catch this',
      points: [
        'Parameterised queries remove the bug: with WHERE username = ? the input is data and AND, quotes and -- have no meaning.',
        'The traffic pattern is loud: hundreds of near-identical requests from one client, each with substr, unicode, ASCII or length and a changing number. WAF rules and rate limits flag this.',
        'Database logs and query monitoring show the same query shape with growing nested SELECTs; alert on SQL syntax appearing in a username field.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'TalkTalk data breach',
          year: '2015',
          text: 'Attackers used SQL injection against old web pages TalkTalk had inherited from Tiscali and took data from nearly 157,000 customer accounts. The UK ICO fined TalkTalk a then-record £400,000 in 2016.',
          url: 'https://techcrunch.com/2016/10/06/uk-data-watchdog-issues-record-fine-for-isp-talktalks-2015-data-breach/',
        },
      ],
      tools: ['sqlmap (boolean-based blind technique)', 'Burp Suite Intruder', 'OWASP ZAP', 'Parameterised queries (sqlite3 ?, psycopg %s)'],
      refs: [
        { label: 'OWASP: Blind SQL Injection', url: 'https://owasp.org/www-community/attacks/Blind_SQL_Injection' },
        { label: 'sqlmap wiki: Techniques', url: 'https://github.com/sqlmapproject/sqlmap/wiki/Techniques' },
        { label: 'OWASP SQL Injection Prevention Cheat Sheet', url: 'https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html' },
      ],
    },
    editorial: [
      'Build one helper, ask(condition), that sends target\' AND condition --. Binary search the length over [0, max_len], then binary search each character\'s code over [32, 126] using unicode(substr(subquery, i, 1)) <= mid. Escape quotes in target by doubling them.',
      'For a secret of length n with an alphabet of size A, this takes about log2(max_len) + n * log2(A) queries, roughly 7n here, against about A/2 per character for a linear guess. Time is dominated by the queries; extra memory is O(n) for the answer.',
    ],
    terms: ['sql-injection', 'binary-search', 'exploit'],
  },
  {
    slug: 'cyber-caesar-crack',
    title: 'Crack a Caesar cipher by letter frequency',
    domain: 'cyber',
    side: 'attack',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Every letter of a message was shifted by the same secret amount. Score all 26 shifts against English letter frequencies and pick the one that reads like English.',
    lesson: [
      'Someone in your class group chat is passing notes that look like Phhw ph qhdu wkh fdqwhhq. It is a Caesar cipher: every letter moved forward by the same number of places, here 3. Suetonius wrote that Julius Caesar used exactly this shift of three for private letters.',
      'There are only 26 possible shifts, so you could try them all and read each one. A program cannot read, but it can count. English uses e, t, a and o far more often than q, x and z, so the right shift is the one whose letter counts look most like English.',
      'Guessing "the most common letter is e" works on long essays but fails on short or odd messages. Comparing the whole distribution with a chi-squared score is a small step up that keeps working.',
    ],
    hood: {
      text: [
        'Encryption maps each letter x (0 to 25) to (x + k) mod 26 and leaves digits, spaces and punctuation alone. Decryption is (x - k) mod 26. The key space is 26, which is why Caesar is a puzzle, not a cipher.',
        'For each candidate shift, decrypt, count letters, and compute chi-squared = sum over letters of (observed - expected)^2 / expected, where expected = total letters * English frequency. The right shift gives the smallest value because its counts sit close to English; wrong shifts put lots of letters where English has few.',
      ],
    },
    task: {
      statement: [
        'Write crack_caesar(ciphertext) that returns (shift, plaintext): the shift 0-25 that was used to encrypt, and the decrypted text.',
        'shift_text(text, k) is already written for you: it moves letters k places forward and keeps everything else.',
      ],
      example: 'crack_caesar("Phhw ph qhdu wkh fdqwhhq.")  ->  (3, "Meet me near the canteen.")',
      rules: [
        'Keep upper and lower case as they were.',
        'Digits, spaces and punctuation are not shifted.',
        'Messages are English and at least a sentence or two long.',
      ],
    },
    hints: [
      'There are only 26 keys. Try each one.',
      'Write a score function: count the letters in a candidate plaintext and compare them with a table of English letter frequencies.',
      'Chi-squared: sum((count[l] - n*p[l])**2 / (n*p[l])). Return the k with the smallest score, and shift_text(ciphertext, -k).',
    ],
    flip: {
      title: 'How defenders catch this',
      points: [
        'Shift ciphers leave the letter distribution intact, so frequency analysis or a tool like CyberChef breaks them instantly; never rely on them to hide anything.',
        'ROT13 (shift 13) still shows up in malware and scripts to hide strings from simple keyword searches; scanners decode common rotations before matching.',
        'Real secrecy needs a modern cipher such as AES-GCM with a random key, where the output reveals nothing about letter frequencies.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Bernardo Provenzano\'s notes',
          year: '2006',
          text: 'The fugitive Sicilian Mafia boss, captured in 2006, wrote some messages in a variant of the Caesar cipher that replaced letters with numbers (A became 4, B became 5). Investigators broke them, which helped in his capture.',
          url: 'https://en.wikipedia.org/wiki/Caesar_cipher',
        },
        {
          name: 'ROT13 on Usenet',
          year: 'early 1980s',
          text: 'ROT13, a Caesar shift of 13, became a common way on Usenet to hide spoilers and punchlines. Everyone could undo it; the point was only that you had to choose to.',
          url: 'https://en.wikipedia.org/wiki/ROT13',
        },
      ],
      tools: ['CyberChef (ROT13 / ROT brute force)', 'dcode.fr Caesar solver', 'Python collections.Counter', 'quipqiup (substitution solver)'],
      refs: [
        { label: 'Wikipedia: Caesar cipher (history and breaking)', url: 'https://en.wikipedia.org/wiki/Caesar_cipher' },
        { label: 'The Register: Mafia boss\'s clueless crypto (2006)', url: 'https://www.theregister.co.uk/2006/04/19/mafia_don_clueless_crypto/' },
        { label: 'Wikipedia: Letter frequency', url: 'https://en.wikipedia.org/wiki/Letter_frequency' },
      ],
    },
    editorial: [
      'Try all 26 shifts. For each, decrypt with shift_text(ciphertext, -k), count letters with Counter, and score the counts with chi-squared against a table of English letter frequencies. Return the k with the lowest score and its plaintext.',
      'With n characters this is 26 decryptions and 26 scores, O(26n) = O(n) time and O(n) space for one candidate at a time. Frequency counting is the core of breaking every classical substitution cipher, including the Vigenère challenge next door.',
    ],
    terms: ['encryption', 'brute-force'],
  },
  {
    slug: 'cyber-vigenere-crack',
    title: 'Break a Vigenère cipher',
    domain: 'cyber',
    side: 'attack',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Hard',
    points: 300,
    minutes: 45,
    live: true,
    summary: 'A repeating keyword hides a long message from simple frequency counts. Find the key length with the index of coincidence, then crack each column like a Caesar cipher.',
    lesson: [
      'The cultural committee thinks it has outsmarted everyone: instead of one Caesar shift, it uses a keyword. With key LEMON the first letter is shifted by L, the second by E, the third by M, and so on, starting over after N. The letter e no longer encrypts to one fixed letter, so plain frequency counting fails.',
      'For about three hundred years people called this le chiffre indéchiffrable. Then in 1863 Friedrich Kasiski published a general method to break it, and Charles Babbage had broken a variant around 1854 without publishing. The weakness is the repetition: if the key has 5 letters, every 5th letter was shifted by the same amount.',
      'So the attack has two steps. First find the key length. Then split the letters into that many columns; each column is just a Caesar cipher, which you already know how to crack.',
    ],
    hood: {
      text: [
        'The index of coincidence (IC) is the chance that two letters picked at random from a text are the same: sum of c*(c-1) over the letter counts, divided by n*(n-1). English text scores about 0.066 because some letters are common; uniformly random letters score about 1/26 = 0.038.',
        'Split the ciphertext letters into L columns (every L-th letter). If L is the key length, each column was shifted by one letter, so it keeps English\'s uneven distribution and its IC is near 0.066. For a wrong L the columns mix several shifts and the IC drops towards 0.038. Multiples of the true length also score high, so take the smallest length that scores close to the best.',
        'William Friedman developed the index of coincidence in the 1920s. Once L is known, chi-squared scoring of each column against English frequencies gives one key letter per column.',
      ],
    },
    task: {
      statement: [
        'Write crack_vigenere(ciphertext, max_key_len=12) that returns (key, plaintext). key is in capitals and is the shortest key that works.',
        'Encryption shifts each A-Z/a-z letter by the current key letter (A=0, B=1, ...); the key position moves only on letters. vigenere_decrypt(text, key) is given.',
      ],
      example:
        'c = "Elq qhwxgfnw gaaztxfsr xif wa elq grxmzoe sexz..."   (key LEMON)\ncrack_vigenere(c)  ->  ("LEMON", "The cultural committee met in the seminar...")',
      rules: [
        'Key length is between 1 and max_key_len.',
        'Messages are English, several hundred letters long.',
        'Spaces, punctuation and case are kept; non-letters do not use up key letters.',
      ],
    },
    hints: [
      'Throw away non-letters and lowercase the rest before analysing; keep the original text for the final decrypt.',
      'For each L from 1 to max_key_len, average the index of coincidence of the L columns letters[i::L]. The true length (and its multiples) stand out near 0.066.',
      'Pick the smallest L whose average IC is within about 10% of the best. For each column, try all 26 shifts and keep the one with the lowest chi-squared against English; chr(65 + shift) is that key letter.',
    ],
    flip: {
      title: 'How defenders catch this',
      points: [
        'Any repeating key leaks its period through statistics; modern stream ciphers never repeat their keystream, and a key stream as long as the message (a one-time pad) is never reused.',
        'Cryptanalysts and tools such as CyberChef or dcode.fr run Kasiski and IC tests automatically, so classical ciphers only stop casual readers.',
        'Use authenticated encryption (AES-GCM, ChaCha20-Poly1305) with random keys from a library instead of designing your own scheme.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Confederate cipher disk',
          year: '1861-1865',
          text: 'In the American Civil War the Confederacy used a brass cipher disk to apply the Vigenère cipher, with key phrases such as "Manchester Bluff" and "Complete Victory". Union cryptanalysts regularly broke the messages.',
          url: 'https://en.wikipedia.org/wiki/Vigen%C3%A8re_cipher',
        },
        {
          name: 'Kasiski\'s method published',
          year: '1863',
          text: 'Friedrich Kasiski\'s book Die Geheimschriften und die Dechiffrir-Kunst gave the first published general method for finding the key length from repeated fragments in the ciphertext.',
          url: 'https://en.wikipedia.org/wiki/Friedrich_Kasiski',
        },
      ],
      tools: ['CyberChef (Vigenère decode)', 'dcode.fr Vigenère solver', 'Python collections.Counter', 'cryptool'],
      refs: [
        { label: 'Wikipedia: Vigenère cipher (history and cryptanalysis)', url: 'https://en.wikipedia.org/wiki/Vigen%C3%A8re_cipher' },
        { label: 'Wikipedia: Friedrich Kasiski', url: 'https://en.wikipedia.org/wiki/Friedrich_Kasiski' },
        { label: 'Wikipedia: Index of coincidence', url: 'https://en.wikipedia.org/wiki/Index_of_coincidence' },
      ],
    },
    editorial: [
      'Extract the letters. For each candidate length L compute the mean IC of letters[i::L]; choose the smallest L within 90% of the best mean, which avoids picking a multiple of the real length. Then solve each column with the Caesar chi-squared method and decrypt the original text with the recovered key.',
      'With n letters and maximum key length m, the IC scan is O(n*m) and the column solving is O(26n), so O(n*m) overall with O(n) extra space. Longer messages make both statistics sharper; with very short texts no method is reliable.',
    ],
    terms: ['encryption', 'brute-force'],
  },
  {
    slug: 'cyber-xor-key-recover',
    title: 'Recover a repeating-key XOR key',
    domain: 'cyber',
    side: 'attack',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Medium',
    points: 200,
    minutes: 35,
    attack: { label: 'T1140 Deobfuscate/Decode Files or Information', url: 'https://attack.mitre.org/techniques/T1140/' },
    live: true,
    summary: 'A config blob was XORed with a short repeating key. Find the key length with Hamming distances, then crack each byte of the key on its own.',
    lesson: [
      'During a college CTF you pull a strange config file out of a sample. It is not readable, but it is not random either. A favourite trick of malware authors and lazy developers alike is to XOR data with a short key repeated over and over. It hides strings from a quick look, and the same function both hides and reveals them.',
      'XOR with a repeating key is Vigenère for bytes. If the key is 4 bytes long, every 4th byte was XORed with the same key byte, so each of those columns is a single-byte XOR that you can break by trying all 256 values and keeping the one that looks most like English text.',
      'The interesting part is finding the key length without knowing the key. The trick uses the Hamming distance, the number of bits that differ between two byte strings.',
    ],
    hood: {
      text: [
        'XOR is its own inverse: (p ^ k) ^ k = p. Take two ciphertext blocks of the key length: c1 ^ c2 = (p1 ^ k) ^ (p2 ^ k) = p1 ^ p2, so the key cancels out. English bytes are similar to each other (mostly lowercase letters and spaces), so p1 ^ p2 has few bits set. With a wrong length the key does not cancel and the difference looks random, about 4 bits per byte.',
        'So for each candidate length, average the Hamming distance between several pairs of blocks and divide by the length. The smallest normalised distances point to the key length (or a multiple of it). Then score each column\'s 256 possible key bytes by how English the result looks, with heavy penalties for control characters.',
      ],
    },
    task: {
      statement: [
        'Write recover_key(ciphertext, max_key_len=40) that returns the key as bytes, in its shortest form (b"abc", not b"abcabc").',
        'The plaintext is English text in ASCII; the key is 1 to max_key_len bytes and can contain any byte value. xor_bytes(data, key) is given.',
      ],
      example: 'c = xor_bytes(b"Lab manual for week six. Capture the traffic...", b"fest")\nrecover_key(c)  ->  b"fest"',
      rules: [
        'Return bytes.',
        'Return the shortest key that reproduces the plaintext.',
        'Ciphertexts are a few hundred bytes or more; standard library only.',
      ],
    },
    hints: [
      'Write hamming(a, b) = sum(bin(x ^ y).count("1") for x, y in zip(a, b)).',
      'For each size, average hamming over pairs of the first several blocks and divide by size. Keep the few sizes with the smallest scores.',
      'For each kept size, solve each column ciphertext[i::size] by trying all 256 bytes with an English score; decrypt and keep the key whose plaintext scores best, preferring the shortest when scores are close.',
    ],
    flip: {
      title: 'How defenders catch this',
      points: [
        'Analysts use tools such as CyberChef, xortool and YARA\'s xor string modifier to find and undo XOR-encoded strings automatically.',
        'A repeating short key leaves visible patterns: runs of zero bytes in the plaintext show the key itself in the ciphertext.',
        'For real secrecy use a vetted cipher with a random nonce; XOR with a fixed key is obfuscation, not encryption.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Cobalt Strike beacon configs',
          year: '2022',
          text: 'NCC Group described how Cobalt Strike beacon configurations are usually XOR-obfuscated with a single-byte key (0x2e or 0x69 by default, depending on version), which lets defenders extract them in bulk.',
          url: 'https://www.nccgroup.com/research/mining-data-from-cobalt-strike-beacons/',
        },
        {
          name: 'Word 95 and earlier password protection',
          year: '1995',
          text: 'Old Word and Excel files protected with a password used XOR obfuscation with a 16-byte array, and cracking tools can recover the key and read the document.',
          url: 'https://en.wikipedia.org/wiki/Microsoft_Office_password_protection',
        },
      ],
      tools: ['CyberChef (XOR, XOR brute force)', 'xortool', 'YARA xor modifier', 'dissect.cobaltstrike'],
      refs: [
        { label: 'Cryptopals set 1, challenge 6: Break repeating-key XOR', url: 'https://www.cryptopals.com/sets/1/challenges/6' },
        { label: 'MITRE ATT&CK T1140 Deobfuscate/Decode Files or Information', url: 'https://attack.mitre.org/techniques/T1140/' },
        { label: 'NCC Group: Mining data from Cobalt Strike beacons', url: 'https://www.nccgroup.com/research/mining-data-from-cobalt-strike-beacons/' },
      ],
    },
    editorial: [
      'Rank key sizes by normalised Hamming distance between the first blocks, keep the best few, and for each size solve every column ciphertext[i::size] by trying all 256 key bytes with an English score (a byte histogram makes this fast). Reduce each key to its shortest period, then keep the best-scoring key, preferring the shortest when scores are within a couple of percent.',
      'With n bytes and maximum size m, the Hamming scan costs O(m^2) per size on the sampled blocks and solving a size costs O(256 * n) with histograms, so a few candidate sizes keep the total near O(256n). Extra memory is O(n) for one decryption.',
    ],
    terms: ['encryption', 'malware', 'brute-force'],
  },
  {
    slug: 'cyber-base64-by-hand',
    title: 'Write Base64 encoding by hand',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Easy',
    points: 100,
    minutes: 20,
    attack: { label: 'T1132.001 Data Encoding: Standard Encoding', url: 'https://attack.mitre.org/techniques/T1132/001/' },
    live: true,
    summary: 'Turn bytes into Base64 text and back without the base64 module: 3 bytes become 4 characters, with = padding at the end.',
    lesson: [
      'You are looking at a captured HTTP request from the campus lab and see Authorization: Basic cmF2aTpmZXN0QDIwMjY=. That is not encrypted. It is Base64, and it decodes to ravi:fest@2026, a username and password in plain view for anyone who can see the traffic.',
      'Base64 shows up everywhere in forensics: email attachments, data: URLs, JWTs, PowerShell commands and malware configs. It exists to carry any bytes through systems that only handle text safely. Being able to spot it and decode it in your head (or in ten lines of code) is a basic skill.',
      'In this challenge you write the encoder and decoder yourself, so the = signs and odd lengths stop being magic.',
    ],
    hood: {
      text: [
        'Take 3 bytes (24 bits) and cut them into four 6-bit numbers, each 0 to 63. Each number picks a character from A-Z, a-z, 0-9, + and / (RFC 4648). So "foo" (0x66 0x6f 0x6f) becomes 011001 100110 111101 101111, which is Z m 9 v.',
        'When the input does not divide into 3-byte groups, pad the last group with zero bits. One leftover byte gives 2 characters plus ==, two leftover bytes give 3 characters plus =. The output is always a multiple of 4 characters, and the size grows by about a third.',
        'RFC 4648 says decoders must reject characters outside the alphabet unless the specification using Base64 says otherwise; MIME email, for example, wraps Base64 in lines, so its decoders skip line breaks. HTTP Basic authentication (RFC 7617) Base64-encodes user-id:password and the RFC itself warns this is not a secure method.',
      ],
    },
    task: {
      statement: [
        'Write b64encode(data) -> str, standard Base64 with + / and = padding.',
        'Write b64decode(text) -> bytes. Ignore whitespace (spaces, tabs, line breaks). Raise ValueError for characters outside the alphabet, a length that is not a multiple of 4, or = anywhere except at the end.',
      ],
      example: 'b64encode(b"foob")             ->  "Zm9vYg=="\nb64decode("cmF2aTpmZXN0QDIwMjY=")  ->  b"ravi:fest@2026"',
      rules: [
        'Do not use the base64 or binascii modules.',
        'Work on bytes, not text: the input may contain any byte value 0-255.',
        'At most two = characters, and only at the end.',
      ],
    },
    hints: [
      'Walk the input 3 bytes at a time and turn each group into one 24-bit integer with int.from_bytes(chunk.ljust(3, b"\\0"), "big").',
      'Pull out 6-bit pieces with (n >> 18) & 63, (n >> 12) & 63, (n >> 6) & 63 and n & 63. A group of k real bytes keeps k + 1 characters; fill the rest with =.',
      'To decode, build a dict from character to index, shift six bits in per character, then shift in 6 zero bits per = and keep 3 - pad bytes from n.to_bytes(3, "big").',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Treating Base64 as encryption: Basic auth headers, Kubernetes Secrets and many "hidden" configs are readable by anyone who decodes them.',
        'Forgetting the URL-safe variant (- and _ instead of + and /, often without padding) used in JWTs and URLs, then failing to decode valid data.',
        'Dropping or adding padding: "Zm8" and "Zm8=" are not interchangeable in a strict decoder, and getting the leftover-byte count wrong corrupts the last bytes.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'HTTP Basic authentication',
          year: '2015',
          text: 'RFC 7617 defines the Basic scheme: the client joins user-id and password with a colon and Base64-encodes it. The RFC states that the user-id and password are passed over the network as cleartext, so Basic auth is only acceptable inside TLS.',
          url: 'https://datatracker.ietf.org/doc/html/rfc7617',
        },
      ],
      tools: ['CyberChef (From Base64)', 'base64 command-line tool', 'Wireshark', 'Python base64 module (once you know how it works)'],
      refs: [
        { label: 'RFC 4648: The Base16, Base32, and Base64 Data Encodings', url: 'https://datatracker.ietf.org/doc/html/rfc4648' },
        { label: 'RFC 7617: The \'Basic\' HTTP Authentication Scheme', url: 'https://datatracker.ietf.org/doc/html/rfc7617' },
        { label: 'MITRE ATT&CK T1132.001 Data Encoding: Standard Encoding', url: 'https://attack.mitre.org/techniques/T1132/001/' },
      ],
    },
    editorial: [
      'Encode by walking 3-byte groups: pack each into a 24-bit integer (padding missing bytes with zero), emit four 6-bit indexes into the alphabet, keep len(chunk) + 1 characters and add = for the rest. Decode by removing whitespace, checking the length, then reversing the process per 4-character group and keeping 3 - pad bytes.',
      'Both directions are O(n) time and O(n) space. The output of encoding is ceil(n / 3) * 4 characters, which is where the "about 33% bigger" rule of thumb comes from.',
    ],
    terms: ['encryption', 'digital-forensics'],
  },
  {
    slug: 'cyber-password-policy',
    title: 'Check passwords against NIST SP 800-63B',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Crypto & auth',
    level: 'Easy',
    points: 100,
    minutes: 15,
    attack: { label: 'T1110 Brute Force', url: 'https://attack.mitre.org/techniques/T1110/' },
    owasp: 'A07:2021 Identification and Authentication Failures',
    live: true,
    summary: 'Replace the college portal\'s "8-20 characters, one capital, one digit" rule with the current NIST rules: long passwords, no composition rules, and a blocklist.',
    lesson: [
      'The college ERP portal insists on 8 to 20 characters with at least one capital and one digit. So everyone types Password@123 or their name plus their birth year, and nobody can use the long passphrase they would actually remember. Placement season comes, the portal gets sprayed with common passwords, and those exact patterns are the first ones tried.',
      'NIST\'s Digital Identity Guidelines, SP 800-63B, revision 4 (2025), go the other way. A password used on its own must be at least 15 characters (8 is allowed only when it is always used with a second factor). Verifiers should allow at least 64 characters, accept spaces and Unicode, and must not impose composition rules or force periodic changes. Instead, new passwords are checked against a blocklist of common, breached and context-specific values.',
      'In this challenge you write that check. It is short, and that is the point: length plus a blocklist does more than a page of character-class rules.',
    ],
    hood: {
      text: [
        'Length is counted in Unicode code points: SP 800-63B-4 says each code point counts as one character. The same visible é can be one code point (U+00E9) or two (e plus a combining accent U+0301), so the guideline recommends NFC normalisation first; Python does this with unicodedata.normalize("NFC", s).',
        'The blocklist check compares the entire password, not substrings or words inside it. A phrase that happens to contain the word password is fine; the password password12345678 is not. The guideline lists breached passwords, dictionary words and context-specific words such as the service name and username as examples of what the list may include.',
        'Composition rules are out because people meet them predictably (capital first, digit and ! at the end), which adds little real strength. Rate limiting the login and storing passwords with a slow salted hash are the other halves of the same defence.',
      ],
    },
    task: {
      statement: [
        'Write check_password(password, blocklist, mfa=False, context=()) and return a list of problem codes, empty if the password is acceptable.',
        '"too_short": fewer than 15 characters (8 if mfa) after NFC normalisation. "blocklisted": the whole password, lowercased, is in blocklist (a set of lowercase strings) or equals a context word compared in lowercase. Report codes in that order.',
      ],
      example:
        'check_password("correct horse battery staple", bl)  ->  []\ncheck_password("Tr0ub4dor&3", bl)                   ->  ["too_short"]\ncheck_password("123456", bl)                        ->  ["too_short", "blocklisted"]',
      rules: [
        'No composition rules: do not require digits, capitals or symbols.',
        'No low maximum: accept passwords longer than 64 characters.',
        'Spaces and any Unicode characters are allowed.',
        'Lowercasing for the blocklist comparison is this challenge\'s own choice, not a NIST rule.',
      ],
    },
    hints: [
      'Normalise first: pw = unicodedata.normalize("NFC", password). After that, len(pw) counts code points.',
      'The minimum is 8 if mfa else 15. Do not add any other length or character checks.',
      'Compare pw.lower() with the blocklist set and with {w.lower() for w in context}; whole-string equality only.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Long but predictable phrases (song lyrics, "iloveyoumorethananything") are in cracking wordlists too; a good blocklist includes breached passwords, not just a top-100 list.',
        'Credential stuffing reuses passwords leaked from other sites, so a strong password still falls if it was reused. Checking new passwords against breach corpuses and adding MFA covers this.',
        'Policies only apply at sign-up and change: old weak passwords and unprotected endpoints (no rate limit) remain open until they are checked too.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'RockYou breach',
          year: '2009',
          text: 'An SQL injection bug exposed 32 million RockYou passwords stored in plain text. Imperva\'s analysis found the most common was 123456, and nearly half were names, slang, dictionary words or trivial patterns.',
          url: 'https://www.theregister.com/2010/01/21/lame_passwords_exposed_by_rockyou_hack/',
        },
      ],
      tools: ['Have I Been Pwned Pwned Passwords', 'zxcvbn password strength estimator', 'hashcat / John the Ripper (to test policies)', 'Python unicodedata'],
      refs: [
        { label: 'NIST SP 800-63B-4, section 3.1.1: Passwords', url: 'https://pages.nist.gov/800-63-4/sp800-63b/authenticators/' },
        { label: 'NIST CSRC: SP 800-63B-4 final (2025)', url: 'https://csrc.nist.gov/pubs/sp/800/63/b/4/final' },
        { label: 'OWASP Top 10 2021: A07 Identification and Authentication Failures', url: 'https://owasp.org/Top10/2021/A07_2021-Identification_and_Authentication_Failures/' },
      ],
    },
    editorial: [
      'Normalise with NFC, compute the minimum from the mfa flag, and append "too_short" if len(pw) is below it. Then lowercase once and test membership in the blocklist set and in a lowercased set of context words, appending "blocklisted" on a match.',
      'Normalisation and lowercasing are O(n) in the password length; the set lookups are O(1) on average (plus O(n) to hash the string). A real service would use a much larger list of breached passwords, and still pair the check with rate limiting and MFA.',
    ],
    terms: ['brute-force', 'password-spraying', 'mfa', 'hashing'],
  },
] satisfies Challenge[]
