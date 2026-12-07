def _flat(batches):
    return [ip for b in batches for ip in b]

def _raises(cidr, why, **kw):
    try:
        plan_sweep(cidr, **kw)
    except ValueError:
        return
    raise AssertionError(f"plan_sweep({cidr!r}) should raise ValueError: {why}")

def t1():
    got = plan_sweep("192.168.56.0/29")
    want = [["192.168.56.1", "192.168.56.2", "192.168.56.3", "192.168.56.4", "192.168.56.5", "192.168.56.6"]]
    assert got == want, f"a /29 has 6 usable hosts: .0 is the network address and .7 the broadcast. Got {got}"
__t("Small lab subnet, network and broadcast skipped", t1)

def t2():
    got = _flat(plan_sweep("10.10.0.0/28", batch_size=5))
    assert got[:3] == ["10.10.0.1", "10.10.0.2", "10.10.0.3"] and got[8:10] == ["10.10.0.9", "10.10.0.10"], \
        f"keep numeric order (.9 before .10), not alphabetical. Got {got}"
__t("Numeric order, not string order", t2)

def t3():
    _raises("8.8.8.0/24", "public addresses are someone else's network, never a lab target.")
    _raises("172.32.0.0/24", "172.16.0.0/12 ends at 172.31.255.255, so 172.32.x.x is public.")
__t("Refuses ranges outside RFC 1918", t3)

def t4():
    got = plan_sweep("10.10.0.0/24", exclude=["10.10.0.1", "10.10.0.240/28"], batch_size=64)
    flat = _flat(got)
    assert "10.10.0.1" not in flat and "10.10.0.240" not in flat and len(flat) == 254 - 1 - 15, \
        f"skip the gateway and the whole 10.10.0.240/28 block (.240-.255; in this /24 that is 15 usable hosts, .240-.254). Got {len(flat)} hosts"
    assert [len(b) for b in got] == [64, 64, 64, 46], f"batches of 64 with the remainder last, got {[len(b) for b in got]}"
__t("Exclusions and batching", t4, True)

def t5():
    _raises("10.0.0.0/8", "16.7 million addresses is not a lab sweep; max_hosts is 1024.")
    got = plan_sweep("10.10.0.0/22", batch_size=2000)
    assert len(got) == 1 and len(got[0]) == 1022, f"a /22 is exactly 1024 addresses, so it is allowed. Got {[len(b) for b in got]}"
__t("Refuses oversized ranges, allows exactly max_hosts", t5, True)

def t6():
    got = plan_sweep("192.168.56.77/30")
    assert got == [["192.168.56.77", "192.168.56.78"]], \
        f"'192.168.56.77/30' has host bits set; treat it as 192.168.56.76/30 like nmap does. Got {got}"
__t("Accepts a CIDR written with host bits set", t6, True)

def t7():
    assert plan_sweep("10.10.0.5/32") == [["10.10.0.5"]], "a /32 is a single host"
    assert plan_sweep("10.10.0.4/31") == [["10.10.0.4", "10.10.0.5"]], "a /31 point-to-point link has two hosts (RFC 3021)"
    assert plan_sweep("10.10.0.4/31", exclude=["10.10.0.4", "10.10.0.5"]) == [], "everything excluded means no batches"
__t("Tiny networks and everything excluded", t7, True)
