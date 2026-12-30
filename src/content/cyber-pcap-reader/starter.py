import struct

SYN, ACK = 0x02, 0x10


def read_pcap(data):
    """Parse a classic pcap file into a list of IPv4 packet dicts:
    {"ts_ns", "src", "dst", "proto", "sport", "dport", "tcp_flags", "length"}.

    The 24-byte header starts with a magic number that gives the byte order and whether the
    timestamp fraction is micro- (0xA1B2C3D4) or nanoseconds (0xA1B23C4D); the link type is
    the low 16 bits of the last header field (1 = Ethernet, 101 = raw IP). Each record has a
    16-byte header (seconds, fraction, captured length, original length) and then the bytes.
    Skip non-IPv4 frames, read past 802.1Q VLAN tags, honour the IP header length (IHL), give
    None ports/flags for later fragments or packets cut too short, and stop cleanly at a
    truncated last record. Raise ValueError for an unknown magic or link type.
    """
    # TODO: assumes little-endian microseconds, Ethernet, a 20-byte IP header and TCP.
    out, pos = [], 24
    while pos < len(data):
        sec, usec, incl, orig = struct.unpack_from("<IIII", data, pos)
        pkt = data[pos + 16:pos + 16 + incl]
        pos += 16 + incl
        ip = pkt[14:]
        sport, dport = struct.unpack_from(">HH", ip, 20)
        out.append({"ts_ns": sec * 1_000_000_000 + usec * 1000,
                    "src": ".".join(map(str, ip[12:16])), "dst": ".".join(map(str, ip[16:20])),
                    "proto": ip[9], "sport": sport, "dport": dport, "tcp_flags": ip[33], "length": orig})
    return out


def syn_scan(packets, min_ports=10):
    """Return (src, dst, ports_probed, open_ports) for every src that sent SYN without ACK
    to at least min_ports distinct ports of one dst; open_ports are the probed ports where dst
    answered SYN+ACK. Sort by ports_probed (largest first), then src, then dst."""
    return []
