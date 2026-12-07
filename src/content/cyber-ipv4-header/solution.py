import struct

PROTOCOLS = {1: "ICMP", 6: "TCP", 17: "UDP"}


def parse_ipv4_header(data):
    if len(data) < 20:
        raise ValueError(f"need at least 20 bytes, got {len(data)}")
    (ver_ihl, tos, total_length, ident, flags_frag,
     ttl, proto, checksum, src, dst) = struct.unpack("!BBHHHBBH4s4s", data[:20])
    version = ver_ihl >> 4
    if version != 4:
        raise ValueError(f"version is {version}, not 4")
    header_length = (ver_ihl & 0x0F) * 4  # IHL counts 32-bit words
    if header_length < 20:
        raise ValueError(f"IHL gives {header_length} bytes, minimum is 20")
    if len(data) < header_length:
        raise ValueError(f"IHL says {header_length} bytes but only {len(data)} given")
    return {
        "version": version,
        "header_length": header_length,
        "dscp": tos >> 2,
        "ecn": tos & 0x03,
        "total_length": total_length,
        "identification": ident,
        "dont_fragment": bool(flags_frag & 0x4000),
        "more_fragments": bool(flags_frag & 0x2000),
        "fragment_offset": (flags_frag & 0x1FFF) * 8,  # counted in 8-byte units
        "ttl": ttl,
        "protocol": PROTOCOLS.get(proto, str(proto)),
        "checksum": checksum,
        "src": ".".join(map(str, src)),
        "dst": ".".join(map(str, dst)),
        "options": bytes(data[20:header_length]),
    }
