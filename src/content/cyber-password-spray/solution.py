from collections import Counter, deque


def detect_spray(events, window=600, min_users=10, max_avg=2.0):
    """events: list of (time_seconds, ip, user, success) in any order."""
    events = sorted(events, key=lambda e: e[0])
    recent = {}   # ip -> deque of (time, user) failures inside the window
    counts = {}   # ip -> Counter of user -> failures inside the window
    peak = {}     # flagged ip -> most distinct users seen at a flagged moment
    wins = {}     # ip -> set of users it logged in to successfully
    for t, ip, user, ok in events:
        user = user.strip().lower()
        if ok:
            wins.setdefault(ip, set()).add(user)
            continue
        dq = recent.setdefault(ip, deque())
        c = counts.setdefault(ip, Counter())
        dq.append((t, user))
        c[user] += 1
        while t - dq[0][0] > window:
            _, old = dq.popleft()
            c[old] -= 1
            if c[old] == 0:
                del c[old]
        n = len(c)
        if n >= min_users and len(dq) / n <= max_avg:
            peak[ip] = max(peak.get(ip, 0), n)
    return [(ip, peak[ip], sorted(wins.get(ip, ()))) for ip in sorted(peak)]
