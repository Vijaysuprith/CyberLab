import ipaddress


def lookup(dest_ip, routes):
    """Pick the route for dest_ip: longest prefix wins, then static over propagated."""
    ip = ipaddress.ip_address(dest_ip.strip())
    best_key, best_target = None, None
    for r in routes:
        net = ipaddress.ip_network(r["destination"].strip(), strict=False)
        if net.version != ip.version or ip not in net:
            continue
        key = (net.prefixlen, not r.get("propagated", False))   # longer prefix, then static
        if best_key is None or key > best_key:                   # strict >: first one wins a full tie
            best_key, best_target = key, r["target"]
    return best_target
