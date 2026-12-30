import ipaddress

RESERVED = 5          # AWS keeps the first four addresses and the last one of every subnet
SMALLEST = 28         # a VPC subnet is /28 (16 addresses) at the smallest


def prefix_for(hosts):
    """Smallest subnet (largest prefix length) with at least `hosts` usable addresses."""
    if hosts < 1:
        raise ValueError("a subnet needs at least one host")
    for prefix in range(SMALLEST, 15, -1):
        if 2 ** (32 - prefix) - RESERVED >= hosts:
            return prefix
    raise ValueError(f"{hosts} hosts do not fit in a /16 subnet")


def plan_subnets(vpc_cidr, requests, existing=()):
    vpc = ipaddress.ip_network(vpc_cidr)
    taken = [ipaddress.ip_network(c) for c in existing]
    sized = [(prefix_for(h), i, name) for i, (name, h) in enumerate(requests)]
    sized.sort()                                    # biggest blocks first, then input order
    result = {}
    for prefix, _, name in sized:
        if prefix < vpc.prefixlen:
            raise ValueError(f"{name} needs a /{prefix}, bigger than the VPC {vpc}")
        for cand in vpc.subnets(new_prefix=prefix):  # aligned candidates, lowest first
            if not any(cand.overlaps(t) for t in taken):
                taken.append(cand)
                result[name] = str(cand)
                break
        else:
            raise ValueError(f"no room left in {vpc} for {name} (/{prefix})")
    return {name: result[name] for name, _ in requests}
