import ipaddress


def plan_sweep(cidr, exclude=(), batch_size=32, max_hosts=1024):
    """cidr: the lab subnet to sweep, e.g. "192.168.56.0/24".
    exclude: addresses or CIDR blocks that must not be probed.

    Return a list of batches (lists of IP strings, at most batch_size each)
    covering every usable host in numeric order. Raise ValueError for a range
    outside RFC 1918 or larger than max_hosts addresses."""
    net = ipaddress.ip_network(cidr)
    if net.num_addresses > max_hosts:
        raise ValueError(f"{net} is too big to sweep")
    targets = sorted(str(ip) for ip in net.hosts() if str(ip) not in exclude)
    # TODO: refuse ranges outside RFC 1918, accept host bits in cidr,
    # support CIDR exclusions, keep numeric (not alphabetical) order
    return [targets[i:i + batch_size] for i in range(0, len(targets), batch_size)]
