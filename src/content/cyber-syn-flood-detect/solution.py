from collections import defaultdict, deque


def detect_syn_flood(packets, threshold=50, timeout=5.0):
    """Return a sorted list of "ip:port" servers that ever hold `threshold`
    or more half-open connections at once."""
    pending = defaultdict(dict)   # server -> {client: time of its SYN}
    order = defaultdict(deque)    # server -> (syn time, client) in arrival order
    flagged = set()
    for t, src, dst, flags in packets:
        flags = flags.upper()
        if flags == "S":
            server, client = dst, src
            open_now = pending[server]
            q = order[server]
            # forget half-open entries the server would already have timed out
            while q and t - q[0][0] >= timeout:
                old_t, old_client = q.popleft()
                if open_now.get(old_client) == old_t:
                    del open_now[old_client]
            if client in open_now:
                continue  # retransmitted SYN: same connection, still one slot
            open_now[client] = t
            q.append((t, client))
            if len(open_now) >= threshold:
                flagged.add(server)
        elif "S" not in flags and ("A" in flags or "R" in flags):
            # client -> server ACK (handshake done) or RST (attempt abandoned)
            server, client = dst, src
            if server in pending:
                pending[server].pop(client, None)
    return sorted(flagged)
