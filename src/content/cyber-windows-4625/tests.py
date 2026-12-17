def _ev(ip, user="priya", sub="0xC000006A", lt=3, eid=4625, status="0xC000006D"):
    return {"EventID": eid, "TargetUserName": user, "LogonType": lt,
            "Status": status, "SubStatus": sub, "IpAddress": ip, "WorkstationName": "LAB-PC-07"}

def t1():
    evs = [_ev("203.0.113.50") for _ in range(6)]
    got = failed_logon_report(evs)
    assert got == [("203.0.113.50", 6, 6, 0)], (
        "six wrong-password failures (SubStatus 0xC000006A) from one IP should give "
        f"[('203.0.113.50', 6, 6, 0)], got {got}")
__t("Counts wrong-password failures from one IP", t1)

def t2():
    evs = [_ev("198.51.100.23", user=f"user{i}", sub="0xC0000064") for i in range(5)]
    evs += [_ev("198.51.100.23", user="admin") for _ in range(2)]
    got = failed_logon_report(evs)
    assert got == [("198.51.100.23", 7, 2, 5)], (
        "Status is 0xC000006D for both reasons; read SubStatus to tell a wrong password (0xC000006A) "
        f"from a user that does not exist (0xC0000064). Expected [('198.51.100.23', 7, 2, 5)], got {got}")
__t("Uses SubStatus to split the reasons", t2)

def t3():
    evs = [_ev("203.0.113.50") for _ in range(4)]
    got = failed_logon_report(evs)
    assert got == [], f"4 failures is below the default threshold of 5, so nothing should be reported, got {got}"
    got = failed_logon_report(evs, threshold=4)
    assert got == [("203.0.113.50", 4, 4, 0)], f"with threshold=4 the IP has exactly enough failures, got {got}"
__t("The threshold is inclusive", t3)

def t4():
    evs = [_ev("192.0.2.10") for _ in range(5)]                 # network logons
    evs += [_ev("192.0.2.10", lt=10) for _ in range(3)]         # Remote Desktop
    evs += [_ev("192.0.2.10", lt=2) for _ in range(9)]          # typed at the keyboard
    evs += [_ev("192.0.2.10", eid=4624, sub="0x0", status="0x0") for _ in range(9)]  # successes
    got = failed_logon_report(evs)
    assert got == [("192.0.2.10", 8, 8, 0)], (
        "only event 4625 with LogonType 3 or 10 counts: LogonType 2 is someone at the keyboard and 4624 is "
        f"a successful logon. Expected [('192.0.2.10', 8, 8, 0)], got {got}")
__t("Only remote logon types and only event 4625", t4)

def t5():
    evs = [_ev("-", lt=3) for _ in range(10)] + [_ev("", lt=3) for _ in range(10)]
    evs += [_ev("203.0.113.9", sub="0xc000006a") for _ in range(5)]
    got = failed_logon_report(evs)
    assert got == [("203.0.113.9", 5, 5, 0)], (
        "events with IpAddress '-' or empty have no source to block, so skip them; and status codes may be "
        f"written in lower case. Expected [('203.0.113.9', 5, 5, 0)], got {got}")
__t("Skips '-' addresses and reads codes in any case", t5, True)

def t6():
    evs = [_ev("203.0.113.77") for _ in range(5)]
    evs += [_ev("198.51.100.4", sub="0xC0000234") for _ in range(9)]  # locked out
    evs += [_ev("192.0.2.200") for _ in range(9)]
    evs += [_ev("203.0.113.5") for _ in range(5)]
    got = failed_logon_report(evs)
    want = [("192.0.2.200", 9, 9, 0), ("198.51.100.4", 9, 0, 0), ("203.0.113.5", 5, 5, 0), ("203.0.113.77", 5, 5, 0)]
    assert got == want, (
        "sort by total, largest first, then by ip; other SubStatus codes (0xC0000234 is a locked account) count "
        f"in the total only. Expected {want}, got {got}")
__t("Sorted by total, then IP; other codes count in the total", t6, True)
