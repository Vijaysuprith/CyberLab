__F, __S, __R, __P, __A, __U = 0x01, 0x02, 0x04, 0x08, 0x10, 0x20

def t1():
    cases = {__S: "syn", 0: "null", __F: "fin", __F | __P | __U: "xmas", __A: "ack", __F | __A: "maimon"}
    for flags, want in cases.items():
        got = classify_probe(flags)
        assert got == want, f"flags 0x{flags:02x} should be {want!r} (see the nmap scan table), got {got!r}"
__t("Names each of the six probe types", t1)

def t2():
    for flags in (__S | __A, __R, __R | __A, __P | __A, __S | __F, __F | __P):
        got = classify_probe(flags)
        assert got == "other", f"flags 0x{flags:02x} is normal traffic or not one of the six probes, expected 'other', got {got!r}"
__t("Normal traffic is 'other'", t2)

def t3():
    pk = [("203.0.113.50", "10.0.0.5", p, __F | __P | __U) for p in range(20, 35)]
    got = detect_scans(pk)
    assert got == {"203.0.113.50": "xmas"}, f"15 FIN+PSH+URG probes to different ports is an Xmas scan, got {got}"
__t("Spots an Xmas scan", t3)

def t4():
    got = classify_probe(__S | 0x40 | 0x80)
    assert got == "syn", f"SYN with ECE and CWR is an ordinary ECN-setup SYN (RFC 3168); ignore those two bits. got {got!r}"
__t("Ignores ECN bits on a SYN", t4, True)

def t5():
    pk = [("198.51.100.7", "10.0.0.9", 443, __S)] * 50
    got = detect_scans(pk)
    assert got == {}, f"50 SYNs to the same port are retries or a busy client, not a scan of 10 ports. got {got}"
__t("Repeated probes to one port are not a scan", t5, True)

def t6():
    pk = [("192.0.2.1", f"10.0.1.{h}", 22, __S) for h in range(1, 13)]
    pk += [("192.0.2.2", "10.0.0.5", p, __A) for p in range(1, 10)]
    got = detect_scans(pk)
    assert got == {"192.0.2.1": "syn"}, \
        f"12 hosts on port 22 is a sweep of 12 targets; 9 ACK probes is below min_ports=10. got {got}"
__t("Counts distinct (host, port) targets", t6, True)

def t7():
    pk = [("192.0.2.9", "10.0.0.5", p, __F) for p in range(100, 112)]
    pk += [("192.0.2.9", "10.0.0.5", p, 0) for p in range(200, 230)]
    pk += [("192.0.2.10", "10.0.0.6", p, __F | __A) for p in range(1, 6)]
    got = detect_scans(pk, min_ports=5)
    assert got == {"192.0.2.9": "null", "192.0.2.10": "maimon"}, \
        f"192.0.2.9 sent 30 NULL and 12 FIN probes: report the larger. got {got}"
__t("Picks the dominant scan type, custom min_ports", t7, True)

def t8():
    pk = [("192.0.2.77", "10.0.0.8", p, __S) for p in range(1, 11)]
    pk += [("192.0.2.77", "10.0.0.8", p, __A) for p in range(1, 11)]
    got = detect_scans(pk)
    assert got == {"192.0.2.77": "ack"}, f"10 ACK and 10 SYN targets tie, so break the tie alphabetically: 'ack'. got {got}"
__t("Ties are broken alphabetically", t8, True)
