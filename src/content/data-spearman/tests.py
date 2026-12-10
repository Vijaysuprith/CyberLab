def close(a, b, tol=1e-9):
    return abs(a - b) <= tol

def t1():
    got = average_ranks([10, 20, 20, 30])
    assert got == [1.0, 2.5, 2.5, 4.0], f"the two 20s share positions 2 and 3, so both get 2.5. Got {got}"
    got = average_ranks([3, 1, 3, 3, 2])
    assert got == [4.0, 1.0, 4.0, 4.0, 2.0], f"three 3s share positions 3, 4, 5, so each gets 4.0, in the original order. Got {got}"
__t("Average ranks for ties", t1)

def t2():
    got = spearman([1, 2, 3, 4, 5], [1, 8, 27, 64, 125])
    assert close(got, 1.0), f"y = x^3 is not a straight line but it always rises, so rho = 1.0. Got {got}"
    got = spearman([1, 2, 3, 4, 5], [5, 3, 2, 1, -10])
    assert close(got, -1.0), f"y always falls as x rises, so rho = -1.0. Got {got}"
__t("Any monotonic relationship gives +1 or -1", t2)

def t3():
    iq = [106, 100, 86, 101, 99, 103, 97, 113, 112, 110]
    tv = [7, 27, 2, 50, 28, 29, 20, 12, 6, 17]
    got = spearman(iq, tv)
    assert close(got, -29 / 165), f"no ties here, so rho = 1 - 6*sum(d^2)/(n(n^2-1)) = -29/165, about -0.1758. Got {got}"
__t("No ties: matches the textbook example", t3)

def t4():
    judge1 = [7, 5, 8, 9, 6, 7, 9, 4, 8, 6]
    judge2 = [8, 6, 7, 9, 5, 7, 9, 5, 8, 7]
    got = spearman(judge1, judge2)
    assert close(got, 0.8871865688, 1e-8), (
        "two fest judges scoring 10 dance teams, with many tied scores: rho is the Pearson correlation of the "
        f"average ranks, about 0.88719. The no-ties shortcut gives a different number. Got {got}")
__t("Tied scores from two judges", t4)

def t5():
    a = [1, 1, 1, 1, 2, 2, 2, 3, 3, 4]
    b = [1, 2, 1, 2, 1, 2, 3, 3, 4, 4]
    got = spearman(a, b)
    assert close(got, 0.7738744862, 1e-8), f"heavy ties on both sides: expected about 0.77387, got {got}"
    assert close(spearman(b, a), got, 1e-12), "rho is symmetric"
    for bad in (([1, 2, 3], [1, 2]), ([5], [5]), ([2, 2, 2], [1, 2, 3])):
        try:
            spearman(*bad)
        except ValueError:
            continue
        raise AssertionError(f"spearman{bad} should raise ValueError")
__t("Heavy ties, symmetry and bad input", t5, True)

def t6():
    import random
    rng = random.Random(9)
    x = [rng.randint(0, 50) for _ in range(20000)]
    y = [v * 2 + rng.randint(-5, 5) for v in x]
    got = spearman(x, y)
    assert 0.98 < got < 1.0, f"20,000 noisy but strongly related pairs with lots of ties: expected rho just under 1, got {got}"
    z = [-v for v in x]
    assert close(spearman(x, z), -1.0), "a list against its own negative gives -1 even with ties"
    assert all(s not in __src for s in ("scipy", "numpy", "pandas", "statistics")), "rank by hand"
__t("20,000 pairs with ties", t6, True)
