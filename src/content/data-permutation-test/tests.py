import itertools as _it
import numpy as _np

def __exact(a, b, alt):
    pool = list(a) + list(b)
    na, nb = len(a), len(b)
    obs = sum(a) / na - sum(b) / nb
    hit = tot = 0
    for c in _it.combinations(range(len(pool)), na):
        s = set(c)
        ga = [pool[i] for i in c]
        gb = [pool[i] for i in range(len(pool)) if i not in s]
        st = sum(ga) / na - sum(gb) / nb
        tot += 1
        if alt == "two-sided":
            hit += abs(st) >= abs(obs) - 1e-9
        elif alt == "greater":
            hit += st >= obs - 1e-9
        else:
            hit += st <= obs + 1e-9
    return hit / tot

def t1():
    milk_first = [1, 1, 1, 1]
    tea_first = [0, 0, 0, 0]
    got = permutation_test(milk_first, tea_first, alternative="greater")
    assert abs(got - 1 / 70) < 1e-12, (
        f"Fisher's tea test: 8 cups, 4 of each, C(8, 4) = 70 splits and only one is this extreme, so p = 1/70 = 0.0143. Got {got}")
    got = permutation_test(milk_first, tea_first)
    assert abs(got - 2 / 70) < 1e-12, f"two-sided also counts the opposite split (all four wrong): 2/70, got {got}"
__t("Fisher's lady tasting tea (exact)", t1)

def t2():
    lab = [7.1, 6.4, 8.0, 7.7, 6.9]       # hours of sleep, students with 9 am labs
    no_lab = [6.0, 5.8, 6.6, 7.0, 5.5]
    for alt in ("two-sided", "greater", "less"):
        got = permutation_test(lab, no_lab, alternative=alt)
        want = __exact(lab, no_lab, alt)
        assert abs(got - want) < 1e-12, (
            f"C(10, 5) = 252 <= n_perm, so enumerate all 252 splits exactly. alternative={alt!r}: expected {want:.6f}, got {got:.6f}")
__t("Small groups use the exact test", t2)

def t3():
    rng = _np.random.default_rng(5)
    a = rng.normal(52, 9, 15)
    b = rng.normal(46, 9, 15)
    got = permutation_test(a.tolist(), b.tolist(), n_perm=10000, seed=1)
    pool = _np.concatenate([a, b])
    obs = a.mean() - b.mean()
    sh = _np.random.default_rng(99).permuted(_np.tile(pool, (100000, 1)), axis=1)
    st = sh[:, :15].mean(axis=1) - sh[:, 15:].mean(axis=1)
    ref = (_np.abs(st) >= abs(obs) - 1e-9).mean()
    assert abs(got - ref) < 0.015, (
        f"15 vs 15 has 155 million splits, so sample 10,000 shuffles. The p-value should be close to {ref:.4f} "
        f"(estimated with 100,000 shuffles), got {got:.4f}")
    again = permutation_test(a.tolist(), b.tolist(), n_perm=10000, seed=1)
    assert again == got, "the same seed must give the same p-value"
__t("Big groups use random shuffles", t3)

def t4():
    a = list(range(100, 120))
    b = list(range(0, 20))
    got = permutation_test(a, b, n_perm=2000, seed=3)
    assert abs(got - 1 / 2001) < 1e-12, (
        f"no shuffle beats a perfect separation, but a random test can never prove p = 0: report (0 + 1) / (2000 + 1) = {1 / 2001:.6f}. Got {got}")
__t("A sampled p-value is never zero", t4, True)

def t5():
    a = [0.1, 0.2, 0.3]
    b = [0.3, 0.2, 0.1]
    got = permutation_test(a, b)
    assert abs(got - 1.0) < 1e-12, (
        f"the means are equal, so every split is at least as extreme: p = 1. Got {got}. "
        "0.1 + 0.2 != 0.3 in floating point: compare with a small tolerance")
    got = permutation_test([3, 3, 3], [3, 3])
    assert abs(got - 1.0) < 1e-12, f"all values identical: p = 1, got {got}"
    for args, kw in ((([], [1, 2]), {}), (([1], []), {}), (([1, 2], [3]), {"alternative": "bigger"}), (([1, 2], [3]), {"n_perm": 0})):
        try:
            permutation_test(*args, **kw)
        except ValueError:
            continue
        raise AssertionError(f"permutation_test(*{args}, **{kw}) should raise ValueError")
__t("Ties, round-off and bad input", t5, True)

def t6():
    rng = _np.random.default_rng(12)
    a = rng.exponential(3.0, 8).round(2)
    b = rng.exponential(2.0, 8).round(2)
    got = permutation_test(a.tolist(), b.tolist(), n_perm=20000, alternative="greater")
    want = __exact(a.tolist(), b.tolist(), "greater")
    assert abs(got - want) < 1e-12, f"C(16, 8) = 12,870 <= 20,000, so this must be exact: expected {want:.6f}, got {got:.6f}"
__t("12,870 splits, exactly", t6, True)
