import ipaddress


def lookup(dest_ip, routes):
    """Decide where a subnet's route table sends a packet.

    dest_ip: destination address as a string, IPv4 or IPv6, for example "10.0.3.25"
    routes:  list of dicts {"destination": "10.0.0.0/16", "target": "local"} and an
             optional "propagated": True for routes learned from a VPN gateway

    Return the target of the matching route with the LONGEST prefix. For two routes
    with the same destination, a static route beats a propagated one; if still tied,
    the first one in the list wins. Return None when no route matches.
    """
    ip = ipaddress.ip_address(dest_ip)
    for r in routes:
        if ip in ipaddress.ip_network(r["destination"]):
            return r["target"]           # TODO: this is the FIRST match, not the most specific
    return None
