import numpy as _np

def __ref(values, stat="mean", n_boot=2000, alpha=0.05, seed=0):
    x = _np.asarray(values, dtype=float)
    rng = _np.random.default_rng(seed)
    r = x[rng.integers(0, len(x), size=(n_boot, len(x)))]
    s = r.mean(axis=1) if stat == "mean" else _np.median(r, axis=1)
    lo, hi = _np.percentile(s, [100 * alpha / 2, 100 * (1 - alpha / 2)])
    return float(lo), float(hi)

DELIVERY = [28, 31, 25, 45, 33, 29, 52, 27, 30, 35, 26, 61, 32, 29, 34]   # minutes, campus food orders

def t1():
    lo, hi = bootstrap_ci(DELIVERY)
    m = sum(DELIVERY) / len(DELIVERY)
    assert lo < m < hi, f"the interval should contain the sample mean {m:.2f}, got ({lo:.2f}, {hi:.2f})"
    assert 4 < hi - lo < 20, f"15 delivery times spread from 25 to 61 minutes should give a width of several minutes, got {hi - lo:.2f}"
__t("The interval surrounds the sample mean", t1)

def t2():
    got = bootstrap_ci(DELIVERY, seed=42)
    want = __ref(DELIVERY, seed=42)
    assert abs(got[0] - want[0]) < 1e-9 and abs(got[1] - want[1]) < 1e-9, (
        "follow the steps exactly (default_rng(seed), one rng.integers call of shape (n_boot, n), np.percentile) "
        f"so the same seed gives the same answer. Expected {want}, got {got}")
    again = bootstrap_ci(DELIVERY, seed=42)
    assert again == got, "same seed, same interval"
__t("Exactly the specified resampling", t2)

def t3():
    got = bootstrap_ci(DELIVERY, stat="median", n_boot=1000, alpha=0.1, seed=7)
    want = __ref(DELIVERY, "median", 1000, 0.1, 7)
    assert abs(got[0] - want[0]) < 1e-9 and abs(got[1] - want[1]) < 1e-9, f"median with alpha=0.1: expected {want}, got {got}"
    lo, hi = got
    assert lo <= 31 <= hi, "the sample median is 31 minutes and should be inside"
__t("Median and a 90% interval", t3)

def t4():
    rng = _np.random.default_rng(3)
    small = rng.normal(500, 100, 20)
    big = rng.normal(500, 100, 2000)
    w_small = _np.subtract(*bootstrap_ci(small, n_boot=1000, seed=1)[::-1])
    w_big = _np.subtract(*bootstrap_ci(big, n_boot=1000, seed=1)[::-1])
    ratio = w_small / w_big
    assert 6 < ratio < 16, (
        f"100 times more data should make the interval about sqrt(100) = 10 times narrower; widths {w_small:.1f} and {w_big:.1f} (ratio {ratio:.1f})")
__t("More data, narrower interval", t4, True)

def t5():
    for bad, kw in (([5.0], {}), ([], {}), ([1.0, 2.0, 3.0], {"stat": "mode"})):
        try:
            bootstrap_ci(bad, **kw)
        except ValueError:
            continue
        raise AssertionError(f"bootstrap_ci({bad}, {kw}) should raise ValueError")
    lo, hi = bootstrap_ci([7.0] * 10)
    assert lo == hi == 7.0, f"identical values: every resample has mean 7, got ({lo}, {hi})"
__t("Bad input and constant data", t5, True)

def t6():
    rng = _np.random.default_rng(11)
    pop_mean = 1.0
    covered = 0
    for i in range(120):
        sample = rng.exponential(pop_mean, 40)
        lo, hi = bootstrap_ci(sample, n_boot=400, seed=i)
        covered += lo <= pop_mean <= hi
    assert 100 <= covered <= 120, (
        f"120 samples of 40 from a skewed population with mean 1: a 95% interval should cover 1.0 in roughly 108-116 of them; yours did {covered}")
__t("Coverage on skewed data", t6, True)
