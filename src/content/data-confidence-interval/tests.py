import math as _math
import random as _random

def close(a, b, tol=1e-6):
    return abs(a - b) <= tol

def t1():
    assert t_critical(7) == 2.365 and t_critical(30) == 2.042, "df that are in the table are looked up directly"
    assert t_critical(35) == 2.042 and t_critical(59) == 2.009 and t_critical(500) == 1.980, (
        f"df not in the table use the largest tabulated df below it (a slightly wider, safer interval). "
        f"Got t_critical(35)={t_critical(35)}, t_critical(59)={t_critical(59)}, t_critical(500)={t_critical(500)}")
    try:
        t_critical(0)
    except ValueError:
        pass
    else:
        raise AssertionError("t_critical(0) should raise ValueError")
__t("Look up the t table", t1)

def t2():
    battery = [12.1, 11.4, 13.0, 12.6, 11.9, 12.8, 12.2, 11.7]
    lo, hi = mean_ci(battery)
    assert close(lo, 11.749234375) and close(hi, 12.675765625), (
        "8 phones: mean 12.2125 h, s = 0.5541, n - 1 = 7 so t = 2.365, half-width = 2.365 * s / sqrt(8) = 0.4633. "
        f"Expected about (11.74923, 12.67577), got ({lo}, {hi})")
__t("Battery life of 8 phones", t2)

def t3():
    wait = [41, 38, 45, 50, 39, 44]
    lo, hi = mean_ci(wait)
    assert close(lo, 38.166812911) and close(hi, 47.499853755), (
        "6 values: t with 5 df is 2.571, much bigger than 1.96. "
        f"Expected about (38.16681, 47.49985), got ({lo}, {hi})")
    assert close((lo + hi) / 2, sum(wait) / 6, 1e-9), "the interval is centred on the sample mean"
__t("Small sample needs t, not 1.96", t3)

def t4():
    lo, hi = mean_ci([5.0, 7.0])
    assert close(lo, -6.706) and close(hi, 18.706), (
        f"with only 2 values t = 12.706 and the interval is enormous: (-6.706, 18.706). Got ({lo}, {hi})")
    for bad in ([], [3.0]):
        try:
            mean_ci(bad)
        except ValueError:
            continue
        raise AssertionError(f"mean_ci({bad}) should raise ValueError: one value has no spread to estimate")
    lo, hi = mean_ci([4.0, 4.0, 4.0])
    assert lo == hi == 4.0, f"no spread at all gives a zero-width interval, got ({lo}, {hi})"
__t("Two values, too few values, no spread", t4, True)

def t5():
    rng = _random.Random(2024)
    covered = 0
    for _ in range(1000):
        sample = [rng.gauss(50.0, 8.0) for _ in range(10)]
        lo, hi = mean_ci(sample)
        covered += lo <= 50.0 <= hi
    assert 925 <= covered <= 975, (
        f"draw 1,000 samples of 10 from a population with mean 50: a correct 95% interval should contain 50 about "
        f"950 times. Yours did {covered} times (1.96 with s/n gives roughly 890)")
__t("Covers the true mean about 95% of the time", t5, True)

def t6():
    rng = _random.Random(7)
    big = [rng.gauss(100.0, 15.0) for _ in range(40000)]
    lo, hi = mean_ci(big)
    n = len(big)
    m = sum(big) / n
    s = _math.sqrt(sum((v - m) ** 2 for v in big) / (n - 1))
    assert close(hi - lo, 2 * 1.980 * s / _math.sqrt(n), 1e-6), f"df = 39,999 uses the df=120 row, t = 1.980; width {hi - lo}"
    assert "scipy" not in __src and "statistics" not in __src, "compute it by hand"
__t("40,000 values", t6, True)
