import numpy as _np

# Daily metro riders (thousands), Monday to Sunday, for three weeks
RIDERS = [610, 640, 655, 650, 700, 480, 350,
          620, 645, 660, 648, 710, 470, 340,
          630, 650, 668, 655, 720, 490, 360]

def t1():
    got = seasonal_naive(RIDERS, 7, 7)
    want = RIDERS[-7:]
    assert list(got) == want, f"next week is forecast as a copy of the last week: expected {want}, got {list(got)}"
__t("Next week looks like last week", t1)

def t2():
    got = seasonal_naive(RIDERS, 7, 10)
    want = RIDERS[-7:] + RIDERS[-7:-4]
    assert list(got) == want, (
        f"after 7 days the forecast wraps around: day 8 is again last week's Monday. Expected {want}, got {list(got)}")
__t("Horizon longer than one season", t2)

def t3():
    got = seasonal_naive([4, 8, 15, 16, 23, 42], 1, 3)
    assert list(got) == [42, 42, 42], f"season 1 is the plain naive method: repeat the last value. Got {list(got)}"
    assert list(seasonal_naive(RIDERS, 7, 0)) == [], "horizon 0 gives an empty forecast"
__t("Season of 1 and horizon of 0", t3)

def t4():
    res = backtest(RIDERS, 7, 7)
    test = RIDERS[-7:]
    naive = sum(abs(t - 340) for t in test) / 7
    snaive = sum(abs(a - b) for a, b in zip(test, RIDERS[7:14])) / 7
    assert abs(res["naive"] - naive) < 1e-9, f"naive repeats Sunday's 340 all week: MAE {naive:.2f}, got {res['naive']:.2f}"
    assert abs(res["seasonal_naive"] - snaive) < 1e-9, f"seasonal naive copies week 2: MAE {snaive:.2f}, got {res['seasonal_naive']:.2f}"
    assert res["seasonal_naive"] < res["naive"] / 10, "with a strong weekly pattern the seasonal method should win easily"
__t("Backtest: seasonal beats naive", t4)

def t5():
    for args in ((RIDERS, 0, 3), (RIDERS, 7, -1), ([1, 2, 3], 7, 2)):
        try:
            seasonal_naive(*args)
        except ValueError:
            continue
        raise AssertionError(f"seasonal_naive{args[1:]} with {len(args[0])} values should raise ValueError")
    for args in ((RIDERS, 7, 0), (RIDERS, 7, 15)):
        try:
            backtest(*args)
        except ValueError:
            continue
        raise AssertionError(f"backtest(series of 21, season={args[1]}, test_len={args[2]}) should raise ValueError")
__t("Impossible requests are rejected", t5, True)

def t6():
    rng = _np.random.default_rng(4)
    hours = _np.arange(24 * 60)
    load = (900 + 250 * _np.sin(2 * _np.pi * (hours - 8) / 24) + rng.normal(0, 20, len(hours))).round(1).tolist()
    got = seasonal_naive(load, 24, 24 * 7 + 5)
    T = len(load)
    want = [load[T + h - 24 * ((h - 1) // 24 + 1) - 1] for h in range(1, 24 * 7 + 6)]
    assert list(got) == want, "hourly electricity demand, season 24, horizon 173: does not match y[T+h-m(k+1)] (1-based, so history[T+h-m(k+1)-1] in Python)"
    res = backtest(load, 24, 48)
    assert res["seasonal_naive"] < res["naive"], "with a daily cycle, seasonal naive should beat naive"
__t("Hourly demand, a week ahead", t6, True)
