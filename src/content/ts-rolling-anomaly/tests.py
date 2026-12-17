import math as _math
import numpy as _np
import pandas as _pd

def t1():
    zs = rolling_zscores([10, 12, 11, 13, 30], 4)
    assert zs[:4] == [None, None, None, None], f"the first `window` positions have no history, so None; got {zs[:4]}"
    want = (30 - 11.5) / _math.sqrt(5 / 3)
    assert zs[4] is not None and abs(zs[4] - want) < 1e-9, (
        f"window [10, 12, 11, 13]: mean 11.5, sample std sqrt(5/3) = 1.291, z = 18.5 / 1.291 = {want:.3f}; got {zs[4]}")
__t("One z-score by hand", t1)

def t2():
    logins = [120, 118, 125, 122, 119, 121, 480, 123, 120, 124]
    got = find_spikes(logins, 5, 3.0)
    assert got == [6], (
        f"480 logins in a minute after ~120 is the spike at index 6; got {got}. "
        "If the window includes the current value, the spike inflates its own std and can hide.")
__t("A login burst stands out", t2)

def t3():
    zs = rolling_zscores([5, 5, 5, 5, 5, 9, 5], 4)
    assert zs[4] == 0.0, f"a flat window and an equal value: z = 0.0, got {zs[4]}"
    assert zs[5] == _math.inf, f"a flat window (std 0) and a higher value: z = +inf, not a ZeroDivisionError, got {zs[5]}"
    assert find_spikes([5, 5, 5, 5, 5, 1], 4) == [5], "a drop below a flat line is a spike too (z = -inf)"
__t("Flat windows: std is zero", t3)

def t4():
    for bad in (0, 1):
        try:
            rolling_zscores([1, 2, 3], bad)
        except ValueError:
            continue
        raise AssertionError(f"window = {bad} has no sample std (needs window - 1 > 0), so raise ValueError")
    assert rolling_zscores([1, 2], 3) == [None, None], "fewer values than the window: all None"
__t("Bad window and short input", t4)

def t5():
    rng = _np.random.default_rng(42)
    x = rng.normal(500, 20, 3000)
    spikes = [400, 1234, 2500]
    for s in spikes:
        x[s] += 200
    x = x.tolist()
    got = find_spikes(x, 30, 4.0)
    assert got == spikes, f"three +200 spikes on noise with std 20 and threshold 4: expected {spikes}, got {got}"
__t("Three spikes in 3,000 noisy readings", t5, True)

def t6():
    rng = _np.random.default_rng(3)
    x = (rng.normal(0, 1, 20000).cumsum() + 1000).tolist()
    zs = rolling_zscores(x, 24)
    s = _pd.Series(x)
    m = s.shift(1).rolling(24).mean()
    sd = s.shift(1).rolling(24).std()
    want = ((s - m) / sd).tolist()
    for i in (24, 500, 9999, 19999):
        assert abs(zs[i] - want[i]) < 1e-6, f"index {i}: expected {want[i]:.6f} (pandas shift(1).rolling(24) mean and std), got {zs[i]}"
    assert len(zs) == 20000, "one entry per value"
__t("Matches pandas on 20,000 values", t6, True)
