from collections import defaultdict


def detect_syn_flood(packets, threshold=50, timeout=5.0):
    """packets: list of (time_seconds, src "ip:port", dst "ip:port", flags) in time order.
    flags is "S" (SYN), "SA" (SYN-ACK), "A" (ACK), "PA", "R", "RA", "FA" ...

    Return a sorted list of "ip:port" servers that ever hold `threshold` or more
    half-open connections at the same time."""
    syns = defaultdict(int)
    for t, src, dst, flags in packets:
        if flags == "S":
            syns[dst] += 1
    # TODO: a SYN only stays half-open until the client's ACK or RST arrives,
    # or until it is `timeout` seconds old. Counting every SYN ever seen
    # flags any busy server.
    return sorted(server for server, n in syns.items() if n >= threshold)
