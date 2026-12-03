from datetime import datetime as _dt, timedelta as _td

def __mk(ip, start, n, gap, ok=False, user="root"):
    t0 = _dt(2026, 12, 3, 10, 0, 0) + _td(seconds=start)
    out = []
    for i in range(n):
        ts = (t0 + _td(seconds=i * gap)).strftime("%Y-%m-%dT%H:%M:%S")
        word = "Accepted" if ok else "Failed"
        out.append(f"{ts} sshd[812]: {word} password for {user} from {ip} port {50000 + i} ssh2")
    return out

def t1():
    lines = sorted(__mk("203.0.113.7", 0, 6, 5) + __mk("198.51.100.4", 3, 2, 5))
    got = detect_bruteforce(lines)
    assert got == ["203.0.113.7"], f"expected ['203.0.113.7'], got {got}"
__t("Flags 6 failures in 25 seconds", t1)

def t2():
    got = detect_bruteforce(__mk("192.0.2.10", 0, 8, 2, ok=True))
    assert got == [], f"successful logins are not attacks, got {got}"
__t("Ignores successful logins", t2)

def t3():
    got = detect_bruteforce(__mk("198.51.100.9", 0, 6, 30))
    assert got == [], f"6 failures spread over 150 s never reach 5 inside 60 s, got {got}"
__t("Slow failures outside the window are not flagged", t3, True)

def t4():
    got = detect_bruteforce(__mk("198.51.100.30", 0, 5, 10))
    assert got == ["198.51.100.30"], f"exactly 5 failures in 40 s should be flagged, got {got}"
__t("Exactly the threshold counts", t4, True)

def t5():
    got = detect_bruteforce(__mk("198.51.100.31", 0, 4, 10))
    assert got == [], f"4 failures is below the threshold, got {got}"
__t("One below the threshold is not flagged", t5, True)

def t6():
    got = detect_bruteforce(__mk("192.0.2.44", 0, 3, 20), threshold=3, window=40)
    assert got == ["192.0.2.44"], f"3 failures in 40 s with threshold=3, window=40 should be flagged, got {got}"
__t("Respects custom threshold and window", t6, True)

def t7():
    lines = sorted(__mk("203.0.113.5", 0, 5, 3) + __mk("198.51.100.20", 1, 7, 4) + __mk("192.0.2.8", 0, 2, 1))
    got = detect_bruteforce(lines)
    assert got == ["198.51.100.20", "203.0.113.5"], f"got {got}"
__t("Several attackers, returned sorted", t7, True)

def t8():
    lines = sorted(__mk("203.0.113.66", 0, 3, 100) + __mk("203.0.113.66", 1000, 5, 2))
    got = detect_bruteforce(lines)
    assert got == ["203.0.113.66"], f"a fast burst after slow attempts should be flagged, got {got}"
__t("Catches a burst after a slow start", t8, True)

def t9():
    lines = ["", "garbage", "2026-12-03T10:00:00 sshd[812]: Failed password for invalid user"] + __mk("192.0.2.99", 0, 5, 1)
    got = detect_bruteforce(lines)
    assert got == ["192.0.2.99"], f"malformed lines should be skipped, got {got}"
__t("Skips malformed lines without crashing", t9, True)
