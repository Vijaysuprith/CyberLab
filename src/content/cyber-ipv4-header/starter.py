import struct

PROTOCOLS = {1: "ICMP", 6: "TCP", 17: "UDP"}


def parse_ipv4_header(data):
    """Decode the IPv4 header at the start of `data` (bytes) into a dict.
    See the task for the exact keys."""
    (ver_ihl, tos, total_length, ident, flags_frag,
     ttl, proto, checksum, src, dst) = struct.unpack("!BBHHHBBH4s4s", data[:20])
    # TODO: several fields are read with the wrong units or the wrong bits
    header_length = ver_ihl & 0x0F
    return {
        "version": ver_ihl >> 4,
        "header_length": header_length,
        "dscp": tos,
        "ecn": 0,
        "total_length": total_length,
        "identification": ident,
        "dont_fragment": bool(flags_frag & 0x8000),
        "more_fragments": bool(flags_frag & 0x4000),
        "fragment_offset": flags_frag & 0x1FFF,
        "ttl": ttl,
        "protocol": PROTOCOLS.get(proto, str(proto)),
        "checksum": checksum,
        "src": ".".join(map(str, src)),
        "dst": ".".join(map(str, dst)),
        "options": b"",
    }
