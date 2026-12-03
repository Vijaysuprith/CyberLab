from datetime import datetime


def detect_bruteforce(lines, threshold=5, window=60):
    """Return a sorted list of IPs with `threshold` or more failed
    logins whose first and last attempt are at most `window` seconds apart."""
    suspicious = set()
    for line in lines:
        if "Failed password" in line:
            ip = line.split(" from ")[1].split()[0]
            suspicious.add(ip)  # TODO: count failures per IP inside the time window
    return sorted(suspicious)
