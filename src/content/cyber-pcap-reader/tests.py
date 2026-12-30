import struct

def _tp_ip4(a):
    return bytes(int(x) for x in a.split("."))

def _tp_ipv4(src, dst, proto, payload, opts=b"", frag=0):
    ihl = 5 + len(opts) // 4
    hdr = struct.pack(">BBHHHBBH4s4s", 0x40 | ihl, 0, 4 * ihl + len(payload), 1, frag, 64, proto, 0, _tp_ip4(src), _tp_ip4(dst))
    return hdr + opts + payload

def _tp_tcp(sport, dport, flags):
    return struct.pack(">HHIIBBHHH", sport, dport, 1, 0, 0x50, flags, 1024, 0, 0)

def _tp_udp(sport, dport, body=b""):
    return struct.pack(">HHHH", sport, dport, 8 + len(body), 0) + body

def _tp_eth(ip, etype=0x0800, vlan=None):
    mac = b"\x02\x00\x00\x00\x00\x01" + b"\x02\x00\x00\x00\x00\x02"
    if vlan is not None:
        return mac + struct.pack(">HHH", 0x8100, vlan, etype) + ip
    return mac + struct.pack(">H", etype) + ip

def _tp_pcap(frames, end="<", nano=False, linktype=1):
    magic = 0xA1B23C4D if nano else 0xA1B2C3D4
    out = struct.pack(end + "IHHiIII", magic, 2, 4, 0, 0, 65535, linktype)
    for sec, frac, frame in frames:
        out += struct.pack(end + "IIII", sec, frac, len(frame), len(frame)) + frame
    return out

T = 1772686800   # 2026-03-05T05:00:00Z

def t1():
    frames = [(T, 250000, _tp_eth(_tp_ipv4("192.0.2.10", "198.51.100.5", 6, _tp_tcp(51000, 443, 0x02)))),
              (T, 250900, _tp_eth(_tp_ipv4("198.51.100.5", "192.0.2.10", 6, _tp_tcp(443, 51000, 0x12)))),
              (T + 1, 5, _tp_eth(_tp_ipv4("192.0.2.10", "203.0.113.53", 17, _tp_udp(5353, 53, b"q"))))]
    got = read_pcap(_tp_pcap(frames))
    want = [
        {"ts_ns": T * 10**9 + 250000000, "src": "192.0.2.10", "dst": "198.51.100.5", "proto": 6, "sport": 51000,
         "dport": 443, "tcp_flags": 0x02, "length": 54},
        {"ts_ns": T * 10**9 + 250900000, "src": "198.51.100.5", "dst": "192.0.2.10", "proto": 6, "sport": 443,
         "dport": 51000, "tcp_flags": 0x12, "length": 54},
        {"ts_ns": (T + 1) * 10**9 + 5000, "src": "192.0.2.10", "dst": "203.0.113.53", "proto": 17, "sport": 5353,
         "dport": 53, "tcp_flags": None, "length": 43}]
    assert got == want, (
        "skip the 24-byte file header, then read 16-byte record headers; Ethernet adds 14 bytes before IPv4; "
        f"microsecond stamps become ts_ns = sec * 1e9 + usec * 1000. Expected {want}, got {got}")
__t("Reads a little-endian Ethernet capture", t1)

def t2():
    frame = _tp_eth(_tp_ipv4("192.0.2.1", "192.0.2.2", 6, _tp_tcp(1, 2, 0x18)))
    for end, nano in [(">", False), ("<", True), (">", True)]:
        got = read_pcap(_tp_pcap([(T, 123, frame)], end=end, nano=nano))
        want_ts = T * 10**9 + (123 if nano else 123000)
        assert len(got) == 1 and got[0]["ts_ns"] == want_ts and got[0]["dport"] == 2, (
            f"the magic number tells you the byte order and whether the fraction is micro or nanoseconds "
            f"(end={end!r}, nano={nano}); expected ts_ns {want_ts}, got {got}")
    try:
        read_pcap(b"\x0a\x0d\x0d\x0a" + b"\x00" * 40)
        raise AssertionError("a pcapng file (magic 0x0A0D0D0A) is not classic pcap: raise ValueError")
    except ValueError:
        pass
__t("Byte order and nanosecond magic", t2)

def t3():
    frames = [(T, 0, _tp_eth(b"\x00" * 28, etype=0x0806)),                                          # ARP
              (T, 1, _tp_eth(b"\x60" + b"\x00" * 39, etype=0x86DD)),                               # IPv6
              (T, 2, _tp_eth(_tp_ipv4("10.1.1.5", "10.1.1.9", 6, _tp_tcp(40000, 22, 0x02)), vlan=20)),   # VLAN tagged
              (T, 3, _tp_eth(_tp_ipv4("10.1.1.5", "10.1.1.9", 6, _tp_tcp(40001, 23, 0x02), opts=b"\x01\x01\x01\x00"))),
              (T, 4, _tp_eth(_tp_ipv4("10.1.1.5", "10.1.1.9", 17, _tp_udp(9, 9), frag=0x00B9)))]           # later fragment
    got = [(p["src"], p["dst"], p["proto"], p["sport"], p["dport"], p["tcp_flags"]) for p in read_pcap(_tp_pcap(frames))]
    want = [("10.1.1.5", "10.1.1.9", 6, 40000, 22, 2), ("10.1.1.5", "10.1.1.9", 6, 40001, 23, 2),
            ("10.1.1.5", "10.1.1.9", 17, None, None, None)]
    assert got == want, (
        "skip ARP and IPv6, step over a 4-byte 802.1Q tag (type 0x8100), use IHL to find the TCP header when there "
        "are IP options, and a fragment with a non-zero offset has no ports in it. "
        f"Expected {want}, got {got}")
__t("VLAN tags, IP options, fragments and other protocols", t3)

def t4():
    pkt = _tp_ipv4("192.0.2.77", "192.0.2.1", 6, _tp_tcp(5000, 80, 0x02))
    data = _tp_pcap([(T, 0, pkt), (T, 1, pkt[:22])], linktype=101)
    got = read_pcap(data)
    assert [(p["dport"], p["tcp_flags"]) for p in got] == [(80, 2), (None, None)], (
        "link type 101 is raw IP with no Ethernet header; a packet cut after 2 bytes of TCP has no ports. "
        f"Got {got}")
    cut = _tp_pcap([(T, 0, _tp_eth(pkt)), (T, 1, _tp_eth(pkt))])[:-10]
    assert len(read_pcap(cut)) == 1, "a capture cut off in the middle of the last packet should keep the packets before it"
    try:
        read_pcap(_tp_pcap([], linktype=113))
        raise AssertionError("link type 113 is not supported here: raise ValueError")
    except ValueError:
        pass
__t("Raw IP, short packets and truncated files", t4, True)

def t5():
    frames = []
    scanner, target = "203.0.113.66", "192.0.2.20"
    for port in range(1, 1025):
        frames.append((T, port, _tp_eth(_tp_ipv4(scanner, target, 6, _tp_tcp(61000, port, 0x02)))))
        if port in (22, 80, 443):
            frames.append((T, port, _tp_eth(_tp_ipv4(target, scanner, 6, _tp_tcp(port, 61000, 0x12)))))
        else:
            frames.append((T, port, _tp_eth(_tp_ipv4(target, scanner, 6, _tp_tcp(port, 61000, 0x14)))))
    for i in range(1500):   # a busy client making normal connections to 443
        frames.append((T + 1, i, _tp_eth(_tp_ipv4("192.0.2.30", "198.51.100.9", 6, _tp_tcp(40000 + i, 443, 0x02)))))
    for port in (21, 22, 25, 53, 80, 110, 143, 443, 445):   # nine ports: below the threshold
        frames.append((T + 2, port, _tp_eth(_tp_ipv4("198.51.100.200", target, 6, _tp_tcp(5555, port, 0x02)))))
    got = syn_scan(read_pcap(_tp_pcap(frames)))
    assert got == [(scanner, target, 1024, [22, 80, 443])], (
        "1,024 SYNs (no ACK) to different ports is a scan; ports that answered SYN+ACK (0x12) are open, RST+ACK "
        "(0x14) means closed; many SYNs to ONE port are just a busy client; 9 ports is under min_ports. "
        f"Got {got}")
__t("Finds a SYN scan and its open ports", t5, True)
