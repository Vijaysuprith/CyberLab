def rebuild_path(replies):
    """replies: list of (probe_ttl, reply_src_ip, icmp_type, rtt_ms) taken from a
    capture, in any order. icmp_type 11 = Time Exceeded (a router on the way),
    3 = Destination Unreachable and 0 = Echo Reply (the destination itself).

    Return a list of (ttl, ip, best_rtt_ms), one per TTL from 1 to the hop where
    the destination answered. A TTL with no reply is (ttl, "*", None)."""
    path = []
    for ttl, ip, icmp_type, rtt in sorted(replies):
        if icmp_type == 11:
            path.append((ttl, ip, rtt))
    # TODO: one entry per TTL, fill silent hops with "*", stop at the
    # destination's reply, keep the best RTT
    return path
