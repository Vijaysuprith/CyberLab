import math as _m

def _close(a, b):
    return _m.isclose(a, b, rel_tol=1e-9, abs_tol=1e-12)

def t1():
    got = availability(("series", [0.9995, 0.9995]))
    assert _close(got, 0.99900025), (
        "in series every part must be up, so multiply: 0.9995 * 0.9995 = 0.99900025 (about 99.9%). "
        f"Got {got}")
    got = availability(0.999)
    assert _close(got, 0.999), f"a bare number is one component, so its availability is itself, got {got}"
__t("Series components multiply", t1)

def t2():
    got = availability(("parallel", [0.997, 0.997]))
    assert _close(got, 0.999991), (
        "two redundant copies are down only when both are down: 1 - (0.003 * 0.003) = 0.999991. "
        f"Multiplying would give 0.994009, as if the spare made things worse. Got {got}")
__t("Redundant copies in parallel", t2)

def t3():
    system = ("series", [0.9999, ("parallel", [0.995, 0.995]), ("parallel", [0.999, 0.999])])
    want = 0.9999 * (1 - 0.005 ** 2) * (1 - 0.001 ** 2)
    got = availability(system)
    assert _close(got, want), (
        "evaluate the nested groups first, then combine: load balancer 0.9999 in series with two web servers in "
        f"parallel and two database replicas in parallel. Expected {want:.10f}, got {got}")
__t("Nested series and parallel groups", t3)

def t4():
    for a, want in ((0.999, 43.2), (0.9995, 21.6), (0.9999, 4.32), (0.99, 432.0)):
        got = downtime_minutes(a)
        assert _close(got, want), (
            f"a 30-day month has 30 * 24 * 60 = 43,200 minutes; at {a} the allowed downtime is "
            f"(1 - {a}) * 43200 = {want} minutes, got {got}")
    got = downtime_minutes(0.999, days=365)
    assert _close(got, 525.6), f"over 365 days 99.9% allows 525.6 minutes (about 8.8 hours), got {got}"
__t("Allowed downtime per month in minutes", t4)

def t5():
    got = availability(("parallel", [0.0, 0.0]))
    assert _close(got, 0.0), f"two copies that are always down give 0, got {got}"
    got = availability(("parallel", [0.5, 1.0]))
    assert _close(got, 1.0), f"one copy that never fails keeps the group up all the time, got {got}"
    got = availability(("series", [0.99]))
    assert _close(got, 0.99), f"a group with one child is just that child, got {got}"
    got = availability(("parallel", [0.99, 0.99, 0.99]))
    assert _close(got, 0.999999), f"three copies at 99%: 1 - 0.01^3 = 0.999999, got {got}"
__t("Edge cases: 0, 1, one child, three copies", t5, True)

def t6():
    for bad in (1.5, -0.1, ("mirror", [0.9]), ("series", [])):
        try:
            availability(bad)
        except ValueError:
            continue
        assert False, f"{bad!r} should raise ValueError (out of range, unknown kind or empty group)"
    try:
        availability(("series", [0.99, ("parallel", [0.9, 2.0])]))
    except ValueError:
        pass
    else:
        assert False, "a bad value deep inside a nested group must raise ValueError too"
__t("Rejects impossible inputs", t6, True)

def t7():
    node = 0.999
    want = 0.999
    for depth in range(200):
        if depth % 2 == 0:
            node = ("parallel", [node, 0.9])
            want = 1 - (1 - want) * 0.1
        else:
            node = ("series", [node, 0.99999])
            want = want * 0.99999
    got = availability(node)
    assert _close(got, want), f"a 200-level nested system should give {want!r}, got {got!r}"
    wide = ("series", [0.99999] * 5000)
    assert _close(availability(wide), 0.99999 ** 5000), "5,000 components in series multiply to 0.99999 ** 5000"
__t("Deep nesting and wide groups", t7, True)
