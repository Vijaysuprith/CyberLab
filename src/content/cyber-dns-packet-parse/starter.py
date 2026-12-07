import struct


def parse_dns(msg):
    """Parse a DNS message (bytes) into a dict with id, qr, opcode, rd, rcode,
    questions [{name, type, class}] and answers [{name, type, ttl, data}]."""
    ident, flags, qd, an, ns, ar = struct.unpack("!6H", msg[:12])
    out = {"id": ident, "qr": flags >> 15, "opcode": (flags >> 11) & 0xF,
           "rd": (flags >> 8) & 1, "rcode": flags & 0xF, "questions": [], "answers": []}
    pos = 12
    for _ in range(qd):
        labels = []
        while msg[pos] != 0:
            n = msg[pos]
            labels.append(msg[pos + 1:pos + 1 + n].decode())
            pos += 1 + n
        pos += 1
        qtype, qclass = struct.unpack("!HH", msg[pos:pos + 4])
        pos += 4
        out["questions"].append({"name": ".".join(labels), "type": qtype, "class": qclass})
    # TODO: parse the answer records, which almost always use compression pointers (0xC0..)
    return out
