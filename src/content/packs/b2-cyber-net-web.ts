import type { Challenge } from '../challenges'

// Batch 2, Networking basics and Web security: nine defence challenges (code in ../<slug>/*.py).
export default [
  {
    slug: 'cyber-beacon-detect',
    title: "Catch malware beaconing at regular intervals",
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Networking basics',
    level: 'Hard',
    points: 300,
    minutes: 45,
    attack: { label: "T1071.001 Application Layer Protocol: Web Protocols", url: "https://attack.mitre.org/techniques/T1071/001/" },
    live: true,
    summary: "Group connections by source and destination, merge bursts, and flag pairs whose check-ins keep a steady rhythm despite jitter and missed beats.",
    lesson: [
      "During placement season the training-and-placement office laptop starts acting slow. Nothing looks wrong on screen, but the campus firewall log shows it opening an HTTPS connection to the same unfamiliar host roughly every five minutes, day and night, even when nobody is logged in. People do not browse like that. Programs that phone home do.",
      "Malware that has a foothold usually does not keep a connection open. It sleeps, wakes up, asks its command-and-control (C2) server \"any jobs for me?\", and sleeps again. That regular check-in is called beaconing. Attack tools add jitter (a random change to each sleep) so the gaps are not identical, and a check-in can be missed when the laptop is closed.",
      "You will write the core of a beacon hunter: for every source and destination pair, turn the connection times into gaps between check-ins and ask how many of those gaps sit close to the typical gap. A person reading mail produces gaps from seconds to hours. A beacon produces the same gap again and again.",
    ],
    hood: {
      text: [
        "Firewalls and sensors such as Zeek write one record per connection: start time, source, destination, bytes. A single check-in may open more than one connection (a DNS lookup, then a TLS connection, then a retry), so connections a second or two apart are one event. After merging those, the beacon is a list of event times t1 < t2 < ... and the gaps g_i = t_(i+1) - t_i.",
        "Cobalt Strike, a commercial red-team tool that criminals also abuse, documents this directly: sleep 300 20 makes Beacon wait between 240 and 300 seconds between check-ins. That is uniform jitter, so the gaps cluster around 270 s. The median is a good centre because one missed check-in (a 540 s gap) or one long pause barely moves it, while it drags the mean.",
        "With the median m, count the gaps inside m plus or minus a tolerance (25% here). For a jittered beacon nearly all of them land inside; for human browsing, whose gaps look roughly exponential, only a small share do. Tools like RITA score the same idea with skew and dispersion of the gaps, plus the data sizes of each connection.",
      ],
    },
    task: {
      statement: [
        "detect_beacons(conns, min_events=6, burst=2.0, tolerance=0.25, min_score=0.8, min_period=10.0). conns is a list of (time_seconds, src_ip, dst_host) in any order.",
        "For each (src, dst) pair: sort the times; keep a time only if it is more than burst seconds after the last kept time; skip pairs with fewer than min_events kept times; compute the gaps and their median m; skip if m < min_period; flag the pair if at least min_score of the gaps satisfy |gap - m| <= tolerance * m.",
        "Return a sorted list of (src_ip, dst_host, round(m)).",
      ],
      example: "30 connections from 10.20.4.17 to cdn-update.example.net, 240-300 s apart\nplus 40 irregular connections to mail.college.example\n\ndetect_beacons(conns)  ->  [(\"10.20.4.17\", \"cdn-update.example.net\", 270)]",
      rules: [
        "Do not assume the input is sorted.",
        "Use the median gap, not the mean.",
        "Standard library only (statistics.median is fine).",
      ],
    },
    hints: [
      "Start with a dictionary from (src, dst) to a list of times, then handle each pair on its own.",
      "Merge bursts before you compute gaps: walk the sorted times and keep t only if t - last_kept > burst.",
      "m = statistics.median(gaps); close = sum(abs(g - m) <= tolerance * m for g in gaps); flag when close / len(gaps) >= min_score.",
    ],
    flip: {
      title: "How attackers get around this",
      points: [
        "Large or random jitter (Cobalt Strike accepts up to 99%) spreads the gaps so fewer fall inside the tolerance; hunters then add longer time windows and look at data sizes too.",
        "Very long sleeps (hours or days) leave few events per day, so a one-day window never reaches min_events.",
        "Hiding inside a busy, trusted destination (a cloud API, a CDN or a legitimate vendor domain) mixes the beacon with real traffic to the same host.",
      ],
    },
    industry: {
      incidents: [
        {
          name: "SUNBURST backdoor in SolarWinds Orion",
          year: "2020",
          text: "FireEye reported that the trojanised Orion update stayed dormant for up to two weeks, then contacted subdomains of avsvmcloud[.]com and disguised its HTTP C2 traffic as the Orion Improvement Program so it would blend in with normal SolarWinds check-ins.",
          url: "https://cloud.google.com/blog/topics/threat-intelligence/evasive-attacker-leverages-solarwinds-supply-chain-compromises-with-sunburst-backdoor",
        },
      ],
      tools: ["RITA (Active Countermeasures) beacon analysis", "Zeek conn.log", "Suricata", "Splunk or Elastic SIEM queries"],
      refs: [
        { label: "Cobalt Strike user guide: sleep and jitter", url: "https://hstechdocs.helpsystems.com/manuals/cobaltstrike/current/userguide/content/topics/post-exploitation_asynch-interactive.htm" },
        { label: "Active Countermeasures threat hunting labs: beacons", url: "https://activecm.github.io/threat-hunting-labs/beacons" },
        { label: "RITA on GitHub", url: "https://github.com/activecm/rita" },
        { label: "MITRE ATT&CK T1071.001", url: "https://attack.mitre.org/techniques/T1071/001/" },
      ],
    },
    editorial: [
      "Group times per pair with a defaultdict(list), sort each list, merge bursts in one pass, then compute the gaps and their median. Counting gaps within tolerance * m of the median gives a share between 0 and 1 that ignores a few missed check-ins and is not fooled by uniform jitter. Pairs with too few events or a period below min_period are skipped before any maths.",
      "Sorting dominates: O(n log n) time for n connections and O(n) space for the grouped lists. In a real network you run this per day or per week over Zeek logs, and you add an allow list for known regular jobs such as NTP, update checkers and monitoring agents, which beacon honestly.",
    ],
    terms: ["ioc", "siem", "malware"],
  },
  {
    slug: 'cyber-dns-tunnel-entropy',
    title: "Flag DNS tunnelling by subdomain entropy",
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Networking basics',
    level: 'Medium',
    points: 200,
    minutes: 30,
    attack: { label: "T1071.004 Application Layer Protocol: DNS", url: "https://attack.mitre.org/techniques/T1071/004/" },
    live: true,
    summary: "Measure how many different, random-looking subdomains each client sends under one domain and flag the pairs that look like data hidden in DNS.",
    lesson: [
      "The hostel Wi-Fi has a captive portal: until you log in, every website is blocked. Yet DNS lookups still work, because the portal needs them. A clever student discovers that a program can smuggle web traffic out inside DNS questions and get free internet without logging in. Malware uses the same trick to leak files out of a company network.",
      "The idea is simple. The attacker owns a domain, say tunnel.example, and runs its name server. The infected machine encodes a chunk of data as text and asks for 4a6f62.73.tunnel.example. The resolver dutifully forwards the question to the attacker's server, which reads the data from the name and can answer with more data. Firewalls that allow DNS allow the tunnel too.",
      "Encoded data looks random, and every query is different. Normal browsing asks for a few readable names many times. So you will look at each client and each registered domain, count the distinct subdomains, and measure how random they look with Shannon entropy.",
    ],
    hood: {
      text: [
        "A DNS name is a list of labels, each at most 63 bytes, the whole name at most 255 bytes on the wire (RFC 1035). Tunnels pack data into labels using hex (16 symbols), base32 (32 symbols) or a DNS-safe base64. Unit 42 found OilRig tools such as Helminth sending hex-encoded data, which needs two characters per byte.",
        "Shannon entropy H = -sum(p_c * log2 p_c) over the characters of a string tells you how many bits each character carries. A 32-character random hex string scores about 3.6 bits; readable names like www or mail score under 2. A long readable name can score as high as hex, which is why entropy alone is not enough and you also require many different subdomains.",
        "Reverse lookups are a good trap: a mail server checking IPv6 senders asks for 32 hex nibbles under ip6.arpa, unique every time. But server addresses are mostly zeros, so their entropy is low. You also have to group by the registered domain, not the last two labels: results.vtu.ac.in belongs to vtu.ac.in, because ac.in is a public suffix.",
      ],
    },
    task: {
      statement: [
        "detect_dns_tunnels(queries, min_unique=30, min_len=24, min_entropy=3.4). queries is a list of (client_ip, qname).",
        "Use the provided split_name(qname) -> (subdomain_text, base_domain) and entropy(s). For each (client, base) pair, collect the set of distinct non-empty subdomains. Flag the pair if it has at least min_unique of them, their average length is at least min_len, and their average entropy is at least min_entropy.",
        "Return a sorted list of (client_ip, base_domain, number_of_unique_subdomains).",
      ],
      example: "60 queries like 9f3a...c1.0004.updates-cdn.example from 10.8.3.21\n80 queries for my-college-placement-portal-results-2026.example.in\n\ndetect_dns_tunnels(queries)  ->  [(\"10.8.3.21\", \"updates-cdn.example\", 60)]",
      rules: [
        "Count distinct subdomains, not queries.",
        "Names are case-insensitive and may end with a dot; split_name already handles that.",
        "Standard library only.",
      ],
    },
    hints: [
      "The starter counts every long query. A long name repeated 80 times should count once.",
      "Store a set of subdomains per (client, base) key, then compute the averages once per key.",
      "avg_len = sum(map(len, names)) / len(names) and avg_ent = sum(entropy(s) for s in names) / len(names); flag when all three thresholds pass.",
    ],
    flip: {
      title: "How attackers get around this",
      points: [
        "Encoding data as dictionary words lowers the entropy so each name looks readable.",
        "Sending very little data, slowly, keeps the number of unique subdomains per day under the threshold.",
        "Spreading queries over many domains or many infected machines splits the count so no single pair stands out.",
      ],
    },
    industry: {
      incidents: [
        {
          name: "OilRig's DNS tunnelling tools",
          year: "2019",
          text: "Unit 42 documented how the OilRig group used DNS tunnelling for C2 in several tools, including Helminth (seen since at least May 2016) and BONDUPDATER, encoding data in subdomains as hex or custom base64.",
          url: "https://unit42.paloaltonetworks.com/dns-tunneling-in-the-wild-overview-of-oilrigs-dns-tunneling/",
        },
      ],
      tools: ["Zeek dns.log", "RITA (DNS tunnelling checks)", "Suricata DNS rules", "Splunk or Elastic queries on query length and entropy"],
      refs: [
        { label: "Unit 42: DNS Tunneling in the Wild: Overview of OilRig's DNS Tunneling", url: "https://unit42.paloaltonetworks.com/dns-tunneling-in-the-wild-overview-of-oilrigs-dns-tunneling/" },
        { label: "RFC 1035: Domain names, implementation and specification", url: "https://www.rfc-editor.org/rfc/rfc1035" },
        { label: "RITA on GitHub", url: "https://github.com/activecm/rita" },
        { label: "MITRE ATT&CK T1071.004", url: "https://attack.mitre.org/techniques/T1071/004/" },
      ],
    },
    editorial: [
      "One pass builds a dict from (client, base) to a set of subdomains. A second pass over the keys skips small sets and computes the average length and average entropy of each remaining set. Requiring all three signals (many unique names, long names, random-looking names) is what keeps repeated long names, short CDN names and low-entropy reverse lookups out of the results.",
      "Time is O(total characters) for the entropy counts plus O(n) for the grouping; space is O(distinct names). In production you compute this over a sliding hour or day and add an allow list for known high-volume domains such as anti-virus or CDN lookups.",
    ],
    terms: ["dns", "exfiltration"],
  },
  {
    slug: 'cyber-acl-shadowed-rules',
    title: "Find shadowed rules in an access list",
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Networking basics',
    level: 'Hard',
    points: 300,
    minutes: 50,
    attack: { label: "T1562.004 Impair Defenses: Disable or Modify System Firewall", url: "https://attack.mitre.org/techniques/T1562/004/" },
    live: true,
    summary: "Treat every ACL rule as a box of packets and find rules that earlier rules cover completely, alone or together, so they can never fire.",
    lesson: [
      "The college network team has an access list that has grown for ten years: 300 lines, written by five different admins, most without comments. Someone adds \"permit SSH from the staff VLAN\" at the bottom, tests it, and it does not work. Nobody can say why without reading every line above it.",
      "Access lists are checked top to bottom and the first match wins. If earlier rules already catch every packet a rule would match, that rule is dead. When the dead rule has a different action it is shadowed, and the list silently does something different from what its author meant. When it has the same action it is redundant: harmless, but clutter that hides real mistakes.",
      "You will write the audit that network teams run before a change window: for each rule, work out whether any packet can still reach it.",
    ],
    hood: {
      text: [
        "Each rule matches a range of protocols, a range of source addresses, a range of destination addresses and a range of ports. A CIDR block like 10.1.0.0/16 is just the integer range 167837696 to 167903231, so a rule is a four-dimensional box. A packet is a point; the first box that contains it decides.",
        "Checking one earlier rule at a time misses the hard case: 10.0.0.0/9 and 10.128.0.0/9 together cover 10.0.0.0/8, though neither does alone. The fix is to keep the part of the rule that is still reachable as a list of boxes and subtract each earlier overlapping box. Subtracting one box from another leaves at most two slices per dimension, so at most eight pieces. If nothing is left, the rule is dead.",
        "Al-Shaer and Hamed's classification calls these anomalies shadowing (covered by rules with a different action) and redundancy (same action). Tools like Batfish answer the same question with a filterLineReachability query, which reports the unreachable line, the blocking lines and whether their actions differ.",
      ],
    },
    task: {
      statement: [
        "find_dead_rules(rules). rules is an ordered list of dicts with action (permit or deny), proto (ip, icmp, tcp, udp), src and dst (CIDR or any), port (any, \"22\" or \"8000-8100\"). The provided to_box(rule) turns a rule into four inclusive (lo, hi) ranges.",
        "Return a list of (index, kind, blocking), in index order, for every rule that earlier rules cover completely. blocking is the sorted list of every earlier rule index whose box overlaps the dead rule. kind is \"redundant\" if all blocking rules have the same action as the dead rule, else \"shadowed\".",
      ],
      example: "0: deny   tcp 172.16.0.0/12 -> 10.0.5.10/32 port 22\n1: permit tcp 172.16.4.0/24 -> 10.0.5.10/32 port 22\n\nfind_dead_rules(rules)  ->  [(1, \"shadowed\", [0])]",
      rules: [
        "A rule can be covered by several earlier rules together.",
        "Partial overlap is not dead: some packets still reach the rule.",
        "Standard library only (ipaddress is fine).",
      ],
    },
    hints: [
      "Write overlaps(a, b): two boxes overlap when their ranges overlap in all four dimensions.",
      "Write subtract(box, cut) that returns the pieces of box outside cut: for each dimension, cut off the part below and the part above, then narrow that dimension to the overlap before moving on.",
      "For rule i start with left = [box_i]; for each earlier overlapping j, record j and replace left with the pieces of every box minus box_j. The rule is dead when left is empty.",
    ],
    flip: {
      title: "How attackers get around this",
      points: [
        "A shadowed deny is a hole: an attacker scanning from the range the deny was meant to block gets the earlier permit instead.",
        "Attackers who gain admin access add a broad permit near the top, which shadows the denies below it while the list still looks long and strict.",
        "Overlap analysis only sees the ACL; NAT, routing and other devices on the path can still let traffic around it, so audits must look at the whole path.",
      ],
    },
    industry: {
      incidents: [
        {
          name: "A quantitative study of firewall configuration errors",
          year: "2004",
          text: "Avishai Wool analysed real corporate firewall rule sets and found that they routinely violated well-established security guidelines.",
          url: "https://ieeexplore.ieee.org/abstract/document/1306389",
        },
      ],
      tools: ["Batfish filterLineReachability", "Cisco packet-tracer", "AlgoSec / Tufin firewall policy analysers", "iptables-save review"],
      refs: [
        { label: "Batfish: access-lists and firewall rules (filterLineReachability)", url: "https://batfish.readthedocs.io/en/latest/notebooks/filters.html" },
        { label: "Al-Shaer, Hamed, Boutaba, Hasan: Conflict Classification and Analysis of Distributed Firewall Policies (IEEE JSAC 2005)", url: "https://rboutaba.cs.uwaterloo.ca/Papers/Journals/2005/Ehab05.pdf" },
        { label: "Wool: A quantitative study of firewall configuration errors (IEEE Computer 2004)", url: "https://ieeexplore.ieee.org/abstract/document/1306389" },
        { label: "Python ipaddress docs", url: "https://docs.python.org/3/library/ipaddress.html" },
      ],
    },
    editorial: [
      "Convert every rule to a box once. For rule i, keep the reachable remainder as a list of boxes, and for each earlier rule that overlaps the original box, record it as blocking and subtract it from every remaining piece. Box subtraction walks the four dimensions, emitting the slice below and above the cut and narrowing to the overlap. When the remainder is empty the rule is dead; compare actions to name it shadowed or redundant.",
      "For n rules the worst case is O(n^2) pairs times the number of pieces, which can grow, but real lists stay small because most rules do not overlap and each subtraction makes at most eight pieces. Space is O(pieces). Batfish solves the same problem with binary decision diagrams, which scale to very large lists.",
    ],
    terms: ["firewall"],
  },
  {
    slug: 'cyber-ssrf-allowlist',
    title: "Stop SSRF with a URL allowlist",
    domain: 'cyber',
    side: 'defence',
    kind: 'patch',
    track: 'Web security',
    level: 'Hard',
    points: 300,
    minutes: 40,
    attack: { label: "T1552.005 Unsecured Credentials: Cloud Instance Metadata API", url: "https://attack.mitre.org/techniques/T1552/005/" },
    owasp: "A10:2021 Server-Side Request Forgery (SSRF)",
    live: true,
    summary: "A poster-preview service fetches any URL you give it. Parse the URL, allow only listed hosts on https, and refuse names that resolve to internal addresses.",
    lesson: [
      "The fest website lets clubs paste an image link for their event poster, and the server downloads it to make a thumbnail. One evening a student pastes http://169.254.169.254/latest/meta-data/ instead, and the \"thumbnail\" comes back as text: the cloud server's own metadata, including temporary access keys.",
      "This is server-side request forgery (SSRF): the attacker cannot reach the internal network, but the server can, and it will fetch whatever URL it is told. Internal admin pages, databases on 10.x addresses and the cloud metadata service all trust requests that come from inside.",
      "A senior already added a check that the URL starts with https://cdn.collegefest.in. That stops nothing: https://cdn.collegefest.in@169.254.169.254/ starts with that text too. The real fix is to parse the URL, compare the host exactly with an allow list, and check where the name actually points.",
    ],
    hood: {
      text: [
        "A URL is scheme://userinfo@host:port/path. Everything before an @ in the authority is a username, so in https://cdn.collegefest.in@169.254.169.254/ the host is 169.254.169.254. urllib.parse.urlsplit separates the parts; .hostname is lower-cased, and .port raises ValueError for a non-number.",
        "Even an exact host match is not enough if the attacker controls the name's DNS, or a record is stale: the name can resolve to 127.0.0.1, 10.0.0.5 or the link-local 169.254.169.254. ipaddress.ip_address(x).is_global is False for private, loopback, link-local, shared (100.64.0.0/10) and unspecified addresses. IPv4-mapped IPv6 such as ::ffff:127.0.0.1 should be unwrapped first.",
        "There is still a gap between checking and fetching: DNS rebinding answers the check with a public address and the fetch with an internal one. Production code connects to the exact IP it checked and disables redirects. On AWS, IMDSv2 adds a second layer: metadata needs a session token obtained with a PUT request, which most SSRF bugs cannot send.",
      ],
    },
    task: {
      statement: [
        "Fix is_safe_url(url, allowed_hosts, resolve). resolve(host) returns a list of IP strings ([] if the name does not resolve).",
        "Return True only if: the scheme is https; there is no username or password; the host (lower-case, trailing dot removed) is exactly one of allowed_hosts; the port is absent or 443; resolve(host) returns at least one address and every address is global and not multicast (unwrap IPv4-mapped IPv6 first). Otherwise return False. Never raise.",
      ],
      example: "is_safe_url(\"https://cdn.collegefest.in/posters/day1.png\", ALLOWED, resolve)              -> True\nis_safe_url(\"https://cdn.collegefest.in@169.254.169.254/latest/meta-data/\", ALLOWED, resolve) -> False\nis_safe_url(\"https://cdn.collegefest.in.evil.example/x.png\", ALLOWED, resolve)           -> False",
      rules: [
        "Parse with urllib.parse.urlsplit; never use startswith or in on the raw URL.",
        "Refuse if any resolved address is internal, not just the first.",
        "Wrap parsing in try/except so malformed input returns False.",
      ],
    },
    hints: [
      "Print urlsplit(url).hostname for the @ example. Which host would the server really contact?",
      "After the host and port checks, call resolve(host) and test every address with ipaddress: ip.is_global and not ip.is_multicast.",
      "For IPv6, if ip.ipv4_mapped is not None, check ip.ipv4_mapped instead. Catch ValueError from .port and ip_address and return False.",
    ],
    flip: {
      title: "How attackers get around this",
      points: [
        "DNS rebinding: a name that resolves to a public IP during the check and to 127.0.0.1 a second later, when the fetch happens.",
        "Open redirects on an allowed host: the fetch follows a 302 to an internal address unless redirects are disabled or re-checked.",
        "Alternative address forms (decimal 2130706433, octal, IPv6) and parser differences between the checker and the HTTP client.",
      ],
    },
    industry: {
      incidents: [
        {
          name: "Capital One breach",
          year: "2019",
          text: "An attacker used an SSRF weakness in a misconfigured web application firewall on AWS to request the instance metadata service, received the firewall role's temporary credentials, and used its excessive permissions to read data on more than 100 million credit applications from S3.",
          url: "https://krebsonsecurity.com/2019/08/what-we-can-learn-from-the-capital-one-hack/",
        },
      ],
      tools: ["AWS IMDSv2 (session-token metadata)", "Burp Suite Collaborator", "Python urllib.parse and ipaddress", "Egress firewall rules for app servers"],
      refs: [
        { label: "OWASP Top 10 2021: A10 Server-Side Request Forgery", url: "https://owasp.org/Top10/2021/A10_2021-Server-Side_Request_Forgery_(SSRF)/" },
        { label: "KrebsOnSecurity: What We Can Learn from the Capital One Hack", url: "https://krebsonsecurity.com/2019/08/what-we-can-learn-from-the-capital-one-hack/" },
        { label: "AWS Security Blog: defense in depth for the EC2 instance metadata service (IMDSv2)", url: "https://aws.amazon.com/blogs/security/defense-in-depth-open-firewalls-reverse-proxies-ssrf-vulnerabilities-ec2-instance-metadata-service/" },
        { label: "MITRE ATT&CK T1552.005", url: "https://attack.mitre.org/techniques/T1552/005/" },
      ],
    },
    editorial: [
      "Parse once with urlsplit and check the parts in order of cost: scheme, userinfo, exact host in the allow list, port, and only then DNS. Every resolved address must pass is_global and not is_multicast after unwrapping IPv4-mapped IPv6, and an empty answer is a refusal. Any exception during parsing means the URL is not something you understand, so the answer is False.",
      "Each check is O(length of the URL) plus one resolver call and O(k) for k addresses. The deeper lesson is defence in depth: an allow list in code, connecting to the checked IP, no redirects, IMDSv2 on the server and an egress firewall, because any one of them can be bypassed alone.",
    ],
    terms: ["owasp-top-10", "least-privilege"],
  },
  {
    slug: 'cyber-cmd-injection-fix',
    title: "Fix command injection in a ping tool",
    domain: 'cyber',
    side: 'defence',
    kind: 'patch',
    track: 'Web security',
    level: 'Medium',
    points: 200,
    minutes: 25,
    attack: { label: "T1059.004 Command and Scripting Interpreter: Unix Shell", url: "https://attack.mitre.org/techniques/T1059/004/" },
    owasp: "A03:2021 Injection",
    live: true,
    summary: "A lab-status page pings any host typed into a form through a shell. Build an argument list instead and accept only real host names, IP addresses and small counts.",
    lesson: [
      "The computer lab has a status page where students type a machine name, say lab-pc-12, and the server pings it to see if it is up. It is built in five minutes: take the form value and run ping -c 4 followed by that value. Then someone types 8.8.8.8; cat /etc/passwd and the page prints the password file under the ping output.",
      "This is OS command injection. The program built one string and handed it to a shell, and to a shell ; && | $( ) and backticks are not text, they are instructions to run more commands. Whatever the attacker types runs with the web server's permissions.",
      "The fix has two parts. Do not use a shell at all: pass a list of arguments to the program, so the host is always exactly one argument. Then validate what goes in, because even without a shell a host like -f is read by ping as an option.",
    ],
    hood: {
      text: [
        "subprocess.run(\"ping -c 4 \" + host, shell=True) starts /bin/sh -c with your string; the shell splits it into words and interprets metacharacters. subprocess.run([\"ping\", \"-c\", \"4\", host]) skips the shell: the operating system starts ping with exactly those four strings, so a ; inside host is just a strange character in a host name.",
        "Argument injection is the leftover risk. Programs read any argument starting with - as an option, so a host of --help or -f changes what ping does. Valid host names never start with a dash: each label is 1 to 63 letters, digits or hyphens, not starting or ending with a hyphen, and the whole name is at most 253 characters. IP addresses can be checked with ipaddress.ip_address.",
        "The same bug keeps appearing in network devices whose web interfaces wrap shell tools. In CVE-2022-30525, Zyxel firewalls passed an unauthenticated request field into os.system, letting attackers run commands as the nobody user.",
      ],
    },
    task: {
      statement: [
        "Fix ping_command(host, count=\"4\"). Return [\"ping\", \"-c\", N, host] where N is the count as a decimal string.",
        "Raise ValueError if host is not a string that is either a valid IP address or a valid host name (labels of a-z, 0-9 and hyphen, 1-63 characters, no hyphen at either end, total length at most 253, one trailing dot allowed), or if count is not a whole number from 1 to 10 (an int or a string of ASCII digits).",
      ],
      example: "ping_command(\"lab-pc-12.cse.example\")      -> [\"ping\", \"-c\", \"4\", \"lab-pc-12.cse.example\"]\nping_command(\"8.8.8.8; cat /etc/passwd\")   -> ValueError\nping_command(\"-f\")                         -> ValueError",
      rules: [
        "Never return a shell command (no sh -c, no single string).",
        "Validate with an allow list of what a host looks like, not a list of bad characters.",
        "Host names are case-insensitive: LAB-PC-12 is valid.",
      ],
    },
    hints: [
      "Start with the return value: a list of four strings, no shell.",
      "Try ipaddress.ip_address(host) first; if it raises ValueError, check the name label by label.",
      "A label regex like [a-z0-9]([a-z0-9-]{0,61}[a-z0-9])? with fullmatch on each lower-cased label rejects -f, spaces, ; and empty labels. For count use str(count).isascii() and .isdigit() and 1 <= int(...) <= 10.",
    ],
    flip: {
      title: "How attackers get around this",
      points: [
        "Blocklists miss something: a newline instead of ;, $IFS instead of a space, or a backtick the developer forgot.",
        "Argument injection with no shell at all: options like -o, --output or --config passed to tools such as curl, tar or ssh.",
        "Second-order injection: a value stored safely today (a device name, a file name) is later pasted into a shell command by a cron job or admin script.",
      ],
    },
    industry: {
      incidents: [
        {
          name: "Zyxel firewall command injection (CVE-2022-30525)",
          year: "2022",
          text: "Rapid7 found that several Zyxel firewall models passed a field from an unauthenticated HTTP request into os.system, allowing remote command execution. Zyxel patched it on 28 April 2022 and Rapid7 published details on 12 May 2022.",
          url: "https://www.rapid7.com/blog/post/2022/05/12/cve-2022-30525-fixed-zyxel-firewall-unauthenticated-remote-command-injection/",
        },
      ],
      tools: ["Bandit (subprocess with shell=True check)", "Semgrep command-injection rules", "Burp Suite", "CodeQL"],
      refs: [
        { label: "OWASP OS Command Injection Defense Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/OS_Command_Injection_Defense_Cheat_Sheet.html" },
        { label: "OpenStack security guidelines: avoid shell=True", url: "https://security.openstack.org/guidelines/dg_avoid-shell-true.html" },
        { label: "Rapid7: CVE-2022-30525 Zyxel firewall unauthenticated remote command injection", url: "https://www.rapid7.com/blog/post/2022/05/12/cve-2022-30525-fixed-zyxel-firewall-unauthenticated-remote-command-injection/" },
        { label: "CWE-88: Argument injection", url: "https://cwe.mitre.org/data/definitions/88.html" },
      ],
    },
    editorial: [
      "Return an argument list so no shell ever parses the input, then validate both fields with allow lists: ipaddress.ip_address for addresses, and a per-label regex plus length limits for names. The label rule alone rejects every shell metacharacter, whitespace and a leading dash. The count is accepted only as ASCII digits in range and re-serialised with str(int(...)).",
      "Validation is O(length of host) time and O(1) extra space. In a real app prefer a library over a subprocess when one exists (for example a socket-based reachability check), and run what remains with the least privileges possible.",
    ],
    terms: ["owasp-top-10", "least-privilege"],
  },
  {
    slug: 'cyber-idor-fix',
    title: "Fix an IDOR in an invoice API",
    domain: 'cyber',
    side: 'defence',
    kind: 'patch',
    track: 'Web security',
    level: 'Medium',
    points: 200,
    minutes: 20,
    owasp: "A01:2021 Broken Access Control",
    live: true,
    summary: "Logged-in students can read anyone's fest-pass invoice by changing the number in the URL. Check ownership where the invoice is loaded and answer 404 for other people's.",
    lesson: [
      "You buy a fest pass online and get a link to your invoice: /api/invoices/1042. Out of curiosity you change it to 1041, and the page shows another student's name, amount and UPI reference. Change it to 1040 and there is another. Nobody hacked a password; the server simply never asked whether invoice 1041 was yours.",
      "This is an insecure direct object reference (IDOR): the API takes an object id from the request and returns that object to anyone who is logged in. OWASP lists it under Broken Access Control, the top category of the 2021 Top 10. Sequential numbers make it worse, because one valid id tells you all the others.",
      "The fix is an authorisation check on every object, every time: is this user the owner, or someone whose role allows it? And refuse in a way that does not reveal whether the invoice exists.",
    ],
    hood: {
      text: [
        "Authentication answers \"who are you?\" (the session cookie says s101). Authorisation answers \"may you do this to that object?\". IDOR is what you get when the code does the first and forgets the second, usually because the front end only ever shows users their own links.",
        "Both endpoints here load the invoice through one helper, _load_invoice. Putting the owner check inside that helper fixes the JSON view and the PDF download together, and any endpoint added later inherits it. Checking in each handler is how one endpoint gets missed.",
        "Return the same 404 for \"does not exist\" and \"not yours\". A 403 for other people's invoices lets an attacker map which ids are real. Random ids such as UUIDs make guessing harder, but they are not access control: ids leak through shared links, logs and browser history.",
      ],
    },
    task: {
      statement: [
        "Fix _load_invoice(db, user, invoice_id) so it returns the invoice only if inv[\"owner\"] == user[\"id\"] or user[\"role\"] == \"accounts\", else None.",
        "get_invoice and download_invoice then return (404, {\"error\": \"invoice not found\"}) for other people's invoices, exactly as for missing ones. Keep the 401 for logged-out users and the 200 responses unchanged.",
      ],
      example: "get_invoice(db, {\"id\": \"s101\", \"role\": \"student\"}, \"1041\")   -> (200, {\"id\": 1041, ...})   # hers\nget_invoice(db, {\"id\": \"s101\", \"role\": \"student\"}, \"1042\")   -> (404, {\"error\": \"invoice not found\"})\ndownload_invoice(db, {\"id\": \"a7\", \"role\": \"accounts\"}, \"1042\") -> (200, b\"%PDF ...\")",
      rules: [
        "One check, in the shared loader, covers both endpoints.",
        "Never trust an owner id sent by the client; use the session user.",
        "Non-numeric ids are 404 as before.",
      ],
    },
    hints: [
      "Log in as s101 and request 1042. Which line decides what comes back?",
      "The loader already gets user. After finding the invoice, compare its owner with user[\"id\"].",
      "if inv is None or (inv[\"owner\"] != user.get(\"id\") and user.get(\"role\") != \"accounts\"): return None",
    ],
    flip: {
      title: "How attackers get around this",
      points: [
        "They look for the one endpoint that skipped the check: exports, PDF downloads, old API versions (/v1/) and mobile-only APIs.",
        "They change ids inside JSON bodies, GraphQL arguments and file names, not just in the URL path.",
        "They try write operations (PUT, DELETE) on other people's objects, which are sometimes checked less carefully than reads.",
      ],
    },
    industry: {
      incidents: [
        {
          name: "First American Financial document exposure",
          year: "2019",
          text: "KrebsOnSecurity reported that about 885 million title-insurance documents, going back to 2003, were viewable without authentication: anyone with one document link could see others by changing a number in the URL.",
          url: "https://krebsonsecurity.com/2019/05/first-american-financial-corp-leaked-hundreds-of-millions-of-title-insurance-records/",
        },
      ],
      tools: ["Burp Suite with the Autorize extension", "OWASP ZAP", "Framework object-level permissions (Django, Spring Security)", "Semgrep rules for missing ownership checks"],
      refs: [
        { label: "OWASP Top 10 2021: A01 Broken Access Control", url: "https://owasp.org/Top10/2021/A01_2021-Broken_Access_Control/" },
        { label: "KrebsOnSecurity: First American Financial Corp. leaked hundreds of millions of title insurance records", url: "https://krebsonsecurity.com/2019/05/first-american-financial-corp-leaked-hundreds-of-millions-of-title-insurance-records/" },
        { label: "OWASP Authorization Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html" },
      ],
    },
    editorial: [
      "Add the ownership rule to the single place that loads invoices: after the id parses and the invoice exists, return it only to its owner or to the accounts role, and otherwise return None. Both handlers already turn None into the same 404, so missing and forbidden look identical and the PDF endpoint is fixed for free.",
      "The check is O(1) per request. In real systems the cleaner version is to make the query itself scoped (WHERE id = ? AND owner_id = ?) so there is no way to load an object without the user's context.",
    ],
    terms: ["owasp-top-10", "least-privilege"],
  },
  {
    slug: 'cyber-jwt-verify',
    title: "Verify a JWT properly and refuse alg: none",
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Web security',
    level: 'Medium',
    points: 200,
    minutes: 30,
    attack: { label: "T1606 Forge Web Credentials", url: "https://attack.mitre.org/techniques/T1606/" },
    owasp: "A07:2021 Identification and Authentication Failures",
    live: true,
    summary: "Check a JSON Web Token the way the server should: fixed algorithm HS256, constant-time signature check, exp and nbf, and a clean ValueError for anything malformed.",
    lesson: [
      "The fest volunteer app logs you in once and hands your phone a token: three chunks of base64 joined by dots. The app sends it with every request, and the server reads your name and role (volunteer) from the middle chunk. If anyone could edit that chunk to say role: admin, they could open the gate scanner settings.",
      "That is why a JSON Web Token (JWT) carries a signature: an HMAC over the first two chunks with a key only the server knows. Change one character of the payload and the signature no longer matches. But the first chunk, the header, says which algorithm was used, and in 2015 researchers found libraries that believed it, including alg: none, meaning no signature at all.",
      "You will write a verifier that decides the algorithm itself, checks the signature in constant time, checks the expiry and not-before times, and rejects every malformed token with a ValueError.",
    ],
    hood: {
      text: [
        "A signed JWT (RFC 7519, using JWS) is base64url(header) . base64url(payload) . base64url(signature), with the = padding removed. For HS256 the signature is HMAC-SHA256(key, ascii(header_part + \".\" + payload_part)). You verify by recomputing it over the exact text you received, not over re-encoded JSON.",
        "RFC 8725 (JWT best current practice, 2020) says libraries must let the caller fix the set of allowed algorithms and should not accept none unless explicitly asked. The other classic trap is key confusion: a server expecting RS256 that lets the token say HS256 ends up using its public key as an HMAC secret, and public keys are public.",
        "exp is the first moment the token is invalid (now must be before it); nbf is the first moment it is valid (now must be at or after it). Python's base64.urlsafe_b64decode silently drops characters outside the alphabet, so check the characters yourself. Compare signatures with hmac.compare_digest, whose running time does not depend on how many leading bytes match.",
      ],
    },
    task: {
      statement: [
        "verify_jwt(token, key, now) returns the payload dict of a valid token. key is bytes; now is Unix seconds.",
        "Raise ValueError if: the token is not a string with exactly three dot-separated parts; a part is not valid unpadded base64url; the header or payload is not a JSON object; header[\"alg\"] is not exactly \"HS256\"; the signature does not match (use hmac.compare_digest); exp or nbf is present but not a number; now >= exp; now < nbf.",
      ],
      example: "verify_jwt(good_token, KEY, now)              -> {\"sub\": \"s101\", \"role\": \"volunteer\", \"exp\": ...}\nverify_jwt(\"eyJhbGciOiJub25lIn0.eyJyb2xl...\", KEY, now) -> ValueError   # alg none\nverify_jwt(good_token, KEY, exp)               -> ValueError   # expired",
      rules: [
        "The server, not the token, decides the algorithm: only HS256.",
        "Verify the signature before trusting anything in the payload.",
        "Standard library only (base64, hmac, hashlib, json, re).",
      ],
    },
    hints: [
      "The starter returns the claims when alg is none. What should a server that only issues HS256 do with any other alg?",
      "Split into exactly three parts, check each against [A-Za-z0-9_-]*, decode with padding added, and json.loads the header and payload, requiring dicts.",
      "expected = hmac.new(key, f\"{h}.{p}\".encode(), hashlib.sha256).digest(); compare with hmac.compare_digest(sig, expected); then check exp and nbf against now.",
    ],
    flip: {
      title: "How attackers get around this",
      points: [
        "Algorithm tricks: none, None, or HS256 with the server's public RSA key when the verifier lets the header choose.",
        "Weak HMAC secrets: a token captured once can be brute-forced offline with tools like hashcat, then any payload can be signed.",
        "Header fields that point at keys (jku, x5u, kid) abused to make the server fetch or select an attacker-controlled key.",
      ],
    },
    industry: {
      incidents: [
        {
          name: "Critical vulnerabilities in JSON Web Token libraries",
          year: "2015",
          text: "Tim McLean showed that several JWT libraries accepted alg: none tokens as verified, and that RS256/HS256 key confusion let attackers sign tokens with a server's public key. The Node.js jsonwebtoken key-confusion bug was later catalogued as CVE-2015-9235 (fixed in 4.2.2).",
          url: "https://auth0.com/blog/critical-vulnerabilities-in-json-web-token-libraries",
        },
      ],
      tools: ["PyJWT and python-jose (with an explicit algorithms list)", "jwt.io debugger", "Burp Suite JWT Editor extension", "hashcat (weak HMAC secret testing)"],
      refs: [
        { label: "RFC 7519: JSON Web Token (JWT)", url: "https://datatracker.ietf.org/doc/html/rfc7519" },
        { label: "RFC 8725: JSON Web Token Best Current Practices", url: "https://datatracker.ietf.org/doc/html/rfc8725" },
        { label: "Auth0 blog: Critical vulnerabilities in JSON Web Token libraries", url: "https://auth0.com/blog/critical-vulnerabilities-in-json-web-token-libraries" },
        { label: "NVD: CVE-2015-9235", url: "https://nvd.nist.gov/vuln/detail/CVE-2015-9235" },
      ],
    },
    editorial: [
      "Parse strictly, decide early: three parts, strict base64url, header must be a JSON object with alg exactly HS256. Recompute the HMAC over the received header.payload text and compare with hmac.compare_digest before reading any claim. Only then decode the payload and check the numeric exp and nbf against now, rejecting at now >= exp and now < nbf.",
      "Everything is linear in the token length: O(n) time and space. In real code use a maintained library, but call it the same way: decode(token, key, algorithms=[\"HS256\"]), never with the algorithm taken from the token.",
    ],
    terms: ["hashing", "owasp-top-10"],
  },
  {
    slug: 'cyber-waf-sqli-rule',
    title: "Write a WAF rule that spots SQL injection",
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Web security',
    level: 'Medium',
    points: 200,
    minutes: 35,
    attack: { label: "T1190 Exploit Public-Facing Application", url: "https://attack.mitre.org/techniques/T1190/" },
    owasp: "A03:2021 Injection",
    live: true,
    summary: "Decode, lower-case and strip comments from a request parameter, then match a small set of SQL injection patterns without blocking names like O'Brien.",
    lesson: [
      "The old results portal of a college was written years ago, nobody can safely change its code before exam results come out, and its search box is known to build SQL by gluing strings. The network team decides to put a web application firewall (WAF) in front of it as a stopgap: a filter that inspects every request and blocks the ones that look like SQL injection.",
      "A first attempt blocks the exact text ' or 1=1. Attackers immediately send ' OR 1=1, then '/**/or/**/1=1, then %27%20OR%201%3D1. Each one means the same thing to the database. Meanwhile a student named D'Souza must still be able to search for her own result.",
      "You will write that rule: normalise the input the way the server will see it, then look for the shapes SQL injection takes (a quote followed by OR and a comparison, UNION SELECT, a quote followed by a comment, stacked statements, sleep functions) rather than exact strings.",
    ],
    hood: {
      text: [
        "Normalisation comes first. The web server URL-decodes the query string, sometimes twice through proxies, so the WAF must decode too (urllib.parse.unquote_plus also turns + into a space). SQL keywords are case-insensitive, and an inline /* comment */ separates words just like a space does, so lower-case the text and replace inline comments with a space before matching.",
        "Patterns describe structure. A tautology needs a quote, then or/and, then a comparison; O'Brien has a quote but no or-plus-comparison after it, so it passes. UNION SELECT, ' -- and ; drop table almost never appear in normal input. Time-based blind injection uses sleep(), benchmark(), pg_sleep() or WAITFOR DELAY.",
        "Every rule is a trade between missed attacks and blocked users. The OWASP Core Rule Set makes this explicit with paranoia levels: level 1 rarely blocks real users, higher levels catch more obfuscated attacks but produce false positives that need tuning. A WAF buys time; the real fix is parameterised queries in the application.",
      ],
    },
    task: {
      statement: [
        "looks_like_sqli(value) returns True if the request parameter looks like SQL injection, else False.",
        "Normalise: URL-decode with unquote_plus up to 3 times (stop when nothing changes), lower-case, replace /*...*/ comments with a space, squeeze whitespace. Then flag tautologies after a quote (' or 'a'='a, ') or 1=1), numeric tautologies (5 or 1=1), UNION [ALL] SELECT, a quote followed by -- or #, stacked statements (; drop table, ; delete from, ; update ... set) and sleep/benchmark/pg_sleep/waitfor delay.",
      ],
      example: "looks_like_sqli(\"' or 1=1 --\")                  -> True\nlooks_like_sqli(\"1' UnIoN/**/SeLeCt null,version()--\") -> True\nlooks_like_sqli(\"%27%20OR%201%3D1--\")            -> True\nlooks_like_sqli(\"Ananya O'Brien\")               -> False",
      rules: [
        "Names with apostrophes, everyday words like select or union, and punctuation must pass.",
        "Empty input returns False.",
        "Standard library only (re, urllib.parse).",
      ],
    },
    hints: [
      "Write normalise(value) first and print what %2527%2520union%2520select becomes after each decode.",
      "Keep a list of compiled regexes and return any(p.search(text) for p in patterns).",
      "A tautology pattern like ['\\\"`]\\s*\\)*\\s*(or|and)\\s+.*?(=|<|>|like) needs both the quote and the comparison, which is what keeps O'Brien safe.",
    ],
    flip: {
      title: "How attackers get around this",
      points: [
        "Syntax the rule never imagined: other comment styles, scientific notation, string concatenation or database-specific functions.",
        "Encodings the WAF decodes differently from the server (Unicode, mixed double encoding, JSON or multipart bodies), so the WAF and the app see different text.",
        "Payloads split across several parameters that the application later joins, so no single value matches a pattern.",
      ],
    },
    industry: {
      incidents: [
        {
          name: "TalkTalk data breach",
          year: "2015",
          text: "Attackers used SQL injection against three legacy web pages TalkTalk had inherited with Tiscali's UK business and accessed personal data of 156,959 customers. The UK ICO fined TalkTalk a then-record £400,000 in 2016.",
          url: "https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded",
        },
      ],
      tools: ["ModSecurity with the OWASP Core Rule Set", "libinjection", "AWS WAF / Cloudflare WAF SQL injection rules", "sqlmap (to test your own rules)"],
      refs: [
        { label: "OWASP CRS: what are the paranoia levels?", url: "https://coreruleset.org/faq/what-are-the-paranoia-levels/" },
        { label: "ICO: TalkTalk cyber attack, how the ICO investigation unfolded", url: "https://ico.org.uk/about-the-ico/media-centre/talktalk-cyber-attack-how-the-ico-investigation-unfolded" },
        { label: "OWASP SQL Injection Prevention Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html" },
        { label: "MITRE ATT&CK T1190", url: "https://attack.mitre.org/techniques/T1190/" },
      ],
    },
    editorial: [
      "Normalise once (bounded URL-decoding, lower-case, comments to spaces, collapsed whitespace) so every later pattern sees the canonical form. Then test a short list of compiled regexes that each describe one attack shape, and anchor them on structure (quote plus operator plus comparison, keyword pairs, statement separators) so ordinary text with apostrophes or SQL-like words passes.",
      "Each check is O(n) per pattern for an input of length n, with a lazy .*? kept short in practice. Real WAFs add many more rules and combine them with anomaly scores; whatever you deploy, log what it blocks, tune false positives, and still fix the query in the application.",
    ],
    terms: ["sql-injection", "owasp-top-10", "firewall"],
  },
  {
    slug: 'cyber-cors-fix',
    title: "Fix a CORS policy that trusts everyone",
    domain: 'cyber',
    side: 'defence',
    kind: 'patch',
    track: 'Web security',
    level: 'Medium',
    points: 200,
    minutes: 25,
    owasp: "A01:2021 Broken Access Control",
    live: true,
    summary: "The fest wallet API reflects every Origin with credentials allowed. Trust only listed origins and proper subdomains, refuse null and look-alikes, and always send Vary: Origin.",
    lesson: [
      "The fest wallet has a web app at wallet.collegefest.in that calls an API with the student's login cookie. During development someone made CORS errors go away by echoing back whatever Origin the browser sends and adding Access-Control-Allow-Credentials: true. It worked, so it shipped.",
      "Now any website a student visits can run JavaScript that calls the wallet API with the student's cookie and, because the API says \"I trust you\", read the reply: balance, transactions, the QR token for the gate. The same-origin policy was the only thing stopping that, and the API switched it off.",
      "The fix is an allow list: echo the Origin back only if it is exactly one of the trusted origins, or a genuine subdomain of collegefest.in over https. Everyone else gets no Access-Control-Allow-Origin header at all.",
    ],
    hood: {
      text: [
        "A browser sends Origin: scheme://host[:port] on cross-origin requests. The response is readable by that page only if Access-Control-Allow-Origin names that exact origin (or *). When the request carries cookies, * is not allowed and the server must name the origin and also send Access-Control-Allow-Credentials: true.",
        "Matching is where it goes wrong. endswith(\"collegefest.in\") accepts evilcollegefest.in; startswith(\"https://collegefest.in\") accepts https://collegefest.in.evil.example. A subdomain check must parse the origin, check the scheme, refuse a port, and test that the host ends with \".collegefest.in\" including the dot.",
        "The null origin comes from sandboxed iframes and file: pages, which any attacker can create, so it must never be trusted. And because the answer now depends on the request's Origin, the response must carry Vary: Origin, or a CDN may cache one site's headers and serve them to another.",
      ],
    },
    task: {
      statement: [
        "Fix cors_headers(origin, allowed). allowed holds exact origins (\"https://collegefest.in\") and wildcard entries (\"https://*.collegefest.in\", meaning any subdomain, at any depth, over that scheme, with no port).",
        "Always return {\"Vary\": \"Origin\"}. If origin is a string, not \"null\", and matches an entry, also return Access-Control-Allow-Origin: origin and Access-Control-Allow-Credentials: \"true\". Exact entries match only the identical string; wildcard entries need a parsed origin with the same scheme, no port, no userinfo or path, and a host ending in \".\" + base with something before it.",
      ],
      example: "cors_headers(\"https://wallet.collegefest.in\", ALLOWED)\n  -> {\"Vary\": \"Origin\", \"Access-Control-Allow-Origin\": \"https://wallet.collegefest.in\", \"Access-Control-Allow-Credentials\": \"true\"}\ncors_headers(\"https://evilcollegefest.in\", ALLOWED)  -> {\"Vary\": \"Origin\"}",
      rules: [
        "Never answer with * or with an origin that is not on the list.",
        "null is never trusted, even if it appears in the list.",
        "Standard library only (urllib.parse).",
      ],
    },
    hints: [
      "Start with headers = {\"Vary\": \"Origin\"} and add the two CORS headers only after a match.",
      "Exact entries: origin == entry. Wildcard entries: split \"https://*.collegefest.in\" into scheme and base.",
      "For wildcards: parts = urlsplit(origin); require parts.scheme == scheme, parts.port is None, origin == f\"{scheme}://{parts.hostname}\" and parts.hostname.endswith(\".\" + base).",
    ],
    flip: {
      title: "How attackers get around this",
      points: [
        "Registering look-alike domains that pass sloppy suffix or prefix checks, such as evilcollegefest.in.",
        "Using a sandboxed iframe to send Origin: null to APIs that whitelisted null for local testing.",
        "Finding an XSS on any trusted subdomain: a wildcard trusts every subdomain, so one weak site becomes a way into the API.",
      ],
    },
    industry: {
      incidents: [
        {
          name: "Exploiting CORS misconfigurations for Bitcoins and bounties",
          year: "2016",
          text: "James Kettle of PortSwigger found a bitcoin exchange whose API reflected any Origin with credentials allowed, letting a malicious page read users' private API keys; it was patched within 20 minutes. He also found sites trusting null and sites using loose prefix or suffix checks.",
          url: "https://portswigger.net/research/exploiting-cors-misconfigurations-for-bitcoins-and-bounties",
        },
      ],
      tools: ["Burp Suite", "OWASP ZAP", "CORScanner / Corsy", "Browser developer tools (Network tab)"],
      refs: [
        { label: "PortSwigger Research: Exploiting CORS misconfigurations for Bitcoins and bounties", url: "https://portswigger.net/research/exploiting-cors-misconfigurations-for-bitcoins-and-bounties" },
        { label: "MDN: Access-Control-Allow-Origin", url: "https://developer.mozilla.org/docs/Web/HTTP/Headers/Access-Control-Allow-Origin" },
        { label: "OWASP Top 10 2021: A01 Broken Access Control (CORS misconfiguration)", url: "https://owasp.org/Top10/2021/A01_2021-Broken_Access_Control/" },
      ],
    },
    editorial: [
      "Always start from {\"Vary\": \"Origin\"}, refuse non-strings and null, and test each allow-list entry. Exact entries are plain string equality. Wildcard entries are parsed: same scheme, no port, the origin must be exactly scheme://host (no userinfo, path or trailing slash), and the host must end with a dot plus the base with at least one label in front. Only a match adds the origin and the credentials header.",
      "Each request costs O(k * n) for k entries and an origin of length n, effectively constant. In real projects, configure your framework's CORS middleware with an explicit list of origins instead of writing a shortcut that reflects the header.",
    ],
    terms: ["owasp-top-10"],
  },
] satisfies Challenge[]
