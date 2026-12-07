import ipaddress


def _addr_match(rule_value, ip):
    if rule_value == "any":
        return True
    return ipaddress.ip_address(ip) in ipaddress.ip_network(rule_value, strict=False)


def _port_match(rule_value, port):
    if rule_value == "any":
        return True
    if port is None:  # ICMP has no ports, so a port-specific rule cannot match it
        return False
    if isinstance(rule_value, int):
        return port == rule_value
    lo, hi = (int(x) for x in str(rule_value).split("-"))
    return lo <= port <= hi


def evaluate(rules, packet, default="deny"):
    for i, r in enumerate(rules):
        if r.get("proto", "any") not in ("any", packet["proto"]):
            continue
        if not _addr_match(r.get("src", "any"), packet["src"]):
            continue
        if not _addr_match(r.get("dst", "any"), packet["dst"]):
            continue
        if not _port_match(r.get("dport", "any"), packet.get("dport")):
            continue
        return (r["action"], i)
    return (default, -1)
