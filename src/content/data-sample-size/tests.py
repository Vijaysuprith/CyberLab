def t1():
    got = sample_size(0.05)
    assert got == 385, (
        f"+/-5% at 95%: z = 1.95996, n0 = 1.95996^2 * 0.25 / 0.0025 = 384.15, rounded UP = 385. Got {got}. "
        "Rounding down leaves you slightly short of the precision you promised")
    assert isinstance(got, int), "return a whole number of people (int)"
__t("The classic 385", t1)

def t2():
    got = sample_size(0.03)
    assert got == 1068, f"+/-3% at 95% needs 1067.07 -> 1068 people, got {got}"
__t("A tighter margin of 3%", t2)

def t3():
    got = sample_size(0.05, confidence=0.99)
    assert got == 664, f"99% confidence uses z = 2.5758, not 1.96: n0 = 663.49 -> 664. Got {got}"
    got = sample_size(0.02, confidence=0.90)
    assert got == 1691, f"90% confidence uses z = 1.6449: +/-2% needs 1690.96 -> 1691. Got {got}"
__t("Other confidence levels", t3)

def t4():
    got = sample_size(0.05, p=0.2)
    assert got == 246, f"if you expect about 20% to say yes, p(1-p) = 0.16 instead of 0.25: 245.85 -> 246. Got {got}"
__t("A prior guess for p", t4)

def t5():
    got = sample_size(0.05, population=2000)
    assert got == 323, (
        f"a hostel of 2000 students: 384.15 / (1 + 383.15 / 2000) = 322.39 -> 323. Got {got}. "
        "Sampling a big share of a small population tells you more, so you need fewer people")
    got = sample_size(0.05, population=100)
    assert got == 80, f"a class of 100: 79.51 -> 80, got {got}"
__t("A small, finite population", t5)

def t6():
    bad = [dict(margin=0), dict(margin=1), dict(margin=-0.05), dict(margin=0.05, confidence=1),
           dict(margin=0.05, confidence=0), dict(margin=0.05, p=0), dict(margin=0.05, p=1.2),
           dict(margin=0.05, population=0)]
    for kw in bad:
        try:
            sample_size(**kw)
        except ValueError:
            continue
        raise AssertionError(f"sample_size(**{kw}) should raise ValueError")
__t("Impossible settings are rejected", t6, True)

def t7():
    for N in (1, 5, 30, 400, 10000):
        got = sample_size(0.05, population=N)
        assert 1 <= got <= N, f"you can never need more people than exist: population {N}, got {got}"
    assert sample_size(0.01, population=10 ** 6) == 9513, "+/-1% with a population of a million: 9512.3 -> 9513"
    assert sample_size(0.01) == 9604, "+/-1% with no population limit: 9603.65 -> 9604"
    a, b = sample_size(0.04), sample_size(0.02)
    assert 3.9 < b / a < 4.1, f"halving the margin needs about 4 times the people ({a} -> {b})"
__t("Limits and scaling", t7, True)
