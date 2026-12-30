import random

def _a(i, t, rule="Brute force", host="lab-pc-07", user="riya", sev="medium"):
    return {"id": i, "time": t, "rule": rule, "host": host, "user": user, "severity": sev}

def t1():
    got = dedup_alerts([_a(1, 0), _a(2, 60), _a(3, 120)])
    want = [{"key": ("Brute force", "lab-pc-07", "riya"), "first": 0, "last": 120, "count": 3,
             "ids": [1, 2, 3], "severity": "medium"}]
    assert got == want, f"three alerts with one key a minute apart are one incident. Expected {want}, got {got}"
__t("Repeats become one incident", t1)

def t2():
    got = dedup_alerts([_a(1, 0), _a(2, 900), _a(3, 1801)])
    assert [g["ids"] for g in got] == [[1, 2], [3]], (
        "the window is measured from the incident's LAST alert: 900 s later still joins (inclusive), 901 s later "
        f"starts a new incident. Expected ids [[1, 2], [3]], got {[g['ids'] for g in got]}")
__t("The window is inclusive and chains from the last alert", t2)

def t3():
    alerts = [_a(1, 0, host="LAB-PC-07.campus.example", user="Riya"), _a(2, 30, host="lab-pc-07", user="riya "),
              _a(3, 40, host="lab-pc-08"), _a(4, 50, rule="Malware"), _a(5, 60, user=None), _a(6, 70, user="")]
    got = [(g["key"], g["ids"]) for g in dedup_alerts(alerts)]
    want = [(("Brute force", "lab-pc-07", "riya"), [1, 2]), (("Brute force", "lab-pc-08", "riya"), [3]),
            (("Malware", "lab-pc-07", "riya"), [4]), (("Brute force", "lab-pc-07", ""), [5, 6])]
    assert got == want, (
        "hosts lose case and their domain part, users lose case and spaces, a missing user is ''. A different "
        f"rule or host is a different incident. Expected {want}, got {got}")
__t("Keys are normalised", t3)

def t4():
    alerts = [_a(5, 300, sev="High"), _a(2, 0, sev="low"), _a(9, 300, sev="CRITICAL"), _a(7, 100, sev="medium")]
    got = dedup_alerts(alerts)
    assert len(got) == 1 and got[0]["ids"] == [2, 7, 5, 9] and got[0]["severity"] == "critical", (
        "alerts arrive out of order: sort by time then id, and keep the highest severity (low < medium < high < "
        f"critical), written in lower case. Expected ids [2, 7, 5, 9] and 'critical', got {got}")
__t("Unsorted input and highest severity", t4)

def t5():
    alerts = [_a(i, i * 600) for i in range(1, 15)]   # one alert every 10 minutes for 2h20m
    got = dedup_alerts(alerts)
    spans = [(g["first"], g["last"], g["count"]) for g in got]
    want = [(600, 4200, 7), (4800, 8400, 7)]
    assert spans == want, (
        "a noisy rule that fires every 10 minutes would chain forever; max_span=3600 closes an incident one hour "
        f"after its first alert so the analyst sees it again. Expected {want}, got {spans}")
__t("max_span stops endless chains", t5, True)

def t6():
    rng = random.Random(4)
    alerts = []
    for i in range(20000):
        alerts.append(_a(i, rng.randint(0, 86400), rule=rng.choice(["Brute force", "Malware", "Port scan"]),
                         host=f"LAB-PC-{rng.randint(1, 30):02d}.campus.example", user=rng.choice(["riya", "aarav", None]),
                         sev=rng.choice(["low", "medium", "high", "critical"])))
    got = dedup_alerts(alerts)
    assert sum(g["count"] for g in got) == 20000, "every alert must land in exactly one incident"
    assert len(got) < 20000 and len(got) > 270, f"20,000 alerts over 270 keys should collapse a lot; got {len(got)}"
    ids = sorted(i for g in got for i in g["ids"])
    assert ids == list(range(20000)), "no alert may be lost or counted twice"
    firsts = [(g["first"], g["key"]) for g in got]
    assert firsts == sorted(firsts), "incidents are sorted by first time, then key"
    for g in got:
        assert g["last"] - g["first"] <= 3600, f"no incident may span more than max_span; got {g['first']}..{g['last']}"
__t("20,000 alerts collapse safely", t6, True)
