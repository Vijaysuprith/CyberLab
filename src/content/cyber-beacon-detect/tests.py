import random as _rnd

_PC = "10.20.4.17"
_C2 = "cdn-update.example.net"

def _beacon(src, dst, period, n, start=0.0, jitter=0.0, seed=1, per_checkin=1, miss=()):
    """A beacon that sleeps `period` seconds minus up to `jitter` (a fraction), like sleep 300 20."""
    r = _rnd.Random(seed)
    out, t = [], start
    for i in range(n):
        if i not in miss:
            for k in range(per_checkin):
                out.append((round(t + k * 0.3, 3), src, dst))
        t += period * (1 - r.uniform(0, jitter))
    return out

def _human(src, dst, n, seed=2, start=0.0):
    """A person browsing: gaps from a few seconds to many minutes."""
    r = _rnd.Random(seed)
    out, t = [], start
    for _ in range(n):
        out.append((round(t, 3), src, dst))
        t += r.expovariate(1 / 240) + 1
    return out

def t1():
    got = detect_beacons(_beacon(_PC, _C2, 60, 30))
    assert got == [(_PC, _C2, 60)], f"30 check-ins exactly 60 s apart are a textbook beacon, expected [({_PC!r}, {_C2!r}, 60)], got {got}"
__t("Flags a perfectly regular 60-second beacon", t1)

def t2():
    got = detect_beacons(_human(_PC, "mail.college.example", 40))
    assert got == [], f"irregular gaps from a person reading mail are not a beacon, got {got}"
__t("A person browsing is not flagged", t2)

def t3():
    got = detect_beacons(_beacon(_PC, _C2, 300, 25, jitter=0.2, seed=5))
    assert len(got) == 1 and got[0][:2] == (_PC, _C2), (
        "sleep 300 with 20% jitter gives gaps between 240 and 300 s; still a beacon. "
        f"Use the median gap and a tolerance, got {got}")
    assert 255 <= got[0][2] <= 285, f"period should be the median gap (about 270 s), got {got[0][2]}"
__t("Survives 20% jitter", t3)

def t4():
    pkts = _beacon(_PC, _C2, 120, 30, seed=3)
    _rnd.Random(9).shuffle(pkts)
    got = detect_beacons(pkts)
    assert got == [(_PC, _C2, 120)], f"log lines can arrive out of order (several sensors); sort times per pair first. Got {got}"
__t("Input out of time order", t4, True)

def t5():
    pkts = _beacon(_PC, _C2, 90, 30, per_checkin=3, miss=(7, 19), seed=4)
    got = detect_beacons(pkts)
    assert got == [(_PC, _C2, 90)], (
        "each check-in opens 3 connections 0.3 s apart (merge them with `burst`), and two check-ins "
        f"were missed (a 180 s gap). Still a 90 s beacon. Got {got}")
__t("Bursts of connections and missed check-ins", t5, True)

def t6():
    pkts = _beacon(_PC, _C2, 60, 5)
    assert detect_beacons(pkts) == [], "5 events are below min_events=6: too little evidence"
    pkts = _beacon(_PC, "ntp.local", 4, 40)
    assert detect_beacons(pkts) == [], "a 4 s period is below min_period=10 (chatty protocols, keep-alives)"
    assert detect_beacons([]) == []
__t("Too few events, too fast, or empty input", t6, True)

def t7():
    pkts = []
    for h in range(300):
        src = f"10.20.{h // 100}.{h % 100 + 1}"
        pkts += _human(src, "portal.college.example", 30, seed=h)
    pkts += _beacon("10.20.2.77", _C2, 600, 40, jitter=0.1, seed=8, start=5000)
    pkts += _beacon("10.20.0.9", "telemetry.badcdn.example", 45, 200, seed=9)
    pkts.sort()
    got = detect_beacons(pkts)
    pairs = [g[:2] for g in got]
    assert pairs == [("10.20.0.9", "telemetry.badcdn.example"), ("10.20.2.77", _C2)], (
        f"among 300 browsing hosts only the two beacons should be found, sorted. Got {got}")
__t("Finds two beacons among 9,000+ normal connections", t7, True)
