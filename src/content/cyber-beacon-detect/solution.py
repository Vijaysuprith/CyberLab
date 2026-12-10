from collections import defaultdict
from statistics import median


def detect_beacons(conns, min_events=6, burst=2.0, tolerance=0.25, min_score=0.8, min_period=10.0):
    """Return a sorted list of (src_ip, dst_host, period) for pairs that check in regularly."""
    times = defaultdict(list)
    for t, src, dst in conns:
        times[(src, dst)].append(float(t))
    found = []
    for (src, dst), ts in times.items():
        ts.sort()
        # one check-in can open several connections; keep the first of each burst
        events = []
        for t in ts:
            if not events or t - events[-1] > burst:
                events.append(t)
        if len(events) < min_events:
            continue
        gaps = [b - a for a, b in zip(events, events[1:])]
        m = median(gaps)
        if m < min_period:
            continue
        # share of gaps close to the typical gap: jitter and a missed check-in are tolerated
        close = sum(1 for g in gaps if abs(g - m) <= tolerance * m)
        if close / len(gaps) >= min_score:
            found.append((src, dst, round(m)))
    return sorted(found)
