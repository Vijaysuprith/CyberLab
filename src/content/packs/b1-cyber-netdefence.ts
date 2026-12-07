import type { Challenge } from '../challenges'

// Batch 1, Cybersecurity: Networking basics (SYN floods, DHCP starvation, rogue MACs, traceroute, banners, sweeps).
export default [
  {
    slug: 'cyber-syn-flood-detect',
    title: 'Detect a SYN flood from half-open connections',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Networking basics',
    level: 'Medium',
    points: 200,
    minutes: 30,
    attack: { label: 'T1499.001 OS Exhaustion Flood', url: 'https://attack.mitre.org/techniques/T1499/001/' },
    live: true,
    summary: 'Track TCP handshakes per server and flag servers whose half-open connections pile up past a threshold.',
    lesson: [
      'Registrations for the college fest open at 6 PM and the website freezes. Is it 4,000 students pressing refresh, or is someone knocking it over? Both look like a spike on the traffic graph, but they leave very different footprints in a packet capture.',
      'A TCP connection starts with a three-way handshake: the client sends SYN, the server answers SYN-ACK and keeps a small record of the half-open connection, and the client finishes with ACK. Real browsers finish in milliseconds. A SYN flood sends SYNs, usually from spoofed addresses, and never finishes, so the half-open records pile up until the server has no room left for real users.',
      'So the signal is not "many SYNs" but "many half-open connections at the same moment". You will follow every handshake per server, close it on ACK or RST, let it expire after a timeout the way the server does, and flag servers whose half-open count crosses a threshold.',
    ],
    hood: {
      text: [
        'When a SYN reaches a listening port, the kernel moves the new connection to SYN-RECEIVED and allocates state for it, then replies with SYN-ACK. RFC 4987 explains that the listen() backlog caps how many of these a port can hold, and that half-open entries are only reclaimed after a timeout if the final ACK never arrives. Once the backlog is full, new SYNs, including real users\', are refused.',
        'Spoofing makes the attack cheap. The attacker writes random source addresses into the IP header, so the SYN-ACKs go to machines that never asked and the attacker keeps no state at all. Each (client IP, client port, server IP, server port) tuple is one slot; a retransmitted SYN from the same client and port is the same connection and reuses its slot.',
        'SYN cookies, also described in RFC 4987, remove the per-connection state: the server packs a time counter, an MSS index and a keyed hash of the addresses and ports into the initial sequence number of its SYN-ACK, and only builds the connection when an ACK carrying a valid cookie comes back.',
      ],
    },
    task: {
      statement: [
        'Write detect_syn_flood(packets, threshold=50, timeout=5.0). packets is a list of (time_seconds, src, dst, flags) tuples in time order, where src and dst look like "10.0.0.1:80".',
        'Return a sorted list of servers ("ip:port") that at some moment hold threshold or more half-open connections.',
      ],
      example:
        '(0.000, "172.16.5.10:40000", "10.0.0.1:80", "S")\n(0.001, "10.0.0.1:80", "172.16.5.10:40000", "SA")\n(0.002, "172.16.5.10:40000", "10.0.0.1:80", "A")   # handshake done, slot freed\n... then 80 SYNs from 198.51.100.x within 0.8 s, never ACKed ...\n\ndetect_syn_flood(packets)  ->  ["10.0.0.1:80"]',
      rules: [
        'A packet whose flags are exactly "S" opens a half-open entry for that client ip:port at the server in dst.',
        'An ACK or RST from that client to that server (flags contain A or R but not S) closes the entry. SYN-ACKs from the server change nothing.',
        'When a new SYN arrives for a server, entries for that server that are timeout seconds old or older are gone (the server timed them out).',
        'A repeated SYN from a client ip:port whose entry is still open is a retransmission and does not take a second slot.',
        'Check the count right after adding each SYN. Standard library only; one test has 25,000 packets.',
      ],
    },
    hints: [
      'Count per server, and inside each server remember which client ip:port pairs are still half-open.',
      'A dict per server mapping client -> SYN time makes ACK and RST handling O(1). For timeouts, also keep a deque of (syn_time, client) per server, so the oldest entries sit at the left.',
      'On each SYN: pop from the left of that server\'s deque while t - syn_time >= timeout, deleting the client from the dict only if its stored time matches; skip retransmissions; add the new entry; flag the server when len(dict) >= threshold.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'A botnet of real machines can complete every handshake and flood the server with application requests instead, so the half-open count looks healthy. Defenders add per-client request rate limits at the HTTP layer.',
        'Spreading SYNs over many ports and servers keeps each one under a per-server threshold while a shared firewall or load balancer state table still fills up. Count at the choke point as well as per server.',
        'A flood held just under the alert threshold can still slow real users. Set the threshold from the server\'s actual backlog size, and turn on SYN cookies so the backlog stops being the weak point.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Panix SYN flood',
          year: '1996',
          text: 'In September 1996 repeated attacks sent the New York ISP Panix as many as 150 bogus handshake requests per second and virtually shut it down. It was one of the first SYN floods seen publicly in the wild.',
          url: 'https://diswww.mit.edu/charon/nanog/4355',
        },
        {
          name: 'CERT advisory on SYN flooding and IP spoofing',
          year: '1996',
          text: 'On 19 September 1996 CERT/CC published an advisory explaining how spoofed SYNs leave half-open connections that fill a server\'s finite table and stop it accepting new connections.',
          url: 'https://seclists.org/bugtraq/1996/Sep/61',
        },
      ],
      tools: ['Linux SYN cookies (net.ipv4.tcp_syncookies)', 'Zeek', 'Suricata', 'Wireshark / tcpdump'],
      refs: [
        { label: 'RFC 4987: TCP SYN Flooding Attacks and Common Mitigations', url: 'https://www.rfc-editor.org/rfc/rfc4987' },
        { label: 'MITRE ATT&CK T1499.001', url: 'https://attack.mitre.org/techniques/T1499/001/' },
        { label: 'Cloudflare: SYN packet handling in the wild', url: 'https://blog.cloudflare.com/syn-packet-handling-in-the-wild/' },
        { label: 'Ubuntu: SYN cookies', url: 'https://documentation.ubuntu.com/security/security-features/network/syn-cookies/' },
      ],
    },
    editorial: [
      'Keep, for every server, a dict from client ip:port to the time of its SYN, plus a deque of (time, client) in arrival order. A SYN first expires old entries from the left of the deque (checking the dict still holds that same time, because the entry may already have been closed or reopened), ignores retransmissions, then inserts and compares the dict size with the threshold. An ACK or RST simply pops the client from the dict.',
      'Every SYN is appended to and popped from a deque at most once and every dict operation is O(1), so the whole capture is O(n) time. Memory is O(h), where h is the number of half-open entries alive at once, which is exactly the quantity the attacker is trying to inflate.',
    ],
    terms: ['tcp-handshake', 'port', 'ids-ips'],
  },
  {
    slug: 'cyber-dhcp-starvation',
    title: 'Spot DHCP starvation on a campus LAN',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Networking basics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    attack: { label: 'T1557.003 DHCP Spoofing', url: 'https://attack.mitre.org/techniques/T1557/003/' },
    live: true,
    summary: 'Count distinct client MACs sending DHCPDISCOVER per switch port per minute and flag ports that drain the address pool.',
    lesson: [
      'Monday morning, the first-year computer lab fills up and suddenly nobody gets an IP address. Laptops show "No internet", phones sit on "Obtaining IP address". The DHCP server is running fine; it simply has no addresses left to hand out.',
      'DHCP gives out addresses from a fixed pool, one lease per client. A starvation attack sends DHCPDISCOVER after DHCPDISCOVER, each from a freshly invented MAC address, until every lease is taken. It is often the first step before switching on a rogue DHCP server that hands everyone the attacker\'s machine as their gateway.',
      'The giveaway is on the switch port. A normal port has one device, maybe a few behind a small desk switch. A port that produces dozens of new client MACs a minute is running a tool. You will count distinct MACs per port per minute, the same shape of rule that SIEM vendors ship.',
    ],
    hood: {
      text: [
        'RFC 2131 defines the exchange: the client broadcasts DHCPDISCOVER, servers answer with DHCPOFFER, the client broadcasts DHCPREQUEST naming the offer it picked, and that server confirms with DHCPACK. Every message carries chaddr, the 16-byte client hardware address field. If the client sends no client identifier option, the server must use chaddr to identify the client and its lease.',
        'chaddr is just a field the client fills in, so one machine can claim to be thousands of clients. A pool on a /24 has at most a couple of hundred leases, and a tool sending a few hundred DISCOVERs with random MACs uses them up in seconds. Leases usually last hours, so the pool stays empty long after the burst.',
        'Switches defend with DHCP snooping: ports are marked trusted (towards the real server) or untrusted, server messages arriving on untrusted ports are dropped, and DHCP traffic can be rate-limited per port. MITRE lists DHCP snooping as the mitigation for both spoofing and starvation.',
      ],
    },
    task: {
      statement: [
        'Write find_starvation(events, threshold=20, window=60). events is a list of (time_seconds, switch_port, message_type, client_mac).',
        'Split time into buckets of window seconds (bucket = time // window). Return a sorted list of switch ports where at least threshold distinct client MACs sent DHCPDISCOVER in the same bucket.',
      ],
      example:
        '(1.0, "Gi1/0/3",  "DHCPDISCOVER", "3c:22:fb:10:aa:01")\n(5.0, "Gi1/0/17", "DHCPDISCOVER", "8e:21:4a:03:9c:11")\n(5.1, "Gi1/0/17", "DHCPDISCOVER", "02:c7:55:e0:1b:7a")\n... 198 more random MACs on Gi1/0/17 within 20 s ...\n\nfind_starvation(events)  ->  ["Gi1/0/17"]',
      rules: [
        'Only DHCPDISCOVER messages count.',
        'Compare MACs ignoring case and treating "-" the same as ":".',
        'The same MAC sending DISCOVER again (a client retrying) counts once.',
        'Standard library only.',
      ],
    },
    hints: [
      'You need a set of MACs for every (port, bucket) pair.',
      'Normalise each MAC with .lower().replace("-", ":") before adding it, and skip anything that is not a DHCPDISCOVER.',
      'Use defaultdict(set) keyed by (port, int(t // window)); after each add, if the set has threshold or more MACs, put the port in a flagged set. Return sorted(flagged).',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Go slow: because leases last hours, a tool sending a few new MACs a minute stays under a per-minute threshold and still empties the pool by lunchtime. Also alert when pool usage jumps without a matching rise in real logins.',
        'RFC 2131 lets servers key leases on the client identifier option instead of chaddr, so a tool can keep one MAC (which port security allows) and vary the identifier. Count distinct identifiers too.',
        'Skip starvation entirely and just answer DISCOVERs faster than the real server with a rogue one. Only snooping\'s trusted-port rule stops that.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'DHCP Spoofing added to MITRE ATT&CK',
          year: '2022',
          text: 'MITRE added DHCP spoofing as T1557.003, describing exhaustion attacks that broadcast many DISCOVER messages to drain a network\'s allocation pool and recommending DHCP snooping and port security on switches.',
          url: 'https://attack.mitre.org/techniques/T1557/003/',
        },
      ],
      tools: ['DHCP snooping on managed switches', 'Switch port security', 'Elastic Security prebuilt rules', 'Zeek DHCP logs'],
      refs: [
        { label: 'RFC 2131: Dynamic Host Configuration Protocol', url: 'https://www.rfc-editor.org/rfc/rfc2131' },
        { label: 'MITRE ATT&CK T1557.003', url: 'https://attack.mitre.org/techniques/T1557/003/' },
        { label: 'Elastic rule: Potential DHCP Starvation via High Client MAC Cardinality', url: 'https://www.elastic.co/docs/reference/security/prebuilt-rules/rules/network/impact_dhcp_starvation_high_client_mac_cardinality' },
      ],
    },
    editorial: [
      'Group by (port, time bucket) and keep a set of normalised MACs for each group. The answer is every port that owns at least one group whose set reaches the threshold. Elastic\'s prebuilt rule uses the same structure: one-minute buckets, count distinct client MACs among DISCOVER messages.',
      'Each event is one dictionary lookup and one set insert, so the scan is O(n) time and O(n) memory in the worst case (every MAC different). Fixed buckets are simpler than a sliding window but can split a burst across a minute boundary; lowering the threshold a little or checking two neighbouring buckets together covers that.',
    ],
    terms: ['ids-ips', 'siem'],
  },
  {
    slug: 'cyber-mac-oui-rogue',
    title: 'Find rogue devices by MAC vendor prefix',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Networking basics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    attack: { label: 'T1200 Hardware Additions', url: 'https://attack.mitre.org/techniques/T1200/' },
    live: true,
    summary: 'Normalise MAC addresses from a switch table, split out randomised ones, and flag devices whose vendor prefix is not on the approved list.',
    lesson: [
      'The department bought its lab PCs, staff laptops and printers from three vendors. Then someone plugs a Raspberry Pi into a spare wall socket behind the server rack "for a project". The switch learns its MAC address like any other device, and nobody notices unless someone compares that list with what the college actually owns.',
      'The first three bytes of a MAC address are the OUI, a prefix the IEEE assigns to each manufacturer. Raspberry Pi boards, for example, use prefixes such as b8:27:eb and dc:a6:32. Comparing every MAC on the network with an approved list of OUIs is a quick, cheap way to find hardware that should not be there.',
      'Two things get in the way. Switches print MACs in different formats (aa:bb:cc..., AA-BB-CC..., aabb.cc..), and modern phones use a random MAC per Wi-Fi network, whose first bytes mean nothing. You will normalise the formats and put randomised addresses in their own list instead of raising false alarms.',
    ],
    hood: {
      text: [
        'A MAC address is 48 bits, written as six bytes. In a universally administered address the first three bytes are an OUI registered with the IEEE Registration Authority, and the manufacturer numbers the last three. That registry is public, which is why any tool can turn a MAC into a vendor name.',
        'Two bits of the first byte are special. The least significant bit (0x01) is the I/G bit: 1 means a multicast or broadcast address, not a single device. The next bit (0x02) is the U/L bit: 1 means the address is locally administered, set by software rather than burned in by a vendor. RFC 9724 describes how Android 10+ and iOS 14+ randomise their Wi-Fi MAC addresses; such random addresses are locally administered, so they have this bit set.',
        'So for 0xda, 11011010 in binary, bit 0x02 is set and bit 0x01 is clear: a locally administered unicast address, almost certainly a phone\'s private Wi-Fi address. For 0xb8, 10111000, both bits are clear: a real vendor OUI you can look up.',
      ],
    },
    task: {
      statement: [
        'Write normalise_mac(text) that turns "AA-BB-CC-DD-EE-FF", "aabb.ccdd.eeff" or "aa:bb:cc:dd:ee:ff" into "aa:bb:cc:dd:ee:ff" (it should also work on 3-byte OUIs like "B8-27-EB").',
        'Write find_rogues(seen_macs, approved_ouis) that returns {"rogue": [...], "randomised": [...]}: two sorted lists of normalised MACs with no duplicates.',
      ],
      example:
        'approved = ["00:1A:2B", "3C-22-FB", "a4:5e:60"]\nseen = ["3C22.FB00.0009", "DC-A6-32-11-22-33", "da:a1:19:5c:3e:01", "ff:ff:ff:ff:ff:ff"]\n\nfind_rogues(seen, approved)\n->  {"rogue": ["dc:a6:32:11:22:33"], "randomised": ["da:a1:19:5c:3e:01"]}',
      rules: [
        'Skip multicast and broadcast addresses (bit 0x01 of the first byte set).',
        'Locally administered addresses (bit 0x02 set) go in "randomised", whatever their prefix.',
        'Any other MAC whose first three bytes are not in approved_ouis is "rogue".',
        'Approved OUIs may be written in any of the formats too.',
      ],
    },
    hints: [
      'Normalise first: keep only the hex digits, lowercase them, and join them back in pairs with ":".',
      'int(mac[:2], 16) gives the first byte. first & 0x01 tells you multicast, first & 0x02 tells you locally administered.',
      'Normalise the approved list into a set, collect rogue and randomised MACs into two sets (which removes duplicates), and return them sorted. The OUI of a normalised MAC is mac[:8].',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'MAC addresses can be changed in software, so an attacker can clone the MAC of an approved printer. 802.1X port authentication checks a credential, not just an address.',
        'A device that sets the locally administered bit hides among phones with private addresses. On wired ports, where phones rarely appear, treat randomised MACs as suspicious too.',
        'A small device behind an approved laptop (bridged or using its connection) never shows its own MAC on the switch. Watch for one port showing traffic patterns of two machines.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'NASA JPL breach through an unauthorised Raspberry Pi',
          year: '2018',
          text: 'In April 2018 an attacker got into NASA\'s Jet Propulsion Laboratory network through a Raspberry Pi that was not authorised to be attached to it and took about 500 MB of data. NASA\'s inspector general found the lab\'s device inventory incomplete and inaccurate.',
          url: 'https://oig.nasa.gov/docs/IG-19-022.pdf',
        },
      ],
      tools: ['IEEE OUI public listing', 'Wireshark manufacturer lookup', 'Switch MAC address tables (show mac address-table)', 'Network access control with 802.1X'],
      refs: [
        { label: 'NASA OIG report IG-19-022', url: 'https://oig.nasa.gov/docs/IG-19-022.pdf' },
        { label: 'RFC 9724: Randomized and Changing MAC Addresses', url: 'https://www.rfc-editor.org/rfc/rfc9724.html' },
        { label: 'IEEE Registration Authority: OUI', url: 'https://standards.ieee.org/products-programs/regauth/oui/' },
        { label: 'Raspberry Pi whitepaper: Changing MAC addresses (lists its OUIs)', url: 'https://pip-assets.raspberrypi.com/categories/685-app-notes-guides-whitepapers/documents/RP-003474-WP-3-Changing%20MAC%20addresses.pdf' },
      ],
    },
    editorial: [
      'Normalise everything into one canonical form first, then classify each address with two bit tests on its first byte, and finally compare the first eight characters ("aa:bb:cc") with a set of approved OUIs. Collect results in sets so that the same device written three ways is reported once.',
      'Each MAC is normalised in constant time (12 hex digits) and looked up in a set, so the whole table is O(n) time and O(n) memory. The same pattern, canonicalise then look up, appears in almost every log-matching job, from IP addresses to user names.',
    ],
    terms: ['least-privilege', 'zero-trust'],
  },
  {
    slug: 'cyber-traceroute-ttl',
    title: 'Rebuild a traceroute from TTL-expired replies',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Networking basics',
    level: 'Easy',
    points: 100,
    minutes: 20,
    live: true,
    summary: 'Turn the ICMP replies in a capture back into the hop-by-hop path a traceroute saw, with stars for silent routers.',
    lesson: [
      'The hostel Wi-Fi is fine for WhatsApp but every online exam portal crawls. The network admin runs traceroute, saves the packet capture, and asks you to show where along the path the delay starts. You only have the raw ICMP replies, not the pretty printout.',
      'Traceroute works by sending probes with a deliberately small TTL (time to live). Each router lowers the TTL by one; the router that takes it to zero drops the probe and sends back an ICMP Time Exceeded message, which reveals its address. TTL 1 finds the first router, TTL 2 the second, and so on until the destination itself answers.',
      'From those replies you can rebuild the path: one line per TTL, the router that answered, and its best round-trip time. Gaps matter too: a router that never replies becomes a "*", and the trace ends at the first TTL where the destination answered. Investigators do this to check where traffic really went, for example whether it left the country or passed a box that should not be there.',
    ],
    hood: {
      text: [
        'RFC 792 defines the messages. Type 11 (Time Exceeded) code 0 means "TTL exceeded in transit" and is sent by a router that discards the probe. Type 3 (Destination Unreachable) code 3 means "port unreachable": classic UDP traceroute aims at unlikely high ports (starting at 33434), so the destination host answers with this. ICMP-based traceroute uses Echo Requests instead, and the destination replies with type 0 (Echo Reply).',
        'Each ICMP error quotes the IP header and first bytes of the probe that triggered it, which is how traceroute matches a reply to the TTL it sent. In this challenge that matching is already done: every reply comes with its probe TTL. By default traceroute sends three probes per TTL, which is why one hop can have three RTTs, or two different routers if traffic is load-balanced.',
        'Van Jacobson wrote the original traceroute in 1987. Replies arrive out of order, because probes for TTL 5 can be in flight while TTL 4 is still being answered, so a correct rebuild sorts by TTL and stops at the smallest TTL the destination answered.',
      ],
    },
    task: {
      statement: [
        'Write rebuild_path(replies). replies is a list of (probe_ttl, reply_src_ip, icmp_type, rtt_ms) in any order.',
        'Return a list of (ttl, ip, best_rtt_ms), one entry for every TTL from 1 to the end of the path. A TTL with no reply is (ttl, "*", None).',
      ],
      example:
        'replies = [(3, "203.0.113.9", 3, 13.2), (1, "192.168.1.1", 11, 1.9), (1, "192.168.1.1", 11, 1.2),\n           (2, "10.20.0.1", 11, 5.4)]\n\nrebuild_path(replies)\n->  [(1, "192.168.1.1", 1.2), (2, "10.20.0.1", 5.4), (3, "203.0.113.9", 13.2)]',
      rules: [
        'Only ICMP types 11, 3 and 0 are traceroute replies; ignore the rest.',
        'The path ends at the smallest TTL that got a type 3 or type 0 reply. With no destination reply, it ends at the largest TTL that answered. No replies at all gives [].',
        'If several IPs answered the same TTL, report the one with the most replies; on a tie, the one with the lowest RTT.',
        'best_rtt_ms is the lowest RTT among the chosen IP\'s replies for that TTL.',
      ],
    },
    hints: [
      'Group replies by TTL first. A dict from ttl to a list of (ip, rtt) works well.',
      'While grouping, remember the smallest TTL whose reply type was 3 or 0. That is where the path ends; otherwise use max of the TTLs you saw.',
      'Loop ttl from 1 to the end. No group means (ttl, "*", None). Otherwise collect RTTs per IP and pick min(ips, key=lambda ip: (-len(rtts[ip]), min(rtts[ip]))).',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Stopping at the last Time Exceeded instead of the destination\'s reply, or carrying on past it: late replies for higher TTLs from the destination are not extra hops.',
        'Dropping silent hops. A missing TTL is evidence (a filtered router), and removing it shifts every later hop number.',
        'Reading a star as "packet loss on the path". Many routers rate-limit or block ICMP Time Exceeded while forwarding traffic perfectly well.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'traceroute is written',
          year: '1987',
          text: 'Van Jacobson wrote traceroute in 1987 from a suggestion by Steve Deering, using the TTL field and ICMP Time Exceeded replies to map paths. Variants of it ship with every major operating system.',
          url: 'https://en.wikipedia.org/wiki/Traceroute',
        },
      ],
      tools: ['traceroute / tracert', 'mtr', 'Wireshark', 'tcpdump'],
      refs: [
        { label: 'RFC 792: Internet Control Message Protocol', url: 'https://www.rfc-editor.org/rfc/rfc792' },
        { label: 'traceroute man page (1989 edition)', url: 'https://ftp.math.utah.edu/pub/traceroute/traceroute.html' },
        { label: 'Traceroute on Wikipedia', url: 'https://en.wikipedia.org/wiki/Traceroute' },
      ],
    },
    editorial: [
      'One pass groups the replies by TTL and records the smallest TTL with a destination reply (type 3 or 0). A second pass walks TTL 1..end, emitting a star for gaps and, for each answered TTL, the IP with the most replies and its best RTT, using a tuple key (-count, best_rtt) so the tie-break is part of the same min call.',
      'Grouping is O(n). The walk is O(L + n) where L is the path length, because every reply is looked at once more when counting votes. Memory is O(n). Sorting the whole list is not needed, which also means the order the capture happened to store replies in cannot change the answer.',
    ],
    terms: ['digital-forensics'],
  },
  {
    slug: 'cyber-banner-fingerprint',
    title: 'Fingerprint services from their banners',
    domain: 'cyber',
    side: 'attack',
    kind: 'code',
    track: 'Networking basics',
    level: 'Easy',
    points: 100,
    minutes: 20,
    attack: { label: 'T1046 Network Service Discovery', url: 'https://attack.mitre.org/techniques/T1046/' },
    live: true,
    summary: 'Parse SSH, HTTP, SMTP and FTP banners from a practice range into service, product and version.',
    lesson: [
      'At a college CTF, the organisers give every team a practice range, 10.10.0.0/24, and a file of greetings the lab machines sent when someone connected. Before anyone tries an exploit, a good team spends ten minutes working out what is actually running, and which versions.',
      'Many services introduce themselves. An SSH server starts with "SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.5", an FTP server with "220 (vsFTPd 3.0.3)", a web server puts "Server: Apache/2.4.52 (Ubuntu)" in its response headers. That greeting is called a banner, and reading it is the oldest form of service fingerprinting.',
      'You will write the parser that turns raw banners into (service, product, version). It works only on the strings given to it; the point is to learn the formats, which is also exactly what defenders need to know to hide or watch for them.',
    ],
    hood: {
      text: [
        'RFC 4253 fixes the SSH format: both sides first send an identification string "SSH-protoversion-softwareversion SP comments CR LF", at most 255 characters, with protoversion 2.0. OpenSSH writes its software version as OpenSSH_8.9p1, and Ubuntu adds its package revision as the comment, which also hints at the OS release.',
        'FTP (RFC 959) and SMTP (RFC 5321) servers greet with reply code 220 followed by free text, so the product is found by keyword: SMTP servers say ESMTP or SMTP and then usually their product name; FTP products tend to have FTP in their name. HTTP servers only talk after a request, and their identity is in the Server response header.',
        'Nmap automates this. Its first version-detection probe, the NULL probe, connects, sends nothing and listens for about five seconds for a greeting, then matches it against thousands of signatures in nmap-service-probes.',
      ],
    },
    task: {
      statement: [
        'Write fingerprint(banner). banner is the text a lab service sent back (may contain \\r\\n and several lines).',
        'Return (service, product, version): service is "ssh", "http", "smtp", "ftp" or "unknown"; product and version are strings or None.',
      ],
      example:
        'fingerprint("SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.5\\r\\n")       ->  ("ssh", "OpenSSH", "8.9p1")\nfingerprint("220 (vsFTPd 3.0.3)\\r\\n")                            ->  ("ftp", "vsFTPd", "3.0.3")\nfingerprint("220 mx.lab.local ESMTP Exim 4.96 Tue, 03 Dec ...")  ->  ("smtp", "Exim", "4.96")\nfingerprint("HTTP/1.1 200 OK\\r\\nServer: nginx\\r\\n\\r\\n")          ->  ("http", "nginx", None)',
      rules: [
        'SSH: the first line starts with "SSH-". The software part (third dash-field, before any space) is split at the first "_" into product and version.',
        'HTTP: the first line starts with "HTTP/". Use the Server header (name is case-insensitive): text before "/" is the product, after it up to a space is the version. No header gives ("http", None, None).',
        'SMTP: the first line starts with "220" and contains a token ESMTP or SMTP. The next token is the product; the token after that is the version if it starts with a digit. Check SMTP before FTP.',
        'FTP: the first line starts with "220" and a token contains "FTP" (any case). That token is the product, the next token is the version if it starts with a digit. Strip ()[],;:<> from product and version tokens.',
        'Anything else, including an empty banner, is ("unknown", None, None).',
      ],
    },
    hints: [
      'Take the first line with banner.strip().splitlines(), but keep the full text for HTTP headers.',
      'For SSH, first.split(" ", 1)[0].split("-", 2) gives ["SSH", "2.0", "OpenSSH_8.9p1"], and str.partition("_") splits product and version safely even when there is no "_".',
      'For 220 greetings, split into tokens. Loop once looking for ESMTP/SMTP and return tokens[i + 1]; only if that fails, loop again for a token containing FTP. A helper that strips punctuation and returns the next token only if it starts with a digit keeps both cases short.',
    ],
    flip: {
      title: 'How defenders catch this',
      points: [
        'Hide what you can: Apache ServerTokens Prod and nginx server_tokens off drop the version from the Server header, and Postfix shows no version by default.',
        'Banner grabbing means many short connections that send little or nothing. IDS rules and firewall logs flag one source touching many ports and closing each connection quickly.',
        'Honeypots publish attractive, outdated banners on purpose. Anyone who connects to them has no business there, so every hit is a high-quality alert.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Shodan',
          year: '2009',
          text: 'John Matherly launched Shodan, a search engine of service banners from internet-facing devices. Defenders use it to see what their own networks expose; attackers use the same data to find old versions.',
          url: 'https://en.wikipedia.org/wiki/Shodan_(website)',
        },
        {
          name: 'SANS ISC study of SSH identification strings',
          year: '2024',
          text: 'The SANS Internet Storm Center analysed SSH banners seen by its honeypots, showing how strings like "SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.5" reveal the OS release, and warning that scanners can fake banners to blend in.',
          url: 'https://isc.sans.edu/diary/30520',
        },
      ],
      tools: ['Nmap (-sV)', 'Shodan', 'netcat', 'Zeek'],
      refs: [
        { label: 'RFC 4253: SSH Transport Layer Protocol, section 4.2', url: 'https://www.rfc-editor.org/rfc/rfc4253' },
        { label: 'Nmap: version detection technique', url: 'https://nmap.org/book/vscan-technique.html' },
        { label: 'MITRE ATT&CK T1046', url: 'https://attack.mitre.org/techniques/T1046/' },
        { label: 'Ubuntu: Apache version banners', url: 'https://documentation.ubuntu.com/security/security-features/network/version-banners/apache2/' },
      ],
    },
    editorial: [
      'Dispatch on the first line: "SSH-" goes to a split on dashes and underscore, "HTTP/" to a header scan, and "220" to token rules where SMTP is checked before FTP so that a host called ftp-relay running Postfix is not mislabelled. Using partition instead of split means a missing "_" or "/" gives an empty string instead of an exception.',
      'Every rule looks at each character a constant number of times, so one banner is O(len(banner)) and a whole scan file is linear in its size. Real tools such as Nmap keep the rules as data (regex signatures) instead of code, which is the natural next step once you have more than a handful of products.',
    ],
    terms: ['port', 'penetration-testing', 'red-team'],
  },
  {
    slug: 'cyber-ping-sweep-plan',
    title: 'Plan a host sweep of a lab subnet',
    domain: 'cyber',
    side: 'attack',
    kind: 'code',
    track: 'Networking basics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    attack: { label: 'T1018 Remote System Discovery', url: 'https://attack.mitre.org/techniques/T1018/' },
    live: true,
    summary: 'Turn a lab CIDR and an exclusion list into ordered batches of target addresses, refusing anything outside private ranges.',
    lesson: [
      'Your team has been given the VirtualBox host-only network 192.168.56.0/24 for a red-team practice day, with two rules: never touch the gateway or the instructor\'s machines, and never send a packet outside the lab. Before any tool runs, someone has to write down exactly which addresses are in scope.',
      'A host sweep (ping sweep) asks every address in a range "are you there?" and notes which ones answer. The tool is easy; the plan is where people get into trouble: a typo in the CIDR can mean probing someone else\'s network, and forgetting an exclusion can knock over a machine you promised to leave alone.',
      'You will write the planner, not the scanner: expand the CIDR into host addresses, drop the excluded ones, refuse anything outside the private RFC 1918 ranges or too large to be a lab, and split the targets into batches so the sweep can be paced.',
    ],
    hood: {
      text: [
        'A CIDR like 10.10.0.0/24 is 256 addresses. In an ordinary subnet the first (all host bits zero) names the network and the last (all ones) is the broadcast, so Python\'s ipaddress module skips both in hosts(). It returns both addresses of a /31 and the single address of a /32.',
        'RFC 1918 reserves 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16 for private networks. They are never routed on the public internet, which makes them the safe place for practice ranges. 172.16.0.0/12 stops at 172.31.255.255, a boundary people often get wrong.',
        'What a real sweep sends depends on the tool: Nmap\'s host discovery (-sn) as a privileged user sends an ICMP echo request, a TCP SYN to port 443, a TCP ACK to port 80 and an ICMP timestamp request, and switches to ARP requests on a local Ethernet segment. In this challenge you only produce the list of targets.',
      ],
    },
    task: {
      statement: [
        'Write plan_sweep(cidr, exclude=(), batch_size=32, max_hosts=1024).',
        'Return a list of batches: lists of IP strings, at most batch_size each, covering every usable host of cidr in numeric order, minus anything in exclude (single addresses or CIDR blocks). Raise ValueError if cidr is not inside an RFC 1918 range or has more than max_hosts addresses.',
      ],
      example:
        'plan_sweep("192.168.56.0/29")\n->  [["192.168.56.1", "192.168.56.2", "192.168.56.3", "192.168.56.4", "192.168.56.5", "192.168.56.6"]]\n\nplan_sweep("8.8.8.0/24")   ->  ValueError',
      rules: [
        'Accept a CIDR written with host bits set ("192.168.56.77/30" means 192.168.56.76/30), as Nmap does.',
        'Order is numeric: 10.10.0.9 comes before 10.10.0.10.',
        'A /22 (exactly 1024 addresses) is allowed with the default max_hosts; a /21 is not.',
        'If everything is excluded, return []. Use the standard library ipaddress module.',
      ],
    },
    hints: [
      'ipaddress.ip_network(cidr, strict=False) parses the CIDR and quietly clears host bits.',
      'Check net.subnet_of(r) against the three RFC 1918 networks, and net.num_addresses against max_hosts, before you list a single host.',
      'Turn exclude into networks too (a plain address becomes a /32), keep [ip for ip in net.hosts() if not any(ip in e for e in excl)], convert to strings, then slice into batches with range(0, len(t), batch_size).',
    ],
    flip: {
      title: 'How defenders catch this',
      points: [
        'One source sending ICMP echo or ARP requests to many consecutive addresses in seconds is a textbook IDS signature. MITRE\'s detection advice for T1018 includes sequential ping, ARP or traceroute commands from scripts.',
        'Darknet or unused addresses: nothing legitimate ever talks to an unassigned IP, so any probe to one is a free alert.',
        'Blocking or rate-limiting ICMP at the host firewall hides machines from simple ping sweeps, which is why scanners fall back to TCP and ARP probes.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Shamoon wiper sweeps its local subnet',
          year: '2012',
          text: 'Shamoon, a wiper first used in 2012, scans the C-class (/24) subnet of the IPs on the victim\'s own interfaces to find more machines, according to MITRE ATT&CK. It is the same expansion of a local CIDR you are writing here.',
          url: 'https://attack.mitre.org/techniques/T1018/',
        },
      ],
      tools: ['Nmap (-sn)', 'fping', 'arp-scan', 'Python ipaddress'],
      refs: [
        { label: 'RFC 1918: Address Allocation for Private Internets', url: 'https://www.rfc-editor.org/rfc/rfc1918' },
        { label: 'Nmap: host discovery', url: 'https://nmap.org/book/man-host-discovery.html' },
        { label: 'Python docs: ipaddress', url: 'https://docs.python.org/3/library/ipaddress.html' },
        { label: 'MITRE ATT&CK T1018', url: 'https://attack.mitre.org/techniques/T1018/' },
      ],
    },
    editorial: [
      'Parse with strict=False, validate scope (inside RFC 1918) and size (num_addresses at most max_hosts) before generating anything, then filter hosts() against the exclusion networks and slice into batches. Validating first is both the safety rule and the performance rule: a mistyped /8 is rejected instantly instead of expanding to 16 million addresses.',
      'hosts() already yields addresses in numeric order, so no sort is needed; sorting the strings would put .10 before .9. With n hosts and e exclusions the filter is O(n * e) time and O(n) memory, fine for a lab; for many exclusions, collapse them with ipaddress.collapse_addresses first.',
    ],
    terms: ['red-team', 'penetration-testing', 'firewall'],
  },
] satisfies Challenge[]
