import random as _rnd

_WEB = "10.0.0.1:80"

def _handshakes(server, n, start, gap, base_port=40000, prefix="172.16.5."):
    """n normal clients: SYN, SYN-ACK, ACK, each connection 0.002 s apart."""
    out = []
    for i in range(n):
        t = start + i * gap
        client = f"{prefix}{10 + i % 200}:{base_port + i}"
        out.append((t, client, server, "S"))
        out.append((t + 0.001, server, client, "SA"))
        out.append((t + 0.002, client, server, "A"))
    return out

def _flood(server, n, start, gap, seed=7):
    """n SYNs from random (spoofed) sources that never send the final ACK."""
    r = _rnd.Random(seed)
    out = []
    for i in range(n):
        client = f"198.51.100.{r.randint(1, 254)}:{r.randint(1024, 65535)}"
        out.append((start + i * gap, client, server, "S"))
        out.append((start + i * gap + 0.001, server, client, "SA"))
    return out

def _run(pkts, **kw):
    return detect_syn_flood(sorted(pkts, key=lambda p: p[0]), **kw)

def t1():
    got = _run(_handshakes(_WEB, 300, 0.0, 0.01))
    assert got == [], f"300 completed handshakes in 3 s are a busy server, not an attack; each closes after its ACK. Got {got}"
__t("Busy server with completed handshakes is not flagged", t1)

def t2():
    pkts = _handshakes(_WEB, 100, 0.0, 0.02) + _flood(_WEB, 80, 0.5, 0.01)
    got = _run(pkts)
    assert got == [_WEB], f"80 SYNs in 0.8 s that never complete should fill the backlog past 50, got {got}"
__t("Flags a burst of SYNs that never complete", t2)

def t3():
    got = _run(_flood(_WEB, 60, 0.0, 0.2))
    assert got == [], ("60 half-open SYNs spread over 12 s with timeout=5 never have more than 25 open at once; "
                       f"older entries time out. Got {got}")
__t("Old half-open entries time out", t3, True)

def t4():
    pkts = []
    for i in range(40):
        client = f"203.0.113.9:{50000 + i}"
        for k in range(3):  # client retransmits its SYN three times
            pkts.append((i * 0.01 + k * 0.001, client, _WEB, "S"))
    got = _run(pkts)
    assert got == [], f"40 connections each retransmitting a SYN are still 40 half-open slots, below 50. Got {got}"
__t("Retransmitted SYNs count once", t4, True)

def t5():
    pkts = []
    for i in range(70):
        client = f"192.0.2.44:{30000 + i}"
        pkts.append((i * 0.01, client, _WEB, "S"))
        pkts.append((i * 0.01 + 0.004, client, _WEB, "R"))
    got = _run(pkts)
    assert got == [], f"a client RST closes its half-open entry, so the count never grows. Got {got}"
__t("RST from the client closes the attempt", t5, True)

def t6():
    db = "10.0.0.2:5432"
    mail = "10.0.0.3:25"
    pkts = _handshakes(db, 200, 0.0, 0.005) + _flood(mail, 120, 1.0, 0.005, seed=3) + _flood(_WEB, 90, 2.0, 0.01, seed=4)
    got = _run(pkts)
    assert got == ["10.0.0.1:80", "10.0.0.3:25"], f"expected the two flooded servers sorted, got {got}"
__t("Several servers, only flooded ones returned sorted", t6, True)

def t7():
    got = _run(_flood(_WEB, 10, 0.0, 0.01), threshold=10, timeout=1.0)
    assert got == [_WEB], f"exactly threshold half-open connections should be flagged, got {got}"
    got = _run(_flood(_WEB, 9, 0.0, 0.01), threshold=10, timeout=1.0)
    assert got == [], f"one below the threshold should not be flagged, got {got}"
__t("Exactly the threshold counts, custom parameters", t7, True)

def t8():
    pkts = _handshakes(_WEB, 6000, 0.0, 0.001) + _flood("10.0.0.9:443", 3000, 2.0, 0.001, seed=11)
    got = _run(pkts, threshold=500)
    assert got == ["10.0.0.9:443"], f"large capture: expected only 10.0.0.9:443, got {got}"
__t("Handles 25,000 packets quickly", t8, True)
