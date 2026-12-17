import time as _time
import numpy as _np

def __same(got, want, tol=1e-9):
    if len(got) != len(want):
        return False
    for g, w in zip(got, want):
        if (g is None) != (w is None):
            return False
        if w is not None and abs(g - w) > tol:
            return False
    return True

def t1():
    pm = [40, 52, 46, 70, 58, 64]
    got = rolling_mean(pm, 3)
    want = [None, None, 46.0, 56.0, 58.0, 64.0]
    assert __same(got, want), (
        f"a 3-reading window: the first two items have no full window, so they are None. Expected {want}, got {got}")
__t("PM2.5 readings, window of 3", t1)

def t2():
    vals = [3, 1, 4, 1, 5]
    assert __same(rolling_mean(vals, 1), [3, 1, 4, 1, 5]), "window 1 returns the values themselves"
    assert __same(rolling_mean(vals, 5), [None] * 4 + [2.8]), "window equal to the length: only the last item has a full window"
    assert __same(rolling_mean(vals, 9), [None] * 5), "window longer than the data: every item is None"
    assert rolling_mean([], 3) == [], "empty input, empty output"
__t("Window of 1, of n and longer than n", t2)

def t3():
    vals = [10, 12, None, 14, 16, 18, 20]
    got = rolling_mean(vals, 3)
    want = [None, None, None, None, None, 16.0, 18.0]
    assert __same(got, want), (
        f"a missing reading (None) poisons every window that contains it (pandas does the same by default). "
        f"Expected {want}, got {got}")
__t("A missing reading", t3)

def t4():
    vals = [1.5, 2.5, 3.5, 4.5]
    before = list(vals)
    rolling_mean(vals, 2)
    assert vals == before, "do not modify the input list"
    try:
        rolling_mean(vals, 0)
    except ValueError:
        pass
    else:
        raise AssertionError("window 0 should raise ValueError")
__t("Input untouched, bad window rejected", t4, True)

def t5():
    rng = _np.random.default_rng(2)
    x = (100 + 20 * _np.sin(_np.arange(200000) / 300) + rng.normal(0, 5, 200000)).tolist()
    t0 = _time.perf_counter()
    got = rolling_mean(x, 168)
    dt = _time.perf_counter() - t0
    want = _np.convolve(x, _np.ones(168) / 168, mode="valid")
    assert got[:167] == [None] * 167, "the first 167 items have no full week of hourly readings"
    assert _np.allclose(got[167:], want, atol=1e-6), "200,000 hourly readings with a 168-hour window: values differ from the reference"
    assert dt < 2.0, f"took {dt:.2f}s: keep a running sum so each step is O(1), not O(window)"
__t("200,000 readings, a one-week window", t5, True)

def t6():
    vals = [None, 5, 5, 5, None, None, 7, 9, 11, 13]
    got = rolling_mean(vals, 2)
    want = [None, None, 5.0, 5.0, None, None, None, 8.0, 10.0, 12.0]
    assert __same(got, want), f"Nones at the start and back to back: expected {want}, got {got}"
__t("Gaps at the start and in a row", t6, True)
