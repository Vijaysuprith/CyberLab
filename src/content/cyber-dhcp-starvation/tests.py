import random as _rnd

def _mac(r):
    return ":".join(f"{r.randint(0, 255):02x}" for _ in range(6))

def _normal(port, mac, start):
    """One ordinary client: DISCOVER, OFFER, REQUEST, ACK."""
    return [(start, port, "DHCPDISCOVER", mac), (start + 0.2, port, "DHCPOFFER", mac),
            (start + 0.3, port, "DHCPREQUEST", mac), (start + 0.4, port, "DHCPACK", mac)]

def _storm(port, n, start, gap, seed=1):
    r = _rnd.Random(seed)
    return [(start + i * gap, port, "DHCPDISCOVER", _mac(r)) for i in range(n)]

def t1():
    ev = _normal("Gi1/0/3", "3c:22:fb:10:aa:01", 1) + _normal("Gi1/0/4", "3c:22:fb:10:aa:02", 2)
    ev += _storm("Gi1/0/17", 200, 5, 0.1)
    got = find_starvation(sorted(ev))
    assert got == ["Gi1/0/17"], f"200 new MACs in 20 s on one port is a starvation tool, got {got}"
__t("Flags a port flooding DISCOVERs from random MACs", t1)

def t2():
    ev = [(i * 2.0, "Gi1/0/8", "DHCPDISCOVER", "a4:5e:60:c1:22:9f") for i in range(25)]
    got = find_starvation(ev)
    assert got == [], f"one laptop retrying DISCOVER 25 times is a single client (count distinct MACs), got {got}"
__t("A retrying laptop is one client, not twenty-five", t2)

def t3():
    r = _rnd.Random(5)
    ev = [(i * 1.0, "Gi1/0/9", "DHCPREQUEST", _mac(r)) for i in range(40)]
    got = find_starvation(ev)
    assert got == [], f"only DHCPDISCOVER counts, got {got}"
__t("Only DHCPDISCOVER messages count", t3, True)

def t4():
    ev = []
    for minute in range(6):
        ev += _storm("Gi1/0/21", 12, minute * 60 + 1, 4, seed=minute)
    got = find_starvation(ev)
    assert got == [], f"12 new clients a minute is a busy lab at 9 AM, never 20 in one bucket. Got {got}"
__t("A steady trickle of new clients is fine", t4, True)

def t5():
    ev = [(10 + i, "Gi1/0/5", "DHCPDISCOVER", m) for i, m in enumerate(
        ["AA:BB:CC:00:00:01", "aa:bb:cc:00:00:01", "aa-bb-cc-00-00-01", "AA-BB-CC-00-00-02", "aa:bb:cc:00:00:02"])]
    got = find_starvation(ev, threshold=3)
    assert got == [], f"the same MAC written in different case or with dashes is one client (only 2 here), got {got}"
__t("Normalises MAC case and dashes", t5, True)

def t6():
    ev = _storm("Gi2/0/1", 5, 0, 1, seed=9)
    got = find_starvation(ev, threshold=5, window=10)
    assert got == ["Gi2/0/1"], f"exactly threshold distinct MACs in one bucket should be flagged, got {got}"
    got = find_starvation(_storm("Gi2/0/1", 4, 0, 1, seed=9), threshold=5, window=10)
    assert got == [], f"one below threshold should not be flagged, got {got}"
__t("Exactly the threshold counts, custom parameters", t6, True)

def t7():
    ev = _storm("Gi1/0/30", 50, 0, 0.5, seed=2) + _storm("Gi1/0/2", 30, 100, 1, seed=3)
    ev += _storm("Gi1/0/11", 10, 0, 1, seed=4)
    got = find_starvation(sorted(ev))
    assert got == ["Gi1/0/2", "Gi1/0/30"], f"expected both flooding ports, sorted, got {got}"
__t("Several attacking ports returned sorted", t7, True)
