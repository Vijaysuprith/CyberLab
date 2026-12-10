import ipaddress

PROTO = {"ip": (0, 255), "icmp": (1, 1), "tcp": (6, 6), "udp": (17, 17)}


def to_box(rule):
    """Turn a rule into four inclusive ranges: (proto, src, dst, port)."""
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


def _overlaps(a, b):
    return all(a[k][0] <= b[k][1] and b[k][0] <= a[k][1] for k in range(4))


def _subtract(box, cut):
    """Pieces of `box` not covered by `cut` (at most 2 per dimension, 8 in all)."""
    if not _overlaps(box, cut):
        return [box]
    pieces = []
    rest = list(box)
    for k in range(4):
        lo, hi = rest[k]
        clo, chi = cut[k]
        if lo < clo:
            piece = list(rest)
            piece[k] = (lo, clo - 1)
            pieces.append(tuple(piece))
        if chi < hi:
            piece = list(rest)
            piece[k] = (chi + 1, hi)
            pieces.append(tuple(piece))
        rest[k] = (max(lo, clo), min(hi, chi))
    return pieces


def find_dead_rules(rules):
    """Return (index, kind, blocking) for every rule that earlier rules fully cover."""
    boxes = [to_box(r) for r in rules]
    dead = []
    for i, b in enumerate(boxes):
        left = [b]  # the part of rule i that still reaches it
        blocking = []
        for j in range(i):
            if not _overlaps(boxes[j], b):
                continue
            blocking.append(j)
            if left:
                left = [p for piece in left for p in _subtract(piece, boxes[j])]
        if not left:
            same = all(rules[j]["action"] == rules[i]["action"] for j in blocking)
            dead.append((i, "redundant" if same else "shadowed", blocking))
    return dead
