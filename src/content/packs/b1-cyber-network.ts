import type { Challenge } from '../challenges'

// Batch 1, Cybersecurity: Networking basics (subnets, scans, IPv4, checksums, DNS, firewalls).
export default [
  {
    slug: 'cyber-subnet-calc',
    title: 'Work out a subnet from CIDR notation',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Networking basics',
    level: 'Easy',
    points: 100,
    minutes: 15,
    live: true,
    summary: 'Turn "10.20.30.77/26" into its network, mask, broadcast, usable range and host count using bit masks.',
    lesson: [
      'The campus IT team gives the robotics club lab a block written as 10.20.30.64/26 and asks you to set static IPs for the drone controllers. Which addresses can you use? Which one is the gateway likely to sit on, and which one must you never assign? Every firewall rule, router config and cloud network you will touch is written in this CIDR notation.',
      'The number after the slash says how many leading bits belong to the network. The rest of the 32 bits number the hosts inside it. A /24 leaves 8 host bits (256 addresses), a /26 leaves 6 (64 addresses), a /20 leaves 12 (4096 addresses).',
      'In a normal subnet the all-zeros host address names the network and the all-ones address is the broadcast, so you lose two. Point-to-point links between routers use /31, where RFC 3021 says both addresses are usable, and a /32 is a single host. You will write the calculator that handles all of these.',
    ],
    hood: {
      text: [
        'An IPv4 address is a 32-bit number; the dotted form is just four bytes printed in decimal. 10.20.30.77 is (10 << 24) | (20 << 16) | (30 << 8) | 77. The netmask for prefix p is p one-bits followed by 32 - p zero-bits: for /26 that is 0xFFFFFFC0, printed as 255.255.255.192.',
        'The network address is ip AND mask, which clears the host bits. The broadcast is network OR (NOT mask), which sets them all. For 10.20.30.77/26, 77 is 0b01001101; keeping only the top two bits of that octet gives 0b01000000 = 64, so the network is 10.20.30.64 and the broadcast is 10.20.30.127.',
        'Routers do exactly this AND on every packet to pick a route: the longest prefix that matches the destination wins. Getting one bit wrong in a mask either cuts machines off or quietly opens a rule to thousands of addresses you never meant to include.',
      ],
    },
    task: {
      statement: [
        'Write subnet_info(cidr) where cidr is a string like "10.20.30.77/26". The address may have host bits set.',
        'Return a dict with "network", "netmask", "broadcast", "first_host", "last_host" (dotted strings) and "hosts" (the number of usable addresses).',
      ],
      example:
        'subnet_info("10.20.30.77/26")\n->  {"network": "10.20.30.64", "netmask": "255.255.255.192",\n     "broadcast": "10.20.30.127", "first_host": "10.20.30.65",\n     "last_host": "10.20.30.126", "hosts": 62}',
      rules: [
        'For prefixes 0 to 30, usable hosts exclude the network and broadcast addresses.',
        'For /31 (RFC 3021) both addresses are usable; for /32 the single address is the only host. In both, first_host is the network address and last_host the broadcast address.',
        'Raise ValueError for a prefix above 32, an octet above 255, a missing /prefix or an address without four parts.',
        'Standard library only. Try it with integers and bit operations; the ipaddress module is handy for checking your answers.',
      ],
    },
    hints: [
      'Convert the address to one integer: start at 0 and for each octet do n = (n << 8) | octet.',
      'The mask is (0xFFFFFFFF << (32 - prefix)) & 0xFFFFFFFF. Network = ip & mask, broadcast = network | (~mask & 0xFFFFFFFF).',
      'Hosts is 2 ** (32 - prefix) - 2, except for /31 and /32 where it is the full size. Convert back with (n >> 24) & 255, (n >> 16) & 255 and so on.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'A typo in an allowlist (10.0.0.0/8 where 10.0.5.0/24 was meant) lets every machine on the campus network reach the service. Attackers scanning from a compromised hostel laptop find these quickly.',
        'Rules that compare IP strings instead of numbers can be dodged with other spellings of the same address, such as 0x0a000001 or the plain integer 167772161, which some URL and socket libraries accept.',
        'An IPv4-only rule does nothing against the same host reached over IPv6, so defenders write matching rules for both address families.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Amazon VPC reserves five addresses per subnet',
          year: 'Current',
          text: 'In every AWS VPC subnet the first four addresses (network, VPC router, DNS, future use) and the last address are reserved, so a /28 gives 16 addresses but only 11 usable ones. Cloud teams size subnets with this exact arithmetic.',
          url: 'https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html',
        },
      ],
      tools: ['Python ipaddress module', 'ipcalc / sipcalc', 'AWS and Azure VPC subnet planners', 'nmap target specification (CIDR ranges)'],
      refs: [
        { label: 'RFC 4632: Classless Inter-domain Routing (CIDR)', url: 'https://www.rfc-editor.org/rfc/rfc4632' },
        { label: 'RFC 3021: Using 31-Bit Prefixes on IPv4 Point-to-Point Links', url: 'https://www.rfc-editor.org/rfc/rfc3021' },
        { label: 'AWS: Subnet CIDR blocks', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html' },
        { label: 'Python ipaddress docs', url: 'https://docs.python.org/3/library/ipaddress.html' },
      ],
    },
    editorial: [
      'Parse and validate the four octets into one 32-bit integer, build the mask by shifting 0xFFFFFFFF left by the number of host bits, and derive network and broadcast with one AND and one OR. The first and last host are network + 1 and broadcast - 1, with the /31 and /32 special cases handled before that.',
      'Everything is a fixed number of integer operations, so the function runs in O(1) time and space. The same integer view makes it trivial to test membership later: an address belongs to the subnet when (addr & mask) == network.',
    ],
    terms: ['firewall', 'port'],
  },
  {
    slug: 'cyber-scan-type-classify',
    title: 'Name the port scan from its TCP flags',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Networking basics',
    level: 'Medium',
    points: 200,
    minutes: 30,
    attack: { label: 'T1046 Network Service Discovery', url: 'https://attack.mitre.org/techniques/T1046/' },
    live: true,
    summary: 'Classify TCP probes by their flag bits (SYN, NULL, FIN, Xmas, ACK, Maimon) and report which sources are scanning.',
    lesson: [
      'A day before the college fest, the server hosting the registration site starts logging odd TCP packets from one address: packets with no flags at all, then packets with FIN, PSH and URG lit up together. No browser sends those. Someone is running a port scanner, and the flags tell you which kind of scan.',
      'Scanners like nmap pick flag combinations on purpose. A SYN scan sends the first step of the handshake and never finishes it. NULL, FIN and Xmas scans send packets that make no sense on a fresh connection, because a closed port answers them with RST and an open port stays silent. An ACK scan maps which ports a firewall filters.',
      'You will name each probe from its flags byte, then look across many packets and report which sources touched enough distinct targets with one probe type to count as a scan.',
    ],
    hood: {
      text: [
        'Byte 13 of the TCP header holds the flags: FIN 0x01, SYN 0x02, RST 0x04, PSH 0x08, ACK 0x10, URG 0x20, then ECE 0x40 and CWR 0x80 for congestion notification. Per the nmap reference guide, -sS sends SYN, -sN sends no flags, -sF sends FIN, -sX sends FIN+PSH+URG, -sA sends ACK, and the Maimon scan -sM sends FIN+ACK.',
        'The stealthy scans rely on a rule in RFC 793: a closed port replies with RST to any segment that does not itself contain RST, while an open port silently drops a segment that has no SYN, RST or ACK. So a RST means closed and silence means open or filtered. Nmap notes that Windows and many Cisco devices send RST regardless, which makes every port look closed.',
        'Modern hosts set ECE and CWR on an ordinary SYN when they want ECN (RFC 3168), so a classifier must mask those two bits off before comparing, or it will call normal traffic suspicious.',
      ],
    },
    task: {
      statement: [
        'Write classify_probe(flags) for an integer TCP flags byte. Return "syn", "null", "fin", "xmas", "ack", "maimon" or "other".',
        'Write detect_scans(packets, min_ports=10). packets is a list of (src_ip, dst_ip, dst_port, flags). Return {src_ip: scan_type} for every source that sent one probe type (not "other") to at least min_ports distinct (dst_ip, dst_port) targets.',
      ],
      example:
        'classify_probe(0x29)        ->  "xmas"     # FIN | PSH | URG\nclassify_probe(0x11)        ->  "maimon"   # FIN | ACK\nclassify_probe(0xC2)        ->  "syn"      # SYN with ECE and CWR\n\ndetect_scans([("203.0.113.50", "10.0.0.5", p, 0x29) for p in range(20, 35)])\n->  {"203.0.113.50": "xmas"}',
      rules: [
        'Ignore ECE (0x40) and CWR (0x80) when classifying.',
        'A probe matches a type only when its flags are exactly that set: SYN+ACK, RST, PSH+ACK and the like are "other".',
        'Count distinct (dst_ip, dst_port) pairs, not packets: retries to one port are not a scan.',
        'If one source qualifies for several types, report the type with the most targets; break ties alphabetically.',
      ],
    },
    hints: [
      'Mask first: flags & 0x3F. Then compare with ==, not with &, because Xmas and Maimon both contain FIN.',
      'A dictionary from exact flag value to name ({0x02: "syn", 0x00: "null", 0x01: "fin", 0x29: "xmas", 0x10: "ack", 0x11: "maimon"}) makes classify_probe one line.',
      'In detect_scans keep a set of (dst, port) per (src, type). At the end, for each src keep the type with the largest set, comparing (count, then name) to break ties.',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Slow scans: nmap timing templates such as -T0 (paranoid) and -T1 (sneaky) wait minutes between probes, so a detector that only looks at a short window never sees enough targets.',
        'Spreading the work: decoy addresses (-D) or many cloud machines each probe a few ports, so no single source crosses the threshold. Defenders also count per destination and per subnet.',
        'Full connect scans (-sT) and probes that look like normal traffic (SYN to common ports) blend in, so flag-based rules catch the noisy scans and rate-based rules catch the rest.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'ZMap scans the whole IPv4 internet',
          year: '2013',
          text: 'Researchers at the University of Michigan presented ZMap at USENIX Security, a scanner that can probe the entire IPv4 address space in under 45 minutes from one machine. Internet-wide scanning became routine, and every public server now sees scan traffic daily.',
          url: 'https://www.usenix.org/conference/usenixsecurity13/zmap-fast-internet-wide-scanning-and-its-security-applications',
        },
      ],
      tools: ['nmap', 'ZMap / masscan', 'Suricata and Snort scan rules', 'Zeek connection logs'],
      refs: [
        { label: 'Nmap reference guide: port scanning techniques', url: 'https://nmap.org/book/man-port-scanning-techniques.html' },
        { label: 'Nmap book: TCP FIN, NULL and Xmas scans', url: 'https://nmap.org/book/scan-methods-null-fin-xmas-scan.html' },
        { label: 'MITRE ATT&CK T1046', url: 'https://attack.mitre.org/techniques/T1046/' },
        { label: 'RFC 3168: ECN (ECE and CWR flags)', url: 'https://www.rfc-editor.org/rfc/rfc3168' },
      ],
    },
    editorial: [
      'Classification is a table lookup on flags & 0x3F: six exact values map to names and everything else is "other". Comparing exact values is the whole trick, because bitwise tests like flags & FIN cannot tell FIN, Xmas and Maimon apart.',
      'Detection is one pass that fills a set of targets per (source, type), so it runs in O(n) time with O(n) memory in the worst case. Picking the dominant type per source is a scan over those sets. Using sets is what makes repeated probes to the same port count once.',
    ],
    terms: ['port', 'tcp-handshake', 'ids-ips'],
  },
  {
    slug: 'cyber-ipv4-header',
    title: 'Decode an IPv4 header from raw bytes',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Networking basics',
    level: 'Medium',
    points: 200,
    minutes: 30,
    live: true,
    summary: 'Unpack the 20-byte IPv4 header (plus options) into version, length, flags, fragment offset, TTL, protocol and addresses.',
    lesson: [
      'Open any capture from the campus Wi-Fi in Wireshark and click a packet: the middle pane lists Version, Header Length, Flags, Fragment Offset, TTL, Protocol. Wireshark is reading the same 20 bytes you will read here. When a tool crashes or a capture is truncated, an investigator has to do it by hand.',
      'The IPv4 header, defined in RFC 791, packs a lot into little space. Some fields are whole bytes, some are 4 bits, some are 3 bits, and two of them count in units that are not bytes. Most parsing bugs come from those units.',
      'You will turn raw bytes into a clean dictionary and refuse anything that is not a valid IPv4 header, because forensic tools that trust a bad length field read garbage, or worse.',
    ],
    hood: {
      text: [
        'Byte 0 holds Version (high 4 bits) and IHL (low 4 bits), the header length in 32-bit words, so IHL 5 means 20 bytes and the maximum 15 means 60 bytes of header with 40 bytes of options. Byte 1 is DSCP (6 bits) and ECN (2 bits). Bytes 2-3 are the total length of the packet, bytes 4-5 the identification shared by all fragments of one packet.',
        'Bytes 6-7 hold 3 flag bits (reserved, DF, MF) and a 13-bit fragment offset counted in 8-byte units, so a field value of 185 means the fragment starts 1480 bytes into the original payload. Then TTL, protocol (1 ICMP, 6 TCP, 17 UDP), the header checksum, and the source and destination addresses. Everything is big-endian ("network byte order"), which is the ! in struct format strings.',
        'Fragmentation is where attacks lived. Teardrop sent fragments whose offsets overlapped, and many 1990s IP stacks crashed while reassembling them. Reading offsets correctly is exactly what lets an analyst see that two fragments claim the same bytes.',
      ],
    },
    task: {
      statement: [
        'Write parse_ipv4_header(data) for a bytes (or bytearray) object that starts with an IPv4 header.',
        'Return a dict with: version, header_length (bytes), dscp, ecn, total_length, identification, dont_fragment, more_fragments (bools), fragment_offset (bytes), ttl, protocol ("ICMP", "TCP", "UDP" or the number as a string), checksum (int), src, dst (dotted strings), options (bytes between byte 20 and header_length).',
      ],
      example:
        'raw = bytes.fromhex("4500003c1c464000400616bbc0a8010a8efab70e")\nparse_ipv4_header(raw)\n->  {"version": 4, "header_length": 20, "dscp": 0, "ecn": 0,\n     "total_length": 60, "identification": 7238,\n     "dont_fragment": True, "more_fragments": False, "fragment_offset": 0,\n     "ttl": 64, "protocol": "TCP", "checksum": 5819,\n     "src": "192.168.1.10", "dst": "142.250.183.14", "options": b""}',
      rules: [
        'Raise ValueError if there are fewer than 20 bytes, the version is not 4, IHL is below 5, or data is shorter than the length IHL claims.',
        'Do not verify the checksum here; just report it.',
        'Bytes after the header (the payload) are ignored.',
        'Standard library only; struct.unpack with "!" is the natural tool.',
      ],
    },
    hints: [
      'struct.unpack("!BBHHHBBH4s4s", data[:20]) gives all ten fixed fields in one go.',
      'Version is b0 >> 4 and IHL is b0 & 0x0F; multiply IHL by 4. DSCP is tos >> 2 and ECN is tos & 3.',
      'From the 16-bit flags/offset word: DF is & 0x4000, MF is & 0x2000, and the offset is (word & 0x1FFF) * 8.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Using IHL as a byte count: 5 is 20 bytes, not 5. The same unit slip on the fragment offset (8-byte units) breaks fragment analysis.',
        'Getting the flag bits backwards: the top bit is reserved, then DF (0x4000), then MF (0x2000).',
        'Trusting length fields without checking them against the bytes you actually have, which is how parsers read past the end of a buffer.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'Teardrop attack',
          year: 'Late 1990s',
          text: 'Attackers sent IP fragments with deliberately overlapping offsets. Older systems such as Windows 95, Windows NT and early Linux kernels crashed or slowed badly while trying to reassemble them, until their IP stacks were patched.',
          url: 'https://www.akamai.com/glossary/what-is-a-teardrop-attack',
        },
      ],
      tools: ['Wireshark / tshark', 'tcpdump', 'Scapy', 'Zeek'],
      refs: [
        { label: 'RFC 791: Internet Protocol', url: 'https://www.rfc-editor.org/rfc/rfc791' },
        { label: 'Python struct docs', url: 'https://docs.python.org/3/library/struct.html' },
        { label: 'Akamai: What is a teardrop attack?', url: 'https://www.akamai.com/glossary/what-is-a-teardrop-attack' },
      ],
    },
    editorial: [
      'Check the length first, unpack the fixed 20 bytes with one struct call, validate version and IHL, then split the packed fields with shifts and masks. Options are simply data[20:header_length] once you know header_length is in range.',
      'The header is at most 60 bytes, so this is O(1) time and space. The order of checks matters more than speed: validating before slicing is what keeps a forensic parser from being fooled by a crafted length field.',
    ],
  },
  {
    slug: 'cyber-internet-checksum',
    title: 'Compute the Internet checksum (RFC 1071)',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Networking basics',
    level: 'Medium',
    points: 200,
    minutes: 25,
    live: true,
    summary: 'Implement the one\'s complement checksum used by IPv4, TCP, UDP and ICMP, plus the RFC 1624 incremental update routers use.',
    lesson: [
      'Every IPv4 header, and every TCP, UDP and ICMP segment, carries a 16-bit checksum. When you look at a capture during an investigation, a wrong checksum tells you something: a corrupted link, a capture taken before the network card filled it in, or a packet someone crafted by hand and got wrong.',
      'The algorithm in RFC 1071 is small: add the data as 16-bit numbers, fold any carry back into the low 16 bits, and flip all the bits. It is not a security check, anyone can recompute it, but it is the first thing tools like Wireshark validate.',
      'Routers change the TTL of every packet they forward, so they must fix the checksum each time. Recomputing the whole header is wasteful; RFC 1624 shows how to adjust the old checksum for one changed field. You will write both.',
    ],
    hood: {
      text: [
        'One\'s complement addition means that a carry out of bit 15 is added back into bit 0 (the end-around carry). The simple way is to add everything into a big Python int, then repeat total = (total & 0xFFFF) + (total >> 16) until it fits in 16 bits. Odd-length data is padded with a zero byte on the right before pairing bytes.',
        'The sender puts zero in the checksum field, computes the checksum and stores it. The receiver sums the whole header including the stored checksum; if nothing changed the one\'s complement sum is 0xFFFF and the final complement is 0.',
        'For an update where one 16-bit word changes from m to m\', RFC 1624 gives HC\' = ~(~HC + ~m + m\'). The older RFC 1141 formula could produce 0xFFFF (negative zero) where the correct answer is 0x0000; RFC 1624 was written to fix exactly that.',
      ],
    },
    task: {
      statement: [
        'Write internet_checksum(data) that returns the 16-bit Internet checksum of a bytes object as an int.',
        'Write update_checksum(old_checksum, old_word, new_word) that returns the new checksum after one 16-bit word changes, using RFC 1624 equation 3.',
      ],
      example:
        'hdr = bytes.fromhex("450000730000400040110000c0a80001c0a800c7")\ninternet_checksum(hdr)                   ->  0xb861\ninternet_checksum(hdr with 0xb861 put in) ->  0x0000\nupdate_checksum(0xDD2F, 0x5555, 0x3285)  ->  0x0000',
      rules: [
        'Bytes pair up big-endian: the first byte is the high half of each 16-bit word.',
        'Pad odd-length data with one zero byte at the end.',
        'Return values are ints between 0 and 0xFFFF.',
        'Standard library only.',
      ],
    },
    hints: [
      'Loop i over range(0, len(data), 2) and add (data[i] << 8) | data[i + 1] after padding.',
      'Fold with while total >> 16: total = (total & 0xFFFF) + (total >> 16). Then return ~total & 0xFFFF.',
      'For the update, ~x in Python is negative, so use (~x & 0xFFFF). Add ~HC, ~m and m\', fold, then complement.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Dropping the carries (or masking with & 0xFFFF before folding), which gives the right answer only for small inputs.',
        'Padding the odd byte on the left instead of the right, or skipping it.',
        'Treating a verified header as "checksum equals the stored value" without zeroing the field first; either zero it and compare, or sum everything and expect 0.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'RFC 1624 corrects the incremental update in RFC 1141',
          year: '1994',
          text: 'RFC 1141 assumed one\'s complement arithmetic distributes in a way it does not when the result is zero, so routers using its formula could write 0xFFFF where 0x0000 was correct. RFC 1624 replaced it with HC\' = ~(~HC + ~m + m\') and recommends that intermediate systems use it for updates such as TTL changes.',
          url: 'https://www.rfc-editor.org/rfc/rfc1624',
        },
      ],
      tools: ['Wireshark checksum validation', 'tcpdump -vv', 'Scapy (recomputes checksums when you build packets)', 'Linux checksum offload settings via ethtool'],
      refs: [
        { label: 'RFC 1071: Computing the Internet Checksum', url: 'https://www.rfc-editor.org/rfc/rfc1071' },
        { label: 'RFC 1624: Incremental update of the Internet checksum', url: 'https://www.rfc-editor.org/rfc/rfc1624' },
        { label: 'RFC 791: Internet Protocol (header checksum)', url: 'https://www.rfc-editor.org/rfc/rfc791' },
      ],
    },
    editorial: [
      'Sum 16-bit big-endian words into an unbounded integer, fold the high bits back in until the total fits in 16 bits, and complement. Python\'s big ints let you postpone folding to the end; in C you would fold inside the loop or use a 32-bit accumulator. That is O(n) time and O(1) extra space.',
      'The incremental update is O(1): complement the old checksum and old word, add the new word, fold and complement. A good test is that it always agrees with recomputing from scratch, including the zero case from RFC 1624 section 4.',
    ],
  },
  {
    slug: 'cyber-dns-packet-parse',
    title: 'Parse a DNS query packet by hand',
    domain: 'cyber',
    side: 'forensics',
    kind: 'code',
    track: 'Networking basics',
    level: 'Hard',
    points: 300,
    minutes: 50,
    attack: { label: 'T1071.004 Application Layer Protocol: DNS', url: 'https://attack.mitre.org/techniques/T1071/004/' },
    live: true,
    summary: 'Decode a DNS message, including compression pointers in answers and CNAMEs, and refuse loops and truncated packets safely.',
    lesson: [
      'Every time you open a UPI app or the IRCTC site, your phone first asks a DNS resolver for the address. Those queries and answers are small binary packets, and during an incident they are gold: they show which domains an infected machine looked up, even when the traffic after that is encrypted.',
      'The format in RFC 1035 is compact. Names are written as length-prefixed labels, and to save space a name can end in a pointer back to an earlier name in the same packet. Answers almost always use these pointers, so a parser that ignores them breaks on real traffic.',
      'Pointers are also dangerous. A pointer that points to itself sends a naive parser into an infinite loop, and bad bounds checks around them have caused real remote-code-execution bugs. You will write a parser that follows them correctly and refuses the tricks.',
    ],
    hood: {
      text: [
        'The 12-byte header holds the ID, a flags word (QR in bit 15, opcode in bits 11-14, RD in bit 8, RCODE in the low 4 bits) and four counts: questions, answers, authority and additional records. Each question is a name, then QTYPE and QCLASS (2 bytes each). Each resource record is a name, TYPE, CLASS, a 4-byte TTL, RDLENGTH and RDLENGTH bytes of data.',
        'A name is a series of labels: a length byte (1-63) and that many characters, ending with a zero byte, so www.nitk.ac.in is 03 www 04 nitk 02 ac 02 in 00. If a length byte starts with the bits 11, it and the next byte form a 14-bit offset from the start of the message: c0 0c means "the rest of this name is at offset 12", which is where the first question name sits. Prefixes 01 and 10 are reserved.',
        'After following a pointer, parsing of the record continues two bytes after the first pointer, not wherever the jump ended. RFC 1035 says a pointer refers to a prior occurrence of a name, so a pointer that does not point backwards can be rejected, which also guarantees the loop terminates. Names, counting length bytes, may be at most 255 bytes.',
      ],
    },
    task: {
      statement: [
        'Write parse_dns(msg) for a bytes object holding one DNS message.',
        'Return {"id", "qr", "opcode", "rd", "rcode", "questions": [{"name", "type", "class"}], "answers": [{"name", "type", "ttl", "data"}]}. Names are dot-joined labels without a trailing dot.',
        'For answer data: type 1 (A) with 4 bytes becomes a dotted address; types 2 (NS) and 5 (CNAME) become a name (pointers allowed); anything else becomes rdata.hex().',
      ],
      example:
        'pkt = header(id=0x1234, flags=0x8180, qd=1, an=1)\n      + 07 example 03 com 00 | 0001 0001\n      + c0 0c | 0001 0001 0000012c 0004 5db8d70e\n\nparse_dns(pkt)["answers"]\n->  [{"name": "example.com", "type": 1, "ttl": 300, "data": "93.184.215.14"}]',
      rules: [
        'Only parse the question and answer sections; ignore authority and additional records.',
        'Raise ValueError when the packet is shorter than a field you need to read, when a pointer does not point to an earlier offset than its own position, when a label uses the reserved 01 or 10 prefix, or when a name exceeds 255 bytes.',
        'Never loop forever and never raise anything other than ValueError on bad input.',
        'Standard library only.',
      ],
    },
    hints: [
      'Write a helper read_name(msg, pos) that returns (name, next_pos). Handle three cases for the length byte: 0 (end), 0xC0 prefix (pointer), otherwise a label.',
      'When you meet the first pointer, remember pos + 2 as the place to continue after this name, then jump. Later pointers in the same name only jump.',
      'Reject a pointer unless target < pos. Since every jump goes strictly backwards and labels move forwards only until the next pointer, the walk must end.',
    ],
    flip: {
      title: 'Common mistakes',
      points: [
        'Continuing after the jump target instead of two bytes after the first pointer, which makes every later record misaligned.',
        'Following pointers without any check, so a pointer to itself hangs the parser (NetX had exactly this denial-of-service bug in NAME:WRECK).',
        'Trusting RDLENGTH and label lengths without checking them against the bytes left, which is how decompression code ends up writing or reading out of bounds.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'NAME:WRECK',
          year: '2021',
          text: 'Forescout and JSOF found nine DNS vulnerabilities in the FreeBSD, IPnet, NetX and Nucleus NET TCP/IP stacks, estimated to affect at least 100 million devices. Several were in message decompression code that did not validate pointer offsets, leading to crashes or remote code execution.',
          url: 'https://www.cisa.gov/news-events/alerts/2021/04/15/namewreck-dns-vulnerabilities',
        },
        {
          name: 'Kaminsky DNS cache poisoning (CVE-2008-1447)',
          year: '2008',
          text: 'Dan Kaminsky showed that the 16-bit query ID was too small to stop forged answers from poisoning caching resolvers. Vendors shipped coordinated patches that randomise the UDP source port of outgoing queries as well.',
          url: 'https://kb.isc.org/docs/aa-00924',
        },
      ],
      tools: ['Wireshark / tshark DNS dissector', 'dig', 'dnspython', 'Zeek dns.log'],
      refs: [
        { label: 'RFC 1035: Domain names, implementation and specification', url: 'https://www.rfc-editor.org/rfc/rfc1035' },
        { label: 'CISA alert: NAME:WRECK DNS vulnerabilities', url: 'https://www.cisa.gov/news-events/alerts/2021/04/15/namewreck-dns-vulnerabilities' },
        { label: 'BleepingComputer: NAME:WRECK details', url: 'https://www.bleepingcomputer.com/news/security/name-wreck-dns-vulnerabilities-affect-over-100-million-devices/' },
        { label: 'ISC: CVE-2008-1447', url: 'https://kb.isc.org/docs/aa-00924' },
      ],
    },
    editorial: [
      'Unpack the header with struct, then walk the message with a single position variable. All the difficulty sits in read_name: labels advance the position, a pointer saves the return position (only the first time) and jumps backwards, and a zero byte ends the name. Every read is preceded by a bounds check that raises ValueError.',
      'Because each pointer must go strictly backwards, a name visits each byte of the message at most a bounded number of times, and the 255-byte limit caps the work per name. Overall the parser is O(n) in the message size with O(n) output. That "pointers only go backwards" rule is the same fix the NAME:WRECK researchers recommended.',
    ],
    terms: ['dns'],
  },
  {
    slug: 'cyber-firewall-first-match',
    title: 'Evaluate firewall rules, first match wins',
    domain: 'cyber',
    side: 'defence',
    kind: 'code',
    track: 'Networking basics',
    level: 'Medium',
    points: 200,
    minutes: 25,
    attack: { label: 'T1562.004 Impair Defenses: Disable or Modify System Firewall', url: 'https://attack.mitre.org/techniques/T1562/004/' },
    live: true,
    summary: 'Walk an ordered rule list (protocol, source and destination CIDR, port or port range) and return the action of the first rule that matches.',
    lesson: [
      'The department server room has one firewall in front of the lab machines, the exam portal and the DNS resolver. The admin wants SSH open only from the staff VLAN, HTTPS open to everyone, and everything else closed. She writes six rules, and a student on hostel Wi-Fi still cannot reach the portal. Why? The answer is almost always the order of the rules.',
      'Most firewalls (iptables chains, Cisco ACLs, AWS network ACLs) check rules from top to bottom and stop at the first one that matches. Whatever comes after is never seen for that packet. If nothing matches, a default action, usually deny, decides.',
      'You will write that evaluator: given the rules and a packet, return which rule decided and what it said. It is the logic you run in your head every time you debug "why is this blocked?".',
    ],
    hood: {
      text: [
        'Each rule here has a protocol (tcp, udp, icmp or any), a source and destination (a CIDR block or any) and an optional destination port (a single number, an inclusive range like "8000-8100", or any). A packet matches a rule when every field matches. ICMP has no ports, so a rule that names a port can never match it.',
        'In iptables a chain is a list of rules; a packet that does not match moves to the next rule, a matching rule jumps to its target such as ACCEPT or DROP, and the chain policy decides if the end is reached. AWS network ACLs number their rules and evaluate from the lowest number, applying the first match even if a later rule contradicts it.',
        'Not every firewall works this way: OpenBSD pf evaluates all rules and the last match wins, unless a rule says quick. That difference is a classic source of mistakes when people move rule sets between products.',
      ],
    },
    task: {
      statement: [
        'Write evaluate(rules, packet, default="deny").',
        'rules is a list of dicts with "action" ("allow" or "deny") and optional "proto", "src", "dst", "dport" (missing means "any"). packet is a dict with "proto", "src", "dst" and "dport" (None for ICMP).',
        'Return (action, index) for the first matching rule, or (default, -1) if none matches.',
      ],
      example:
        'rules = [{"action": "deny",  "proto": "tcp", "dst": "10.0.0.0/8", "dport": 22},\n         {"action": "allow", "proto": "tcp", "src": "10.10.0.0/16", "dport": 22}]\nevaluate(rules, {"proto": "tcp", "src": "10.10.3.4", "dst": "10.0.5.20", "dport": 22})\n->  ("deny", 0)',
      rules: [
        'dport may be an int, a string "lo-hi" (inclusive) or "any".',
        'A rule with a specific dport never matches a packet whose dport is None.',
        'The ipaddress module is allowed for CIDR matching.',
        'Do not reorder or modify the rules.',
      ],
    },
    hints: [
      'Write small helpers: one for addresses (any, or ip_address(x) in ip_network(rule, strict=False)) and one for ports.',
      'For a range, split on "-" and compare lo <= port <= hi. Check for None before comparing.',
      'Loop with enumerate and return as soon as every field matches. If the loop ends, return (default, -1).',
    ],
    flip: {
      title: 'How attackers get around this',
      points: [
        'Riding allowed traffic: if 443 or 53 is open to everyone, attackers tunnel their own traffic over those ports, so firewalls are paired with inspection and DNS monitoring.',
        'Broad or shadowed rules: an early "allow any to 10.0.0.0/8" silently overrides every careful rule below it. Attackers who get inside go looking for exactly these gaps.',
        'Changing the rules: with admin rights on a host, attackers add allow rules or turn the firewall off (ATT&CK T1562.004), so defenders alert on firewall configuration changes.',
      ],
    },
    industry: {
      incidents: [
        {
          name: 'AWS network ACLs: lowest rule number wins',
          year: 'Current',
          text: 'AWS documents that network ACL rules are evaluated from the lowest number, and once a rule matches it is applied regardless of any higher-numbered rule. To block SSH inside a broader allowed port range, the deny rule needs the lower number.',
          url: 'https://docs.aws.amazon.com/vpc/latest/userguide/nacl-rules.html',
        },
      ],
      tools: ['iptables / nftables', 'Cisco IOS access lists', 'AWS network ACLs', 'OpenBSD pf (last match unless quick)'],
      refs: [
        { label: 'iptables(8) man page', url: 'https://man7.org/linux/man-pages/man8/iptables.8.html' },
        { label: 'AWS: Network ACL rules', url: 'https://docs.aws.amazon.com/vpc/latest/userguide/nacl-rules.html' },
        { label: 'OpenBSD PF: packet filtering (rule evaluation)', url: 'https://www.openbsd.org/faq/pf/filter.html' },
        { label: 'MITRE ATT&CK T1562.004', url: 'https://attack.mitre.org/techniques/T1562/004/' },
      ],
    },
    editorial: [
      'Iterate the rules in order and test protocol, source, destination and port with small helper functions, returning on the first full match. Checking the cheap fields (protocol) before the CIDR parsing keeps the common case fast.',
      'Evaluation is O(r) per packet for r rules, with O(1) extra space. Real firewalls handle tens of thousands of rules by compiling them into lookup structures (nftables sets, hash tables keyed by port), but they must still give the same answer as this simple top-to-bottom walk.',
    ],
    terms: ['firewall', 'port', 'least-privilege'],
  },
] satisfies Challenge[]
