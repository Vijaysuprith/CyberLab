# Invented sizes and prices (rupees per hour), for practice only.
SIZES = [
    {"name": "gp.small", "vcpu": 2, "price": 3.00},
    {"name": "gp.medium", "vcpu": 4, "price": 6.00},
    {"name": "gp.large", "vcpu": 8, "price": 12.00},
    {"name": "gp.xlarge", "vcpu": 16, "price": 24.00},
    {"name": "cpu.large", "vcpu": 8, "price": 10.50},
    {"name": "cpu.xlarge", "vcpu": 16, "price": 21.00},
]

def _flat(level, n=100):
    return [level] * n

def t1():
    fleet = [
        {"name": "quiz-db", "size": "gp.medium", "cpu": _flat(90.0)},
        {"name": "fest-api", "size": "gp.xlarge", "cpu": _flat(30.0)},
    ]
    got = recommend(fleet, SIZES)
    want = [("fest-api", "gp.xlarge", "cpu.large", 9855.0), ("quiz-db", "gp.medium", "cpu.large", -3285.0)]
    assert got == want, (
        "fest-api needs 16 * 0.30 * 1.2 = 5.76 vCPUs, so the cheapest 8-vCPU size (cpu.large, Rs 10.50/h) saves "
        "(24 - 10.50) * 730 = 9,855 a month. quiz-db needs 4 * 0.90 * 1.2 = 4.32 vCPUs, more than 4, so it must "
        f"GROW (a negative saving). Sorted by saving. Expected {want}, got {got}")
__t("Shrinks the idle server and grows the busy one", t1)

def t2():
    cpu = [10.0] * 90 + [40.0] * 10           # quiet most of the day, busy during the 6 p.m. pass drop
    fleet = [{"name": "pass-site", "size": "gp.xlarge", "cpu": cpu}]
    got = recommend(fleet, SIZES)
    assert got[0][2] == "cpu.large", (
        "the mean is only 13%, which would suggest a 4-vCPU size, but the 95th percentile is 40%: "
        "16 * 0.40 * 1.2 = 7.68 vCPUs, so the cheapest 8-vCPU size (cpu.large). Sizing on the mean would "
        f"leave the 6 p.m. peak short of CPU. Got {got}")
__t("Uses the 95th percentile, not the mean", t2)

def t3():
    vals = [float(v) for v in range(1, 21)]
    assert percentile(vals, 95) == 19.0, f"nearest rank: ceil(0.95 * 20) = 19, so the 19th smallest value, got {percentile(vals, 95)}"
    assert percentile(vals, 50) == 10.0, f"ceil(0.50 * 20) = 10, got {percentile(vals, 50)}"
    assert percentile(vals, 100) == 20.0 and percentile([42.0], 95) == 42.0
    assert percentile(list(reversed(vals)), 95) == 19.0, "sort the values first"
__t("Nearest-rank percentile", t3)

def t4():
    fleet = [{"name": "ml-notebook", "size": "gp.xlarge", "cpu": _flat(40.0)}]
    got = recommend(fleet, SIZES, headroom=0.0)
    assert got[0][2] == "cpu.large", f"without headroom 16 * 0.40 = 6.4 vCPUs fit in 8, got {got}"
    got = recommend(fleet, SIZES, headroom=0.3)
    assert got[0][2] == "cpu.xlarge", f"with 30% headroom 16 * 0.40 * 1.3 = 8.32 vCPUs need a 16-vCPU size, got {got}"
    got = recommend(fleet, SIZES, hours=24)
    assert got[0][3] == round((24 - 10.50) * 24, 2), f"use the hours argument for the saving, got {got}"
__t("Headroom and hours arguments", t4)

def t5():
    fleet = [
        {"name": "agent-gap", "size": "gp.large", "cpu": [None, 20.0, None, 20.0]},
        {"name": "new-box", "size": "gp.small", "cpu": []},
        {"name": "dead-agent", "size": "gp.medium", "cpu": [None, None]},
    ]
    got = recommend(fleet, SIZES)
    want = [("agent-gap", "gp.large", "gp.small", 6570.0), ("dead-agent", "gp.medium", "gp.medium", 0.0),
            ("new-box", "gp.small", "gp.small", 0.0)]
    assert got == want, (
        "skip None readings (agent-gap needs 8 * 0.20 * 1.2 = 1.92 vCPUs -> gp.small); with no readings at all, "
        f"keep the current size and save 0. Ties sorted by name. Expected {want}, got {got}")
__t("Missing readings", t5, True)

def t6():
    sizes = SIZES + [{"name": "aa.large", "vcpu": 8, "price": 10.50}, {"name": "big.flat", "vcpu": 8, "price": 10.50}]
    fleet = [{"name": "render", "size": "gp.xlarge", "cpu": _flat(100.0)},
             {"name": "tie", "size": "gp.xlarge", "cpu": _flat(30.0)}]
    got = dict((r[0], r[2]) for r in recommend(fleet, sizes))
    assert got["render"] == "cpu.xlarge", (
        "16 * 1.0 * 1.2 = 19.2 vCPUs is more than any size: recommend the biggest (16 vCPUs), the cheaper of the "
        f"two, got {got['render']}")
    assert got["tie"] == "aa.large", f"three 8-vCPU sizes cost Rs 10.50; break the tie by name, got {got['tie']}"
__t("Nothing big enough, and price ties", t6, True)

def t7():
    import random
    rng = random.Random(14)
    fleet = []
    for i in range(150):
        base = rng.choice([5, 15, 35, 60])
        fleet.append({"name": f"srv{i:03d}", "size": rng.choice(["gp.large", "gp.xlarge"]),
                      "cpu": [min(100.0, base + rng.random() * 10) for _ in range(2016)]})
    got = recommend(fleet, SIZES)
    assert len(got) == 150 and all(got[i][3] >= got[i + 1][3] for i in range(149)), "one row per server, sorted by saving"
    total = round(sum(r[3] for r in got), 2)
    assert total > 0, f"a mostly idle fleet should save money overall, got {total}"
__t("A fleet of 150 servers with two weeks of 10-minute readings", t7, True)
