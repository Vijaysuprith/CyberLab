import struct

MAGICS = {b"\xa1\xb2\xc3\xd4": (">", 1000), b"\xd4\xc3\xb2\xa1": ("<", 1000),
          b"\xa1\xb2\x3c\x4d": (">", 1), b"\x4d\x3c\xb2\xa1": ("<", 1)}
SYN, ACK = 0x02, 0x10


def _ip(b):
    return ".".join(str(x) for x in b)


def _ipv4(pkt, ts_ns, orig):
    if len(pkt) < 20 or pkt[0] >> 4 != 4:
        return None
    ihl = (pkt[0] & 0x0F) * 4
    if ihl < 20 or len(pkt) < ihl:
        return None
    proto = pkt[9]
    frag = struct.unpack_from(">H", pkt, 6)[0] & 0x1FFF
    rec = {"ts_ns": ts_ns, "src": _ip(pkt[12:16]), "dst": _ip(pkt[16:20]), "proto": proto,
           "sport": None, "dport": None, "tcp_flags": None, "length": orig}
    body = pkt[ihl:]
    if frag == 0 and proto in (6, 17) and len(body) >= 4:
        rec["sport"], rec["dport"] = struct.unpack_from(">HH", body, 0)
        if proto == 6 and len(body) >= 14:
            rec["tcp_flags"] = body[13]
    return rec


def read_pcap(data):
    """Parse a classic pcap file (either byte order, micro- or nanosecond stamps) into IPv4 packets."""
    if len(data) < 24 or data[:4] not in MAGICS:
        raise ValueError("not a pcap file")
    end, scale = MAGICS[data[:4]]
    linktype = struct.unpack_from(end + "I", data, 20)[0] & 0xFFFF
    if linktype not in (1, 101):
        raise ValueError("unsupported link type %d" % linktype)
    out, pos = [], 24
    while pos + 16 <= len(data):
        sec, frac, incl, orig = struct.unpack_from(end + "IIII", data, pos)
        pos += 16
        if pos + incl > len(data):
            break                                   # file cut off mid-packet
        pkt = data[pos:pos + incl]
        pos += incl
        ts = sec * 1_000_000_000 + frac * scale
        if linktype == 1:
            if len(pkt) < 14:
                continue
            etype, off = struct.unpack_from(">H", pkt, 12)[0], 14
            if etype == 0x8100 and len(pkt) >= 18:   # 802.1Q VLAN tag
                etype, off = struct.unpack_from(">H", pkt, 16)[0], 18
            if etype != 0x0800:
                continue
            pkt = pkt[off:]
        rec = _ipv4(pkt, ts, orig)
        if rec:
            out.append(rec)
    return out


def syn_scan(packets, min_ports=10):
    """(scanner, target, ports_probed, open_ports) for sources that SYN-probe many ports on one host."""
    probed, opened = {}, {}
    for p in packets:
        f = p["tcp_flags"]
        if p["proto"] != 6 or f is None:
            continue
        if f & SYN and not f & ACK:
            probed.setdefault((p["src"], p["dst"]), set()).add(p["dport"])
        elif f & SYN and f & ACK:
            opened.setdefault((p["dst"], p["src"]), set()).add(p["sport"])
    rows = []
    for key, ports in probed.items():
        if len(ports) >= min_ports:
            rows.append((key[0], key[1], len(ports), sorted(opened.get(key, set()) & ports)))
    return sorted(rows, key=lambda r: (-r[2], r[0], r[1]))
