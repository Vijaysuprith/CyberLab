import ipaddress

PROTO = {"ip": (0, 255), "icmp": (1, 1), "tcp": (6, 6), "udp": (17, 17)}


def to_box(rule):
    """Turn a rule into four inclusive ranges: (proto, src, dst, port).

    {"action": "deny", "proto": "tcp", "src": "10.1.0.0/16", "dst": "any", "port": "8000-8100"}
      -> ((6, 6), (167837696, 167903231), (0, 4294967295), (8000, 8100))
    This helper is correct; use it.
    """
    def addr(text):
        if text == "any":
            return (0, 2**32 - 1)
        net = ipaddress.ip_network(text, strict=False)
        return (int(net.network_address), int(net.broadcast_address))

    port = rule.get("port", "any")
    if port == "any":
        ports = (0, 65535)
    elif "-" in port:
        lo, hi = port.split("-")
        ports = (int(lo), int(hi))
    else:
        ports = (int(port), int(port))
    return (PROTO[rule["proto"]], addr(rule["src"]), addr(rule["dst"]), ports)


def find_dead_rules(rules):
    """rules: ordered list of rule dicts, first match wins.

    Return a list of (index, kind, blocking) for every rule that can never match a
    packet because earlier rules already catch everything it would catch.
    kind is "shadowed" if some blocking rule has a different action, else "redundant".
    blocking is the sorted list of earlier rule indexes that overlap the dead rule.
    """
    boxes = [to_box(r) for r in rules]
    dead = []
    for i, b in enumerate(boxes):
        for j in range(i):
            e = boxes[j]
            if all(e[k][0] <= b[k][0] and b[k][1] <= e[k][1] for k in range(4)):
                kind = "redundant" if rules[j]["action"] == rules[i]["action"] else "shadowed"
                dead.append((i, kind, [j]))
                break
        # TODO: a rule can also be dead because two or more earlier rules
        # together cover it, while none of them covers it alone.
    return dead
