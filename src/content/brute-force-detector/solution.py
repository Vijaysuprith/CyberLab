from collections import defaultdict, deque
from datetime import datetime


def detect_bruteforce(lines, threshold=5, window=60):
    recent = defaultdict(deque)  # ip -> timestamps of failures still inside the window
    flagged = set()
    for line in lines:
        if "Failed password" not in line or " from " not in line:
            continue
        try:
            ts = datetime.strptime(line.split()[0], "%Y-%m-%dT%H:%M:%S")
            ip = line.split(" from ")[1].split()[0]
        except (ValueError, IndexError):
            continue
        q = recent[ip]
        q.append(ts)
        while (ts - q[0]).total_seconds() > window:
            q.popleft()
        if len(q) >= threshold:
            flagged.add(ip)
    return sorted(flagged)
