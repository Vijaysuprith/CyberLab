_NAMES = ["aarav", "diya", "ishaan", "kavya", "rohan", "sneha", "vihaan", "anika", "arjun", "meera",
          "kabir", "tara", "dev", "nisha", "yash", "pooja", "omkar", "riya", "neel", "zoya"]

def _spray(ip, users, start=0.0, gap=20.0, rounds=1, round_gap=0.0):
    out, t = [], start
    for r in range(rounds):
        for u in users:
            out.append((t, ip, u, False))
            t += gap
        t += round_gap
    return out

def t1():
    evs = _spray("203.0.113.66", _NAMES[:12])
    got = detect_spray(evs)
    assert got == [("203.0.113.66", 12, [])], (
        "one IP failing once each against 12 accounts in 4 minutes is a spray. "
        f"Expected [('203.0.113.66', 12, [])], got {got}")
__t("Flags one IP failing against many accounts", t1)

def t2():
    evs = [(i * 3.0, "198.51.100.8", "principal", False) for i in range(200)]
    got = detect_spray(evs)
    assert got == [], f"200 failures against one account is brute force, not spraying (only 1 user), got {got}"
__t("Brute force on one account is not a spray", t2)

def t3():
    evs = _spray("203.0.113.66", _NAMES[:12])
    evs.append((300.0, "203.0.113.66", "Meera", True))
    evs.append((310.0, "192.0.2.44", "Arjun", True))
    got = detect_spray(evs)
    assert got == [("203.0.113.66", 12, ["meera"])], (
        "a success from the spraying IP means that account's password was guessed: list it in lower case. "
        "Successes from other IPs do not belong to this IP. "
        f"Expected [('203.0.113.66', 12, ['meera'])], got {got}")
__t("Reports accounts the sprayer got into", t3)

def t4():
    evs = _spray("203.0.113.70", _NAMES[:12], gap=3600.0)
    got = detect_spray(evs)
    assert got == [], (
        "12 failures spread one hour apart never put 10 accounts inside a 600 s window, so this is not flagged "
        f"by this rule; got {got}")
    got = detect_spray(evs, window=12 * 3600)
    assert got == [("203.0.113.70", 12, [])], f"with a 12-hour window the same slow spray must be flagged, got {got}"
__t("Uses a sliding time window", t4)

def t5():
    import random
    evs = [(i * 10.0, "192.0.2.99", _NAMES[i // 3], False) for i in range(30)]  # each account tried 3 times in a row
    random.Random(4).shuffle(evs)
    got = detect_spray(evs)
    assert got == [], (
        "3 tries per account, one account after another: when the 10th account appears there are 28 failures "
        f"for 10 users (2.8 each), more than max_avg=2, so it looks like brute force on each account; got {got}")
    got = detect_spray(evs, max_avg=3.0)
    assert got == [("192.0.2.99", 10, [])], f"with max_avg=3.0 it qualifies. Events may arrive out of order; got {got}"
__t("Average failures per account must stay low (and input may be unsorted)", t5, True)

def t6():
    evs = _spray("203.0.113.66", _NAMES[:6] + [n.upper() for n in _NAMES[:6]])
    got = detect_spray(evs)
    assert got == [], f"'AARAV' and 'aarav' are the same account, so only 6 different accounts were tried; got {got}"
__t("Usernames are compared in lower case", t6, True)

def t7():
    evs = _spray("203.0.113.1", _NAMES[:20], gap=60.0)
    got = detect_spray(evs)
    assert got == [("203.0.113.1", 11, [])], (
        "one failure a minute: a 600 s window holds 11 failures (t-600 to t, both ends included), so the peak "
        f"is 11 accounts. Expected [('203.0.113.1', 11, [])], got {got}")
    evs2 = _spray("198.51.100.2", _NAMES[:20], gap=60.0)
    for i in range(0, 20000):
        evs2.append((i * 0.06, "192.0.2.5", _NAMES[i % 3], False))
    got = detect_spray(evs + evs2)
    assert [g[0] for g in got] == ["198.51.100.2", "203.0.113.1"], (
        f"two sprayers should be found among 20,000 noisy events from a third IP, got {[g[0] for g in got]}")
__t("Window edges and a large log", t7, True)
