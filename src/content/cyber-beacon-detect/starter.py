from collections import defaultdict


def detect_beacons(conns, min_events=6, burst=2.0, tolerance=0.25, min_score=0.8, min_period=10.0):
    """conns: list of (time_seconds, src_ip, dst_host) connection records, in any order.

    Return a sorted list of (src_ip, dst_host, period) for every pair that checks in
    on a regular schedule. period is the median gap between check-ins, rounded to an int.
    """
    times = defaultdict(list)
    for t, src, dst in conns:
        times[(src, dst)].append(t)
    found = []
    for (src, dst), ts in times.items():
        if len(ts) < min_events:
            continue
        gaps = [b - a for a, b in zip(ts, ts[1:])]
        mean = sum(gaps) / len(gaps)
        # TODO: real beacons add jitter, miss a check-in now and then and open
        # several connections per check-in. Demanding every gap within 10% of
        # the mean misses them. (And is the input even sorted?)
        if mean >= min_period and all(abs(g - mean) <= 0.1 * mean for g in gaps):
            found.append((src, dst, round(mean)))
    return sorted(found)
