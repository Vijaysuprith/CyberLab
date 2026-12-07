def _probes(ttl, ip, icmp_type, rtts):
    return [(ttl, ip, icmp_type, r) for r in rtts]

def t1():
    rep = (_probes(1, "192.168.1.1", 11, [1.9, 1.2, 1.5]) + _probes(2, "10.20.0.1", 11, [6.1, 5.4, 5.9])
           + _probes(3, "203.0.113.9", 3, [14.0, 13.2, 13.8]))
    got = rebuild_path(rep[::-1])
    want = [(1, "192.168.1.1", 1.2), (2, "10.20.0.1", 5.4), (3, "203.0.113.9", 13.2)]
    assert got == want, f"one entry per TTL with the fastest RTT, ending at the destination's port-unreachable. Got {got}"
__t("Three hops, three probes each", t1)

def t2():
    rep = (_probes(1, "192.168.1.1", 11, [1.0, 1.1, 1.2]) + _probes(3, "10.30.0.1", 11, [9.0, 9.5, 9.1])
           + _probes(4, "198.51.100.7", 0, [20.5, 20.1, 20.9]))
    got = rebuild_path(rep)
    want = [(1, "192.168.1.1", 1.0), (2, "*", None), (3, "10.30.0.1", 9.0), (4, "198.51.100.7", 20.1)]
    assert got == want, f"a router that drops its Time Exceeded replies shows as (2, '*', None). Got {got}"
__t("A silent router becomes a star", t2)

def t3():
    rep = (_probes(1, "192.168.1.1", 11, [1.0]) + _probes(2, "198.51.100.7", 3, [8.0])
           + _probes(3, "198.51.100.7", 3, [8.1]) + _probes(4, "198.51.100.7", 3, [8.3]))
    got = rebuild_path(rep)
    want = [(1, "192.168.1.1", 1.0), (2, "198.51.100.7", 8.0)]
    assert got == want, ("traceroute sends probes for later TTLs before earlier answers arrive; the path ends at the "
                         f"smallest TTL the destination answered. Got {got}")
__t("Stops at the first TTL the destination answered", t3, True)

def t4():
    rep = (_probes(1, "192.168.1.1", 11, [1.0, 1.0, 1.0]) + _probes(2, "10.0.0.1", 11, [5.0, 5.2])
           + _probes(2, "10.0.0.2", 11, [4.1]) + _probes(3, "203.0.113.9", 3, [12.0]))
    got = rebuild_path(rep)
    assert got[1] == (2, "10.0.0.1", 5.0), \
        f"two load-balanced routers answered TTL 2; report the one with most replies (10.0.0.1, 2 of 3). Got {got[1]}"
__t("Load-balanced hop: majority router wins", t4, True)

def t5():
    rep = (_probes(1, "192.168.1.1", 11, [1.0]) + _probes(2, "10.0.0.9", 11, [6.0])
           + _probes(2, "10.0.0.8", 11, [4.0]) + _probes(3, "203.0.113.9", 0, [9.0]))
    got = rebuild_path(rep)
    assert got[1] == (2, "10.0.0.8", 4.0), f"tie on reply count: pick the router with the lower RTT. Got {got[1]}"
__t("Tie between routers broken by RTT", t5, True)

def t6():
    rep = (_probes(1, "192.168.1.1", 11, [1.0]) + _probes(2, "10.0.0.1", 11, [3.0])
           + _probes(3, "10.9.9.9", 5, [3.5]) + _probes(5, "10.0.5.1", 11, [7.0]))
    got = rebuild_path(rep)
    want = [(1, "192.168.1.1", 1.0), (2, "10.0.0.1", 3.0), (3, "*", None), (4, "*", None), (5, "10.0.5.1", 7.0)]
    assert got == want, ("no destination reply: go up to the highest TTL that answered; ICMP type 5 (redirect) is "
                         f"not a traceroute reply. Got {got}")
__t("Unfinished trace and unrelated ICMP types", t6, True)

def t7():
    got = rebuild_path([])
    assert got == [], f"no replies at all means an empty path, got {got}"
__t("Empty capture", t7, True)
