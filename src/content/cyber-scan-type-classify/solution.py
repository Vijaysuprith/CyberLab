FIN, SYN, RST, PSH, ACK, URG = 0x01, 0x02, 0x04, 0x08, 0x10, 0x20

PROBES = {
    SYN: "syn",
    0: "null",
    FIN: "fin",
    FIN | PSH | URG: "xmas",
    ACK: "ack",
    FIN | ACK: "maimon",
}


def classify_probe(flags):
    # ECE (0x40) and CWR (0x80) are ECN bits; a normal ECN-setup SYN carries them, so ignore them.
    return PROBES.get(flags & 0x3F, "other")


def detect_scans(packets, min_ports=10):
    targets = {}  # (src, kind) -> set of (dst, port)
    for src, dst, port, flags in packets:
        kind = classify_probe(flags)
        if kind == "other":
            continue
        targets.setdefault((src, kind), set()).add((dst, port))
    best = {}
    for (src, kind), hit in targets.items():
        if len(hit) < min_ports:
            continue
        cur = best.get(src)
        if cur is None or len(hit) > cur[0] or (len(hit) == cur[0] and kind < cur[1]):
            best[src] = (len(hit), kind)
    return {src: kind for src, (_, kind) in best.items()}
