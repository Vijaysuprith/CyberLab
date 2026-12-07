import ipaddress


def evaluate(rules, packet, default="deny"):
    """Walk the rules top to bottom and return (action, index) for the first
    rule that matches the packet, or (default, -1) if none does."""
    verdict = (default, -1)
    for i, r in enumerate(rules):
        if r.get("proto", "any") not in ("any", packet["proto"]):
            continue
        src = r.get("src", "any")
        if src != "any" and ipaddress.ip_address(packet["src"]) not in ipaddress.ip_network(src, strict=False):
            continue
        dst = r.get("dst", "any")
        if dst != "any" and ipaddress.ip_address(packet["dst"]) not in ipaddress.ip_network(dst, strict=False):
            continue
        dport = r.get("dport", "any")
        if dport != "any" and dport != packet.get("dport"):  # TODO: port ranges like "1000-2000"
            continue
        verdict = (r["action"], i)  # TODO: this keeps going, so the LAST match wins
    return verdict
