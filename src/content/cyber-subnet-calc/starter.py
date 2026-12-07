def subnet_info(cidr):
    """Work out a subnet from CIDR notation like "10.20.30.77/26".

    Return a dict with "network", "netmask", "broadcast", "first_host",
    "last_host" (dotted strings) and "hosts" (number of usable addresses).
    """
    ip_text, prefix_text = cidr.split("/")
    prefix = int(prefix_text)
    octets = [int(p) for p in ip_text.split(".")]
    # TODO: this only works when the prefix is a multiple of 8, and it never
    # clears the host bits of the address you were given.
    full = prefix // 8
    mask = [255] * full + [0] * (4 - full)
    network = octets[:full] + [0] * (4 - full)
    broadcast = octets[:full] + [255] * (4 - full)
    return {
        "network": ".".join(map(str, network)),
        "netmask": ".".join(map(str, mask)),
        "broadcast": ".".join(map(str, broadcast)),
        "first_host": ".".join(map(str, network[:3] + [network[3] + 1])),
        "last_host": ".".join(map(str, broadcast[:3] + [broadcast[3] - 1])),
        "hosts": 2 ** (32 - prefix) - 2,
    }
