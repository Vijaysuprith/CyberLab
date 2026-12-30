# Invented prices (rupees), for practice only: per GB-month, per GB read, and a flat fee per move.
TIERS = [
    {"name": "hot", "price": 2.00, "min_months": 0, "retrieval": 0.00, "transition": 0.00},
    {"name": "cool", "price": 1.10, "min_months": 1, "retrieval": 0.80, "transition": 0.50},
    {"name": "cold", "price": 0.40, "min_months": 3, "retrieval": 2.50, "transition": 1.00},
    {"name": "archive", "price": 0.10, "min_months": 6, "retrieval": 6.00, "transition": 2.00},
]

def _plan_cost(size, months, reads, tiers, plan):
    """Check a plan is legal and return what it really costs."""
    idx = {t["name"]: i for i, t in enumerate(tiers)}
    assert plan and plan[0][0] == 0, f"a plan starts at month 0, got {plan}"
    for (a, ta), (b, tb) in zip(plan, plan[1:]):
        assert a < b, f"months must increase, got {plan}"
        assert idx[ta] < idx[tb], f"objects only move to colder tiers, got {ta} -> {tb}"
    assert plan[-1][0] < months, f"the last stay must start before month {months}, got {plan}"
    total = 0.0
    bounds = [p[0] for p in plan] + [months]
    for k, (start, name) in enumerate(plan):
        t = tiers[idx[name]]
        end = bounds[k + 1]
        total += size * t["price"] * max(end - start, t["min_months"])
        total += size * t["retrieval"] * sum(1 for r in reads if start <= r < end)
        if k > 0:
            total += t["transition"]
    return round(total, 2)

def _brute(size, months, reads, tiers):
    best = None
    def go(start, t, acc):
        nonlocal best
        for end in range(start + 1, months + 1):
            tier = tiers[t]
            c = acc + size * tier["price"] * max(end - start, tier["min_months"]) + size * tier["retrieval"] * sum(1 for r in reads if start <= r < end)
            if end == months:
                best = c if best is None else min(best, c)
            else:
                for u in range(t + 1, len(tiers)):
                    go(end, u, c + tiers[u]["transition"])
    for t in range(len(tiers)):
        go(0, t, 0.0)
    return round(best, 2)

def t1():
    reads = [0, 0, 0, 1, 1]
    cost, plan = cheapest_plan(100, 12, reads, TIERS)
    assert cost == 502.0 and plan == [(0, "hot"), (2, "archive")], (
        "fest photos are read 5 times in the first two months, then never: keep them hot for 2 months "
        "(100 GB * Rs 2 * 2 = 400), then archive for 10 months (100 * 0.10 * 10 = 100) plus the Rs 2 move. "
        f"Expected (502.0, [(0, 'hot'), (2, 'archive')]), got {(cost, plan)}")
__t("Hot while it is popular, archive after", t1)

def t2():
    cost, plan = cheapest_plan(100, 2, [1], TIERS)
    assert cost == 300.0 and plan == [(0, "cool")], (
        "for 2 months with one read: hot 400; cool 220 + 80 = 300; cold is BILLED for its 3-month minimum, "
        "120 + 250 = 370; archive for its 6-month minimum, 60 + 600 = 660. Expected (300.0, [(0, 'cool')]), "
        f"got {(cost, plan)}")
__t("Minimum durations and retrieval fees change the winner", t2)

def t3():
    reads = [0, 0, 0, 1, 1, 5]
    cost, plan = cheapest_plan(100, 12, reads, TIERS)
    assert cost == 873.0, (
        "hot for 2 months (400), cold for months 2-5 with the month-5 read (160 + 250 + 1), then archive for "
        f"the last 6 months (60 + 2) = 873. Got {cost} with plan {plan}")
    assert _plan_cost(100, 12, reads, TIERS, plan) == cost, "the plan you return must really cost what you say"
__t("Several moves down the tiers", t3)

def t4():
    for months, reads in [(1, []), (4, [0]), (7, [6, 6]), (9, [2, 3, 8])]:
        cost, plan = cheapest_plan(10, months, reads, TIERS)
        want = _brute(10, months, reads, TIERS)
        assert cost == want, f"{months} months, reads {reads}: the cheapest plan costs {want}, got {cost} ({plan})"
        assert _plan_cost(10, months, reads, TIERS, plan) == cost, f"plan {plan} does not cost {cost}"
__t("Matches an exhaustive search on small cases", t4)

def t5():
    import random
    rng = random.Random(2026)
    for _ in range(25):
        months = rng.randint(1, 9)
        reads = sorted(rng.randrange(months) for _ in range(rng.randint(0, 4)))
        size = rng.choice([1, 10, 250])
        cost, plan = cheapest_plan(size, months, reads, TIERS)
        want = _brute(size, months, reads, TIERS)
        assert cost == want, f"size {size}, {months} months, reads {reads}: expected {want}, got {cost} ({plan})"
        assert _plan_cost(size, months, reads, TIERS, plan) == cost, f"plan {plan} does not cost {cost}"
__t("25 random cases against an exhaustive search", t5, True)

def t6():
    for bad in [(10, 0, []), (10, 6, [6]), (10, 6, [-1])]:
        try:
            cheapest_plan(bad[0], bad[1], bad[2], TIERS)
        except ValueError:
            continue
        raise AssertionError(f"cheapest_plan{bad[:3]} should raise ValueError (no months, or a read outside the plan)")
__t("Rejects impossible inputs", t6, True)

def t7():
    reads = [m for m in range(60) if m < 3 or m % 12 == 0]
    cost, plan = cheapest_plan(500, 60, reads, TIERS)
    assert _plan_cost(500, 60, reads, TIERS, plan) == cost, f"plan {plan} does not cost {cost}"
    singles = [_plan_cost(500, 60, reads, TIERS, [(0, t["name"])]) for t in TIERS]
    assert cost <= min(singles), f"the best plan can never cost more than staying in one tier ({min(singles)}), got {cost}"
    assert cost == 17453.0, (
        "cool for the busy first 3 months (2,850), cold until just after the month-12 audit (3,251), then "
        f"archive with three more audits (11,352): expected 17453.0, got {cost} with plan {plan}")
__t("Five years with a yearly audit read", t7, True)
