import math as _math
import numpy as _np

def t1():
    got = acf([1, 2, 3, 4], 2)
    want = [1.0, 0.25, -0.3]
    assert len(got) == 3, f"max_lag 2 gives r_0, r_1, r_2; got {len(got)} values"
    assert all(abs(g - w) < 1e-9 for g, w in zip(got, want)), (
        f"deviations from the mean 2.5 are [-1.5, -0.5, 0.5, 1.5], sum of squares 5: "
        f"r_1 = (0.75 - 0.25 + 0.75) / 5 = 0.25, r_2 = (-0.75 - 0.75) / 5 = -0.3. Expected {want}, got {got}")
__t("acf by hand", t1)

def t2():
    x = [10, 0] * 10
    r = acf(x, 3)
    assert abs(r[0] - 1) < 1e-9, "r_0 is always 1"
    assert r[1] < -0.9 and r[2] > 0.85, f"a series that alternates is anti-correlated at lag 1 and correlated at lag 2; got {r}"
__t("Alternating series", t2)

def t3():
    for bad, lag in (([4, 4, 4, 4], 1), ([1, 2, 3], 3)):
        try:
            acf(bad, lag)
        except ValueError:
            continue
        raise AssertionError(f"acf({bad}, {lag}) should raise ValueError (constant series, or max_lag >= length)")
__t("acf input checks", t3)

def t4():
    rng = _np.random.default_rng(0)
    week = _np.array([120, 115, 118, 122, 160, 210, 90], float)
    x = (_np.tile(week, 12) + rng.normal(0, 5, 84)).tolist()
    got = season_length(x)
    assert got == 7, f"12 weeks of canteen sales with a weekly pattern: season length 7, got {got}"
__t("Weekly canteen sales", t4)

def t5():
    rng = _np.random.default_rng(1)
    t = _np.arange(24 * 14)
    x = 300 + 2.0 * t + 120 * _np.sin(2 * _np.pi * t / 24) + rng.normal(0, 15, len(t))
    got = season_length(x.tolist())
    assert got == 24, (
        f"hourly Wi-Fi logins growing every day with a daily cycle: 24, got {got}. "
        "Without removing the trend, the ACF just decays slowly and lag 2 looks best.")
__t("Daily cycle on top of a growing trend", t5)

def t6():
    rng = _np.random.default_rng(5)
    got = season_length(rng.normal(0, 1, 300).tolist())
    assert got is None, f"white noise has no season, so no peak reaches min_r 0.3: expected None, got {got}"
    assert season_length([3.0 + 0.5 * i for i in range(40)]) is None, "a perfect straight line is constant after detrending: None"
__t("No season in noise or a straight line", t6, True)

def t7():
    rng = _np.random.default_rng(9)
    t = _np.arange(5000)
    x = 50 * _np.sin(2 * _np.pi * t / 12) + 20 * _np.sin(2 * _np.pi * t / 4) + rng.normal(0, 10, 5000)
    got = season_length(x.tolist(), max_lag=60)
    assert got == 12, f"a 12-step cycle with a 4-step ripple: the full season is 12, got {got}"
    r = acf(x.tolist(), 60)
    assert len(r) == 61 and r[12] > r[11] and r[12] > r[13], "r_12 is a local peak"
__t("Season 12 with a smaller ripple, 5,000 points", t7, True)
