def _to_int(ip):
    parts = ip.split(".")
    if len(parts) != 4:
        raise ValueError(f"not an IPv4 address: {ip!r}")
    n = 0
    for p in parts:
        if not p.isdigit() or int(p) > 255:
            raise ValueError(f"bad octet {p!r} in {ip!r}")
        n = (n << 8) | int(p)
    return n


def _to_str(n):
    return ".".join(str((n >> s) & 0xFF) for s in (24, 16, 8, 0))


def subnet_info(cidr):
    if "/" not in cidr:
        raise ValueError(f"missing /prefix in {cidr!r}")
    ip_text, prefix_text = cidr.split("/", 1)
    if not prefix_text.isdigit() or int(prefix_text) > 32:
        raise ValueError(f"bad prefix length in {cidr!r}")
    prefix = int(prefix_text)
    ip = _to_int(ip_text)
    mask = (0xFFFFFFFF << (32 - prefix)) & 0xFFFFFFFF
    network = ip & mask
    broadcast = network | (~mask & 0xFFFFFFFF)
    size = 1 << (32 - prefix)
    if prefix >= 31:  # RFC 3021 point-to-point /31 and single-host /32: every address is usable
        first, last, hosts = network, broadcast, size
    else:
        first, last, hosts = network + 1, broadcast - 1, size - 2
    return {
        "network": _to_str(network),
        "netmask": _to_str(mask),
        "broadcast": _to_str(broadcast),
        "first_host": _to_str(first),
        "last_host": _to_str(last),
        "hosts": hosts,
    }
