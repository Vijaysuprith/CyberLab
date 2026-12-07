from collections import defaultdict

TIME_EXCEEDED, DEST_UNREACHABLE, ECHO_REPLY = 11, 3, 0


def rebuild_path(replies):
    """replies: list of (probe_ttl, reply_src_ip, icmp_type, rtt_ms) in any order.
    Return [(ttl, ip or "*", best_rtt_ms or None), ...] from TTL 1 to the end."""
    by_ttl = defaultdict(list)
    end = None
    for ttl, ip, icmp_type, rtt in replies:
        if icmp_type not in (TIME_EXCEEDED, DEST_UNREACHABLE, ECHO_REPLY):
            continue
        by_ttl[ttl].append((ip, rtt))
        if icmp_type in (DEST_UNREACHABLE, ECHO_REPLY):
            end = ttl if end is None else min(end, ttl)
    if not by_ttl:
        return []
    last = end if end is not None else max(by_ttl)
    path = []
    for ttl in range(1, last + 1):
        got = by_ttl.get(ttl)
        if not got:
            path.append((ttl, "*", None))
            continue
        votes = defaultdict(list)
        for ip, rtt in got:
            votes[ip].append(rtt)
        # most replies wins; on a tie, the router that answered fastest
        ip = min(votes, key=lambda a: (-len(votes[a]), min(votes[a])))
        path.append((ttl, ip, min(votes[ip])))
    return path
