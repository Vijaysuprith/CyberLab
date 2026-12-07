import struct


def _read_name(msg, pos):
    """Read a (possibly compressed) name starting at pos.
    Returns (name, position just after the name in the original stream)."""
    labels = []
    end = None          # where parsing continues once we followed a pointer
    length = 0
    while True:
        if pos >= len(msg):
            raise ValueError("name runs past the end of the packet")
        n = msg[pos]
        if n & 0xC0 == 0xC0:
            if pos + 1 >= len(msg):
                raise ValueError("truncated compression pointer")
            target = ((n & 0x3F) << 8) | msg[pos + 1]
            if target >= pos:  # RFC 1035: a pointer points to a PRIOR occurrence
                raise ValueError(f"pointer at {pos} jumps forward to {target}")
            if end is None:
                end = pos + 2
            pos = target
            continue
        if n & 0xC0:
            raise ValueError(f"reserved label type 0x{n:02x}")
        if n == 0:
            if end is None:
                end = pos + 1
            break
        if pos + 1 + n > len(msg):
            raise ValueError("label runs past the end of the packet")
        length += n + 1
        if length > 255:
            raise ValueError("name longer than 255 bytes")
        labels.append(msg[pos + 1:pos + 1 + n].decode("ascii", "replace"))
        pos += 1 + n
    return ".".join(labels), end


def parse_dns(msg):
    msg = bytes(msg)
    if len(msg) < 12:
        raise ValueError("DNS header is 12 bytes")
    ident, flags, qd, an, ns, ar = struct.unpack("!6H", msg[:12])
    out = {
        "id": ident,
        "qr": flags >> 15,
        "opcode": (flags >> 11) & 0xF,
        "rd": (flags >> 8) & 1,
        "rcode": flags & 0xF,
        "questions": [],
        "answers": [],
    }
    pos = 12
    for _ in range(qd):
        name, pos = _read_name(msg, pos)
        if pos + 4 > len(msg):
            raise ValueError("question truncated")
        qtype, qclass = struct.unpack("!HH", msg[pos:pos + 4])
        pos += 4
        out["questions"].append({"name": name, "type": qtype, "class": qclass})
    for _ in range(an):
        name, pos = _read_name(msg, pos)
        if pos + 10 > len(msg):
            raise ValueError("answer header truncated")
        rtype, rclass, ttl, rdlen = struct.unpack("!HHIH", msg[pos:pos + 10])
        pos += 10
        if pos + rdlen > len(msg):
            raise ValueError("rdata truncated")
        rdata = msg[pos:pos + rdlen]
        if rtype == 1 and rdlen == 4:
            data = ".".join(map(str, rdata))
        elif rtype in (2, 5):  # NS, CNAME: a name that may use pointers into the whole message
            data, _ = _read_name(msg, pos)
        else:
            data = rdata.hex()
        pos += rdlen
        out["answers"].append({"name": name, "type": rtype, "ttl": ttl, "data": data})
    return out
