import type { Challenge } from '../challenges'

// Batch 3, Detection & logs: six SOC detections over Windows, sign-in and web logs (code in ../<slug>/*.py).
export default [
  {
    slug: 'cyber-windows-4625',
    title: 'Count failed Windows logons (event 4625)',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Easy',
    points: 100,
    minutes: 20,
    attack: { label: 'T1110.001 Password Guessing', url: 'https://attack.mitre.org/techniques/T1110/001/' },
    live: true,
    summary: 'Read Windows Security events 4625 from the college file server and report which IPs keep failing to log in, and whether they get the password or the username wrong.',
    lesson: [
      'The computer science department at Sahyadri Institute of Technology runs a Windows file server where every lab assistant keeps exam papers. On Monday morning the IT lead, Mr. Fernandes, sees the Security log has grown by 40,000 lines overnight. Somebody has been knocking on the door.',
      'Every time Windows refuses a logon it writes event 4625, "An account failed to log on". Each event carries the account name that was tried, the source IP address, the logon type (how the person tried to connect) and two status codes that say why it failed. One event is a typo. Hundreds from one address is an attack.',
      'The status codes tell a story. Lots of "bad password" codes for the same few accounts means someone knows real usernames and is guessing passwords. Lots of "no such user" codes means someone is guessing usernames too, trying names like admin, test and backup. You will turn a pile of 4625 events into a short report a SOC analyst can act on.',
    ],
    hood: {
      text: [
        'Event 4625 is logged by the Audit Logon subcategory. Its EventData holds fields such as TargetUserName, TargetDomainName, Status, SubStatus, FailureReason, LogonType, WorkstationName, IpAddress and IpPort. For a wrong username or password, Status is usually the generic 0xC000006D and the useful detail sits in SubStatus: 0xC000006A means the password was wrong, 0xC0000064 means the account does not exist.',
        'LogonType says how the attempt came in. Type 2 is interactive (someone at the keyboard), type 3 is network (for example a file share over SMB) and type 10 is RemoteInteractive (Remote Desktop). Attacks from outside arrive as type 3 or 10, which is why detections focus on them.',
        'IpAddress is "-" when there is no network source, for example a local logon. Other SubStatus codes exist too, such as 0xC0000234 for a locked-out account and 0xC0000072 for a disabled account, so a report should still count them in the total.',
      ],
    },
    task: {
      statement: [
        'Write failed_logon_report(events, threshold=5). events is a list of dicts with the fields EventID, TargetUserName, LogonType, Status, SubStatus and IpAddress.',
        'Return a list of (ip, total, bad_password, no_such_user) tuples for every IP with at least threshold failures, sorted by total (largest first), then by ip.',
      ],
      example:
        'events = 4 x {"EventID": 4625, "LogonType": 3, "Status": "0xC000006D", "SubStatus": "0xC000006A", "IpAddress": "203.0.113.50", ...}\n       + 3 x the same with "SubStatus": "0xC0000064"\n       + 9 x {"EventID": 4625, "LogonType": 2, "IpAddress": "192.0.2.10", ...}\n\nfailed_logon_report(events)  ->  [("203.0.113.50", 7, 4, 3)]',
      rules: [
        'Count only EventID 4625 with LogonType 3 or 10.',
        'Skip events whose IpAddress is "-" or empty.',
        'bad_password counts SubStatus 0xC000006A, no_such_user counts SubStatus 0xC0000064, in any upper or lower case. Other codes count only in total.',
        'Standard library only.',
      ],
    },
    hints: [
      'Filter first: wrong event ID, wrong logon type or no IP means skip the event.',
      'Keep a dict from IP to three counters [total, bad_password, no_such_user], and compare SubStatus after .lower().',
      'Build the tuples for IPs with total >= threshold, then sort with key=lambda r: (-r[1], r[0]).',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Spreading guesses across many source IPs (a botnet or residential proxies) keeps each IP under the threshold. Defenders also count failures per target account.',
        'Trying one password per account across many accounts (password spraying) avoids lockouts and makes each account look quiet.',
        'Attacking a service that logs somewhere else, such as a VPN or a web login, so no 4625 is ever written on the Windows server.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['Windows Event Viewer and wevtutil', 'Microsoft Sentinel (SecurityEvent table)', 'Splunk and Elastic SIEM', 'Sysmon and Windows Event Forwarding'],
      refs: [
        { label: 'Microsoft Learn: 4625(F) An account failed to log on', url: 'https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/event-4625' },
        { label: 'Microsoft Learn: Audit Account Lockout', url: 'https://learn.microsoft.com/windows/security/threat-protection/auditing/audit-account-lockout' },
        { label: 'MITRE ATT&CK T1110.001 Password Guessing', url: 'https://attack.mitre.org/techniques/T1110/001/' },
      ],
    },
    editorial: [
      'One pass over the events is enough. Skip anything that is not a remote 4625 with a real IP, then bump three counters per IP, choosing the bucket from the lower-cased SubStatus. Reading Status instead is the classic mistake: it is 0xC000006D for both wrong passwords and unknown users, so it cannot tell them apart.',
      'The pass is O(n) time for n events and O(k) memory for k distinct IPs, plus O(k log k) to sort the report. In a SIEM the same logic is a single query that filters EventID 4625, groups by IpAddress and counts by SubStatus.',
    ],
    terms: ['log', 'siem', 'brute-force', 'soc'],
  },
  {
    slug: 'cyber-password-spray',
    title: 'Detect a password-spraying attack',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Medium',
    points: 200,
    minutes: 35,
    attack: { label: 'T1110.003 Password Spraying', url: 'https://attack.mitre.org/techniques/T1110/003/' },
    live: true,
    summary: 'Each account sees only one failed login, so no lockout fires. Find the IPs that try one password against many accounts inside a sliding window, and list the accounts they broke into.',
    lesson: [
      'Chaiwala Labs is a 60-person start-up in Pune with a single sign-on portal for email, payroll and code. The portal locks an account after five wrong passwords, so the team feels safe. Then one Friday, three employees find strange mail rules in their inboxes, and no account was ever locked.',
      'The attacker did not guess many passwords for one person. They guessed one popular password, such as Welcome@123, for every employee, waited a while, then tried the next popular password for everyone again. Each account saw one or two failures, far below the lockout limit. This is password spraying.',
      'To catch it you change the question. Instead of "how many failures did this account have?", ask "how many different accounts did this IP fail against in the last ten minutes, and how few tries did each get?". Many accounts with one or two failures each is the spray fingerprint. A success from that same IP means a password was guessed, and that account needs a reset right now.',
    ],
    hood: {
      text: [
        'A sliding window keeps only the recent failures for each IP. When a failure arrives at time t, add it to a deque and drop failures from the left that are more than window seconds older than t. A Counter of usernames inside the window gives the number of distinct accounts in O(1).',
        'The ratio failures / distinct accounts separates the two attacks. Brute force on one account gives a huge ratio with one account. A spray gives a ratio near 1 across many accounts. Real detections, for example in Microsoft Entra ID Protection, look at spray patterns across many identities, and its password spray risk detection fires when the attacker successfully validates a password.',
        'Usernames must be normalised (here, lower-cased) before counting, otherwise AARAV and aarav look like two accounts and the attacker doubles their apparent spread for free.',
      ],
    },
    task: {
      statement: [
        'Write detect_spray(events, window=600, min_users=10, max_avg=2.0). events is a list of (time_seconds, ip, user, success) tuples in any order.',
        'An IP is spraying if, at some failure, its failures in the last window seconds touch at least min_users different accounts with at most max_avg failures per account on average. Return a sorted list of (ip, peak_users, compromised) tuples, where compromised is the sorted list of accounts that IP logged in to successfully.',
      ],
      example:
        '12 failures from 203.0.113.66, one each for aarav, diya, ... meera, 20 s apart\n(300.0, "203.0.113.66", "Meera", True)\n50 failures from 198.51.100.8, all for "principal"\n\ndetect_spray(events)  ->  [("203.0.113.66", 12, ["meera"])]',
      rules: [
        'The window at a failure at time t holds every failure from that IP with time >= t - window.',
        'Check the two conditions after adding each failure; peak_users is the largest distinct count seen when both held.',
        'Compare usernames in lower case, and report them in lower case.',
        'Standard library only; one test has more than 20,000 events.',
      ],
    },
    hints: [
      'Sort the events by time first, and treat successes and failures separately.',
      'Per IP keep a deque of (time, user) failures and a Counter of users. Pop from the left while t - oldest > window, decrementing the Counter and deleting users that reach zero.',
      'After each failure: n = len(counter); if n >= min_users and len(deque) / n <= max_avg, update peak[ip] = max(peak.get(ip, 0), n). Successes go into a set per IP.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Rotating through many IPs, often residential proxies, so each IP tries only a few accounts. Defenders also count failures for one password or one user-agent across all IPs.',
        'Going very slowly, one round of guesses every few hours, so no short window ever fills up. Longer windows and daily totals help here.',
        'Aiming at an old account without MFA or a legacy protocol that skips modern sign-in checks. Turning on MFA everywhere and blocking legacy authentication shrinks this target.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Midnight Blizzard at Microsoft',
          year: '2024',
          text: 'Microsoft said it detected the attack on 12 January 2024. The actor used a password spray against a legacy, non-production test tenant account without MFA, kept the number of attempts low to avoid lockouts, and used residential proxies. From there it abused an OAuth application to read some Microsoft corporate mailboxes.',
          url: 'https://www.microsoft.com/en-us/security/blog/2024/01/25/midnight-blizzard-guidance-for-responders-on-nation-state-attack/',
        },
        {
          name: 'CISA alert TA18-086A',
          year: '2018',
          text: 'CISA and the FBI described password spraying against single sign-on and cloud applications, linked to actors associated with the Mabna Institute, nine of whom were indicted in February 2018. Listed signs include a spike in logons against the SSO portal and many accounts tried from one IP.',
          url: 'https://www.cisa.gov/ncas/alerts/TA18-086A',
        },
      ],
      tools: ['Microsoft Entra ID Protection', 'Microsoft Sentinel and Splunk SIEM rules', 'Okta ThreatInsight', 'Smart lockout on identity providers'],
      refs: [
        { label: 'MITRE ATT&CK T1110.003 Password Spraying', url: 'https://attack.mitre.org/techniques/T1110/003/' },
        { label: 'CISA TA18-086A: Brute Force Attacks Conducted by Cyber Actors', url: 'https://www.cisa.gov/ncas/alerts/TA18-086A' },
        { label: 'Microsoft Security blog: Midnight Blizzard guidance for responders (25 January 2024)', url: 'https://www.microsoft.com/en-us/security/blog/2024/01/25/midnight-blizzard-guidance-for-responders-on-nation-state-attack/' },
        { label: 'Microsoft Learn: What are risk detections? (Entra ID Protection)', url: 'https://learn.microsoft.com/en-us/entra/id-protection/concept-identity-protection-risks' },
      ],
    },
    editorial: [
      'Sort by time, then stream the events. Successes go into a per-IP set. Each failure is appended to that IP\'s deque and Counter, old failures fall off the left, and the IP is flagged when the window holds at least min_users accounts with an average of at most max_avg failures each. Checking after every failure catches the first full round of a spray even if later rounds push the ratio up.',
      'Sorting costs O(n log n). After that each event is pushed and popped at most once, so the scan is O(n) with O(w) memory for the failures inside the windows. The detection is per source IP, which is exactly what a proxy-rotating attacker targets, so production rules pair it with per-account and per-password views.',
    ],
    terms: ['password-spraying', 'brute-force', 'mfa', 'siem'],
  },
  {
    slug: 'cyber-impossible-travel',
    title: 'Detect impossible-travel logins',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Medium',
    points: 200,
    minutes: 30,
    attack: { label: 'T1078 Valid Accounts', url: 'https://attack.mitre.org/techniques/T1078/' },
    live: true,
    summary: 'Neha logs in from Bengaluru, and 90 minutes later from London. Measure great-circle distances with the haversine formula, handle time zones properly and flag travel no aeroplane could manage.',
    lesson: [
      'Neha is an intern at Kaveri Analytics, a fintech start-up in Bengaluru. Her account signs in at 9:00 from the office. At 10:30 the same account signs in from London. Neha is at her desk eating idli. Somebody else has her password.',
      'A stolen password works from anywhere, but the person holding it cannot be in two places at once. If two logins for one account are 8,000 km apart and only 90 minutes apart, the traveller would need to fly at over 5,000 km/h. Passenger jets cruise at around 900 km/h. This is called impossible travel.',
      'To check it you need two things: the distance between two points on a globe (the haversine formula, not a flat-map ruler) and the real time between two logins, even when one log writes Indian time (+05:30) and another writes UTC. You will build both.',
    ],
    hood: {
      text: [
        'The haversine formula gives the great-circle distance between two latitude and longitude points: a = sin²(Δφ/2) + cos φ1 · cos φ2 · sin²(Δλ/2), then d = 2R · asin(√a), with angles in radians and R = 6,371 km (the mean Earth radius). A flat calculation such as 111 km per degree breaks because a degree of longitude shrinks towards the poles.',
        'Times must be compared as real moments. 09:30+05:30 and 04:00Z are the same instant. Python\'s datetime.fromisoformat reads the offset and gives an aware datetime, and subtracting two aware datetimes gives the true gap.',
        'Microsoft Entra ID Protection has an "atypical travel" detection that looks at the time between sign-ins and the travel time between their locations, and Microsoft Defender for Cloud Apps has an "impossible travel" policy with a seven-day learning period that tries to ignore VPNs and locations other people in the organisation use. Real systems get locations from IP geolocation, which is approximate, so they also use a minimum distance.',
      ],
    },
    task: {
      statement: [
        'Write haversine_km(lat1, lon1, lat2, lon2) and impossible_travel(logins, max_kmh=900, min_km=500). Each login is a dict with user, time (ISO 8601 with a UTC offset), city, lat and lon.',
        'For each user, sort their logins by real time and check each consecutive pair. Flag the pair if the distance is at least min_km and the speed needed is more than max_kmh, or both logins happen at the same moment. Return (user, from_city, to_city, round(km)) tuples ordered by the time of the second login, ties by user.',
      ],
      example:
        '{"user": "neha", "time": "2026-12-03T09:00:00+05:30", "city": "Bengaluru", "lat": 12.9716, "lon": 77.5946}\n{"user": "neha", "time": "2026-12-03T10:30:00+05:30", "city": "London", "lat": 51.5074, "lon": -0.1278}\n\nimpossible_travel(logins)  ->  [("neha", "Bengaluru", "London", 8035)]',
      rules: [
        'Use the haversine formula with R = 6371.0 km.',
        'Times may use different offsets (+05:30, Z, +00:00) and logins may arrive in any order.',
        'Only consecutive logins of the same user are compared.',
        'Standard library only (math, datetime).',
      ],
    },
    hints: [
      'datetime.fromisoformat(s.replace("Z", "+00:00")) gives an aware datetime that knows its offset; never slice the offset off.',
      'Group logins by user, sort each group by datetime, and walk pairs with zip(rows, rows[1:]).',
      'hours = (t2 - t1).total_seconds() / 3600. Flag when km >= min_km and (hours <= 0 or km / hours > max_kmh).',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Using a proxy or VPN exit in the victim\'s own city, so the login looks local. Detections then lean on device, browser and ASN changes.',
        'Waiting: logging in from abroad a day later makes the travel look possible, so the rule never fires.',
        'Stealing a session cookie instead of the password, so there is no new sign-in to compare at all.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['Microsoft Entra ID Protection (atypical travel)', 'Microsoft Defender for Cloud Apps (impossible travel)', 'MaxMind GeoIP databases', 'Splunk and Elastic SIEM rules'],
      refs: [
        { label: 'Microsoft Learn: What are risk detections? (atypical and impossible travel)', url: 'https://learn.microsoft.com/en-us/entra/id-protection/concept-identity-protection-risks' },
        { label: 'Microsoft Learn: Anomaly detection policies in Defender for Cloud Apps', url: 'https://learn.microsoft.com/defender-cloud-apps/anomaly-detection-policy' },
        { label: 'Haversine formula (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Haversine_formula' },
        { label: 'MITRE ATT&CK T1078 Valid Accounts', url: 'https://attack.mitre.org/techniques/T1078/' },
      ],
    },
    editorial: [
      'Parse every time as an aware datetime, group by user, sort, and compare neighbours. For each pair compute the haversine distance, skip pairs under min_km (IP geolocation is fuzzy), and flag when the gap is zero or the implied speed beats max_kmh. Collect the alerts with the second login\'s time so they can be sorted at the end.',
      'Sorting each user\'s logins costs O(n log n) overall and the pair scan is O(n), with O(n) memory. Only neighbours need checking: if A to C is impossible, then either A to B or B to C must be too fast, because the distance A to C is at most A to B plus B to C.',
    ],
    terms: ['log', 'siem', 'mfa', 'zero-trust'],
  },
  {
    slug: 'cyber-scanner-in-weblogs',
    title: 'Spot vulnerability scanners in web logs',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Easy',
    points: 100,
    minutes: 20,
    attack: { label: 'T1595.002 Active Scanning: Vulnerability Scanning', url: 'https://attack.mitre.org/techniques/T1595/002/' },
    live: true,
    summary: 'Read an Apache-style access log for the college notes site and label IPs that announce a scanner in their User-Agent, or that rack up a burst of 404s.',
    lesson: [
      'Students at Nalanda Engineering College share lecture notes on a small PHP site run by the coding club. One evening the club secretary, Farhan, notices the site is slow. The access log shows thousands of requests for pages that do not exist: /admin/, /backup.zip, /wp-login.php.',
      'Before attackers break in, they look around. Tools such as sqlmap, Nikto, the Nmap Scripting Engine, masscan and WPScan send many requests in a few minutes, and by default most of them say who they are in the User-Agent header. A scanner that hides its name still leaves a trail: lots of 404 Not Found replies for files that were never there.',
      'Your job is to read the log the way an analyst does: find the User-Agent field (not the path, not the referrer), match known tool names, and count 404s per IP. The result is a short list of IPs to watch or block.',
    ],
    hood: {
      text: [
        'Apache and nginx usually write the Combined Log Format: client IP, identity, user, [time], "request line", status, size, "referrer", "user agent". The User-Agent is the last quoted field. A regular expression that anchors each part avoids being fooled by tool names inside a URL or a search referrer.',
        'Default User-Agents are easy to spot. sqlmap sends strings like sqlmap/1.3.11#stable (http://sqlmap.org), Nikto sends Mozilla/5.00 (Nikto/2.1.6) (Evasions:None) (Test:007012), Nmap scripts send Mozilla/5.0 (compatible; Nmap Scripting Engine; https://nmap.org/book/nse.html) and masscan sends masscan/1.0 (https://github.com/robertdavidgraham/masscan). Elastic\'s "Web Server Suspicious User Agent Requests" rule matches names like these.',
        'Matching must be case-insensitive (Nikto has a capital N). Every tool can change its User-Agent, for example sqlmap --random-agent, which is why a second, behaviour-based signal such as a burst of 404s matters.',
      ],
    },
    task: {
      statement: [
        'Write find_scanners(lines, max_404=20). lines are access-log lines in Combined Log Format. SIGNATURES maps a label to text to look for in the User-Agent, for example "nmap" -> "nmap scripting engine".',
        'Give an IP every label whose text appears in its User-Agent (any case), plus "404-burst" if it received at least max_404 responses with status 404. Return {ip: sorted list of labels} with only the IPs that have a label.',
      ],
      example:
        '203.0.113.9 - - [03/Dec/2026:10:00:00 +0530] "GET /notes.php?id=1%27 HTTP/1.1" 500 0 "-" "sqlmap/1.8#stable (https://sqlmap.org)"\n198.51.100.30 - - [03/Dec/2026:10:00:01 +0530] "GET /admin/ HTTP/1.1" 404 0 "-" "Mozilla/5.00 (Nikto/2.1.6) (Evasions:None) (Test:007012)"\n192.0.2.40 - - [03/Dec/2026:10:00:02 +0530] "GET /blog/what-is-sqlmap HTTP/1.1" 200 4096 "-" "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0"\n\nfind_scanners(lines)  ->  {"198.51.100.30": ["nikto"], "203.0.113.9": ["sqlmap"]}',
      rules: [
        'Only the User-Agent (the last quoted field) is checked for tool names.',
        'Each label appears at most once per IP; lists are sorted.',
        'Skip lines that do not match the format instead of crashing.',
        'Standard library only (re is fine).',
      ],
    },
    hints: [
      'Do not search the whole line: the path and the referrer can contain tool names too.',
      'A regex like ^(\\S+) \\S+ \\S+ \\[[^\\]]*\\] "[^"]*" (\\d{3}) \\S+ "[^"]*" "([^"]*)"$ captures the IP, status and User-Agent.',
      'Lower-case the User-Agent, add every matching label to a set per IP, count status "404" per IP, then add "404-burst" where the count >= max_404 and return sorted lists.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Faking a normal browser User-Agent (sqlmap --random-agent, Nikto and Nmap options), so signature matching finds nothing.',
        'Scanning slowly and from many IPs, so no single IP collects enough 404s in the log.',
        'Requesting only paths that exist, using a list built from search engines or the site\'s own sitemap, so few 404s appear.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Log4Shell mass scanning',
          year: '2021',
          text: 'Cloudflare saw the first exploit attempt nine minutes after the Log4j flaw (CVE-2021-44228) was made public on 9 December 2021. Blocked attempts then rose to an average of 27,439 per minute on 12 December as scanners swept the internet.',
          url: 'https://blog.cloudflare.com/exploitation-of-cve-2021-44228-before-public-disclosure-and-evolution-of-waf-evasion-patterns',
        },
      ],
      tools: ['sqlmap, Nikto, Nmap NSE, masscan, WPScan (the scanners themselves)', 'fail2ban', 'ModSecurity with the OWASP Core Rule Set', 'Elastic and Splunk web log rules'],
      refs: [
        { label: 'MITRE ATT&CK T1595.002 Vulnerability Scanning', url: 'https://attack.mitre.org/techniques/T1595/002/' },
        { label: 'Elastic: Web Server Suspicious User Agent Requests rule', url: 'https://www.elastic.co/docs/reference/security/prebuilt-rules/rules/cross-platform/reconnaissance_web_server_unusual_user_agents' },
        { label: 'Elastic: Web Application Suspicious Activity: sqlmap User Agent', url: 'https://www.elastic.co/guide/en/security/current/web-application-suspicious-activity-sqlmap-user-agent.html' },
        { label: 'SANS ISC diary: Odd HTTP User Agents', url: 'https://isc.sans.edu/diary/Odd+HTTP+User+Agents/19805' },
      ],
    },
    editorial: [
      'Parse each line with one anchored regex, which also throws away malformed lines. Lower-case the User-Agent and test each signature with a substring check, adding labels to a set per IP so repeats collapse. Count 404s per IP in a second dict and add "404-burst" at the end, then turn every set into a sorted list.',
      'With s signatures the scan is O(n · s) for n lines, and memory is O(k) for k IPs. Signature matching is cheap and precise but easy to dodge; the 404 count is noisier but harder to fake, and real rules combine both.',
    ],
    terms: ['log', 'regex', 'ids-ips', 'ioc'],
  },
  {
    slug: 'cyber-admin-group-change',
    title: 'Flag new members of an admin group',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Easy',
    points: 100,
    minutes: 20,
    attack: { label: 'T1098.007 Account Manipulation: Additional Local or Domain Groups', url: 'https://attack.mitre.org/techniques/T1098/007/' },
    live: true,
    summary: 'Someone joined Domain Admins at 11:41 PM. Read Windows events 4728, 4732 and 4756, pull a clean name out of the member\'s distinguished name and report every addition to a privileged group.',
    lesson: [
      'Vidyanagar University runs Active Directory for 8,000 students and staff. Only four people in the IT office should ever be in Domain Admins. On a Saturday morning, the night-shift report shows a helpdesk account added an intern to Domain Admins just before midnight, then removed him an hour later.',
      'Attackers who get any foothold want admin rights, and the quickest way is to add an account they control to a powerful group. Windows records it: when a member is added to a security-enabled group, the domain controller writes an event that says which group, which member and who made the change.',
      'A tiny rule catches a lot: alert on every addition to a short list of admin groups, even if the member was removed again later. Add-then-remove is a classic trick to get admin for a moment and hope nobody looks. You will write that rule and tidy up the member names so the alert is easy to read.',
    ],
    hood: {
      text: [
        'The Audit Security Group Management subcategory logs 4728 (member added to a security-enabled global group), 4732 (local group) and 4756 (universal group), with 4729, 4733 and 4757 for removals. Microsoft notes that the global and universal events are generated only for domain groups.',
        'Each event has fields such as MemberName (the member\'s distinguished name, for example CN=Ravi Kumar,OU=Staff,DC=campus,DC=example), MemberSid, TargetUserName (the group), TargetDomainName, TargetSid and SubjectUserName (who made the change). For local groups MemberName is often "-" and only the SID is useful.',
        'In a distinguished name a comma separates parts, so a comma inside a name is escaped with a backslash: CN=Kumar\\, Ravi,OU=Staff,... To read the name you walk the characters, keep the one after each backslash, and stop at the first unescaped comma.',
      ],
    },
    task: {
      statement: [
        'Write member_name(dn, sid="") that returns the CN value of a distinguished name (handling backslash escapes), or sid if dn is empty or "-".',
        'Write admin_group_additions(events, watch=ADMIN_GROUPS). Return (TimeCreated, group as logged, member name, SubjectUserName) for every event 4728, 4732 or 4756 whose group is in watch (any case), sorted by TimeCreated.',
      ],
      example:
        '{"TimeCreated": "2026-12-04T23:41:07Z", "EventID": 4728, "TargetUserName": "Domain Admins",\n "MemberName": "CN=Kumar\\\\, Ravi,OU=Staff,DC=campus,DC=example", "SubjectUserName": "helpdesk02"}\n{"TimeCreated": "2026-12-04T10:00:00Z", "EventID": 4728, "TargetUserName": "Lab Assistants", ...}\n\nadmin_group_additions(events)\n  ->  [("2026-12-04T23:41:07Z", "Domain Admins", "Kumar, Ravi", "helpdesk02")]',
      rules: [
        'Additions only: 4728, 4732 and 4756. Removals and other events are ignored.',
        'Group names match the watch list in any case; report the group as it was logged.',
        'TimeCreated values are ISO strings in UTC, so sorting them as text is correct.',
        'Standard library only.',
      ],
    },
    hints: [
      'Two filters per event: is the EventID an addition, and is group.lower() in the lower-cased watch list?',
      'For member_name, skip the leading "CN=", then copy characters until an unescaped comma; a backslash means "take the next character as it is".',
      'Append (TimeCreated, group, member_name(MemberName, MemberSid), SubjectUserName) and sort by the first item.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Nesting: adding their account to a harmless-looking group that is itself a member of Domain Admins. Watch additions to nested groups too, or check effective membership.',
        'Changing who can manage the group (its ACL) or using AdminSDHolder instead of adding a member directly, which logs different events.',
        'Clearing or turning off Security logging after the change. Forward events to a SIEM as they happen, and alert on log clearing (event 1102).',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Iranian APT actors in a US federal network',
          year: '2022',
          text: 'CISA and the FBI reported that actors broke in through Log4Shell on an unpatched VMware Horizon server, then used Mimikatz to create a rogue domain administrator account and changed local administrator passwords on several hosts as a backup way in.',
          url: 'https://us-cert.cisa.gov/ncas/alerts/aa22-320a',
        },
      ],
      tools: ['Windows Security log and Windows Event Forwarding', 'Microsoft Defender for Identity', 'Microsoft Sentinel and Splunk SIEM', 'BloodHound (to see nested admin paths)'],
      refs: [
        { label: 'MITRE ATT&CK T1098.007 Additional Local or Domain Groups', url: 'https://attack.mitre.org/techniques/T1098/007/' },
        { label: 'Microsoft Learn: Audit Security Group Management (event list)', url: 'https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/auditing/audit-security-group-management' },
        { label: 'Elastic: Audit Security Group Management policy and event IDs', url: 'https://www.elastic.co/docs/reference/security/prebuilt-rules/audit_policies/windows/audit_security_group_management' },
        { label: 'CISA AA22-320A: Iranian government-sponsored APT actors compromise federal network', url: 'https://us-cert.cisa.gov/ncas/alerts/aa22-320a' },
      ],
    },
    editorial: [
      'Filter on the three addition event IDs and a case-insensitive watch list, then format each hit. member_name is a small state machine over the characters: skip "CN=", copy characters, treat a backslash as "copy the next one literally", stop at the first plain comma, and fall back to the SID when there is no name.',
      'The scan is O(n) over the events plus O(m log m) to sort m hits, and member_name is O(L) in the length of the DN. Because admin group changes are rare, this rule is cheap to run and almost every alert is worth a human look, which is why it is one of the first detections a new SOC turns on.',
    ],
    terms: ['least-privilege', 'log', 'soc', 'incident-response'],
  },
  {
    slug: 'cyber-off-hours-login',
    title: 'Flag logins outside working hours',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Easy',
    points: 100,
    minutes: 20,
    attack: { label: 'T1078 Valid Accounts', url: 'https://attack.mitre.org/techniques/T1078/' },
    live: true,
    summary: 'The payroll system should be quiet at 2 AM, on Sundays and on Christmas Day. Convert every login to office time (IST) and label the ones that fall on a weekend, a holiday or at night.',
    lesson: [
      'Paisa Patra is a small payroll start-up in Kochi. Its accountants work 9 to 7, Monday to Friday, and the payroll app is only used from the office. The login log, though, is written in UTC by a cloud server, and nobody reads it.',
      'An attacker with a stolen password often logs in when the real owner is asleep, so nobody notices the strange session. A login on a Sunday afternoon or at 1:30 AM is not proof of an attack, since people do work late, but it is a cheap and useful signal for a SOC to review.',
      'The catch is time zones. 20:00 UTC on a Friday is already 01:30 on Saturday in India. If you read the clock digits as written, you get the hour and even the day wrong. You will convert every login to office time first, and then check weekends, holidays and working hours.',
    ],
    hood: {
      text: [
        'ISO 8601 timestamps carry their offset, for example 2026-12-07T15:00:00Z (UTC) or 2026-12-07T20:30:00+05:30 (IST). datetime.fromisoformat parses the offset, and astimezone(timezone(timedelta(minutes=330))) converts any aware time to India Standard Time, which has no daylight saving.',
        'After conversion, weekday() gives 0 for Monday up to 6 for Sunday, date().isoformat() gives "YYYY-MM-DD" for the holiday check, and hour is compared with start <= hour < end so 09:00 counts as working time and 19:00 does not.',
        'Fixed rules like this one are easy to explain. Products also learn each user\'s own habits: Elastic\'s "Unusual Hour for a User to Logon" is a machine learning rule mapped to T1078 Valid Accounts.',
      ],
    },
    task: {
      statement: [
        'Write off_hours_logins(logins, start=9, end=19, holidays=(), tz_offset_minutes=330). logins is a list of (user, timestamp) pairs with ISO 8601 timestamps that carry an offset.',
        'Convert each login to office time. Its reason is "weekend" on Saturday or Sunday, else "holiday" if the office date is in holidays, else "night" if the hour is outside start <= hour < end. Return (user, "YYYY-MM-DD HH:MM" office time, reason) for flagged logins, in time order (ties by user).',
      ],
      example:
        'off_hours_logins([("rahul", "2026-12-07T23:14:00+05:30"), ("anita", "2026-12-07T04:00:00Z"),\n                  ("meena", "2026-12-05T11:00:00+05:30"), ("ravi", "2026-12-25T10:00:00+05:30")],\n                 holidays=["2026-12-25"])\n  ->  [("meena", "2026-12-05 11:00", "weekend"), ("rahul", "2026-12-07 23:14", "night"),\n       ("ravi", "2026-12-25 10:00", "holiday")]',
      rules: [
        'Timestamps may end in Z or carry an offset such as +05:30 or -08:00.',
        'Check weekend first, then holiday, then the hour.',
        'Use a fixed offset (datetime.timezone with a timedelta); zoneinfo is not needed.',
        'Standard library only.',
      ],
    },
    hints: [
      'Build office = timezone(timedelta(minutes=tz_offset_minutes)) once, before the loop.',
      'local = datetime.fromisoformat(stamp.replace("Z", "+00:00")).astimezone(office) gives the office clock.',
      'Use local.weekday() >= 5, local.date().isoformat() in holidays and not (start <= local.hour < end), and sort the results by the original moment.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Logging in during the victim\'s normal working hours, which is easy once they know the time zone from the company website.',
        'Using an account that legitimately works at night, such as a support rota or a service account, where off-hours activity is normal.',
        'Hiding in a long-lived session or API token that was created during the day, so no new login appears at night.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['Elastic Security machine learning rules', 'Microsoft Sentinel UEBA', 'Splunk User Behavior Analytics', 'Conditional Access time and location policies'],
      refs: [
        { label: 'MITRE ATT&CK T1078 Valid Accounts', url: 'https://attack.mitre.org/techniques/T1078/' },
        { label: 'Elastic: Unusual Hour for a User to Logon', url: 'https://www.elastic.co/guide/en/security/current/unusual-hour-for-a-user-to-logon.html' },
        { label: 'Python docs: datetime (aware objects and timezone)', url: 'https://docs.python.org/3/library/datetime.html' },
      ],
    },
    editorial: [
      'Convert first, decide second. Parse each timestamp into an aware datetime, convert it to the office offset, and then apply the three checks in order: weekend, holiday, hour. Keep the original moment with each flagged row so the output can be sorted by real time, not by clock digits.',
      'Each login is O(1), so the scan is O(n) and the sort O(n log n), with a set for O(1) holiday lookups. The rule is crude on purpose: it gives analysts a short list to review, and it works best combined with other signals such as a new device or impossible travel.',
    ],
    terms: ['log', 'soc', 'siem', 'zero-trust'],
  },
] satisfies Challenge[]
