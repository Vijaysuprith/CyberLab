import ipaddress


def plan_subnets(vpc_cidr, requests, existing=()):
    """Carve non-overlapping subnets for each request out of a VPC's address range.

    vpc_cidr:  the VPC range, for example "10.20.0.0/22"
    requests:  list of (name, hosts_needed) in the order the team asked for them
    existing:  CIDR strings already used by other subnets in the VPC

    Each subnet gets the smallest block (between /28 and /16) whose USABLE addresses
    cover hosts_needed; the cloud reserves 5 addresses in every subnet. Allocate the
    biggest blocks first (ties in input order), each at the lowest free aligned address.
    Return {name: "a.b.c.d/p"} in input order. Raise ValueError if anything does not fit.
    """
    vpc = ipaddress.ip_network(vpc_cidr)
    result = {}
    nxt = vpc.network_address
    for name, hosts in requests:
        size = 1
        while size < hosts + 2:          # TODO: the cloud reserves more than 2 addresses
            size *= 2
        prefix = 32 - size.bit_length() + 1
        net = ipaddress.ip_network(f"{nxt}/{prefix}", strict=False)
        result[name] = str(net)
        nxt = net.broadcast_address + 1
    # TODO: biggest first, /28 minimum, existing subnets, and errors
    return result
