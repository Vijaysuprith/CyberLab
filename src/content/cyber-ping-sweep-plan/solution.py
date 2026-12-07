import ipaddress

LAB_RANGES = [ipaddress.ip_network(n) for n in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")]


def plan_sweep(cidr, exclude=(), batch_size=32, max_hosts=1024):
    """Return the lab hosts to probe, in numeric order, split into batches."""
    net = ipaddress.ip_network(cidr, strict=False)
    if net.version != 4 or not any(net.subnet_of(r) for r in LAB_RANGES):
        raise ValueError(f"{net} is not inside an RFC 1918 lab range")
    if net.num_addresses > max_hosts:
        raise ValueError(f"{net} has {net.num_addresses} addresses, more than {max_hosts}")
    skip = [ipaddress.ip_network(e, strict=False) for e in exclude]
    targets = [ip for ip in net.hosts() if not any(ip in s for s in skip)]
    targets = [str(ip) for ip in targets]  # hosts() already yields numeric order
    return [targets[i:i + batch_size] for i in range(0, len(targets), batch_size)]
