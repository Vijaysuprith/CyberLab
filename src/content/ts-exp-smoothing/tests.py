import numpy as _np
import pandas as _pd

def __close(got, want, tol=1e-9):
    return len(got) == len(want) and all(abs(g - w) <= tol for g, w in zip(got, want))

def t1():
    got = ses([40, 50, 30], 0.5)
    want = [40.0, 45.0, 37.5]
    assert __close(got, want), (
        f"level[1] = 0.5*50 + 0.5*40 = 45, level[2] = 0.5*30 + 0.5*45 = 37.5: expected {want}, got {got}")
__t("Three days of idli orders, alpha 0.5", t1)

def t2():
    got = ses([100, 120, 110, 130], 0.2)
    want = [100.0, 104.0, 105.2, 110.16]
    assert __close(got, want), (
        f"with alpha 0.2 the new value gets 20% weight and the old level 80%: expected {want}, got {got}. "
        "If you got bigger jumps, the weights are swapped.")
__t("Small alpha moves slowly", t2)

def t3():
    assert __close(ses([5, 9, 2], 1.0), [5, 9, 2]), "alpha = 1 means the level is just the latest value"
    assert ses([], 0.3) == [], "an empty series has no levels"
    for bad in (0, -0.1, 1.5):
        try:
            ses([1, 2], bad)
        except ValueError:
            continue
        raise AssertionError(f"alpha = {bad} is outside (0, 1], so raise ValueError")
__t("alpha = 1, empty input, bad alpha", t3)

def t4():
    got = ses_forecast([100, 120, 110, 130], 0.2, 3)
    assert __close(got, [110.16] * 3), (
        f"SES has no trend or season, so every future value is the last level 110.16, not the last observation. Got {got}")
__t("The forecast is a flat line at the last level", t4)

def t5():
    steady = [50, 52, 49, 51, 50, 48, 52, 50, 51, 49]
    a = best_alpha(steady, [0.1, 0.5, 0.9])
    assert a == 0.1, f"a noisy series around a fixed level is forecast best by heavy smoothing (small alpha), got {a}"
    shifting = [10, 10, 10, 30, 30, 30, 60, 60, 60, 90, 90]
    a = best_alpha(shifting, [0.1, 0.5, 0.9])
    assert a == 0.9, f"a series that keeps jumping to new levels needs a large alpha to keep up, got {a}"
__t("Pick alpha by one-step-ahead error", t5)

def t6():
    rng = _np.random.default_rng(7)
    x = (200 + _np.cumsum(rng.normal(0, 3, 5000))).tolist()
    got = ses(x, 0.3)
    want = _pd.Series(x).ewm(alpha=0.3, adjust=False).mean().tolist()
    assert len(got) == 5000, "one level per value"
    assert __close(got, want, 1e-6), "5,000 values should match pandas ewm(alpha=0.3, adjust=False).mean()"
__t("Matches pandas ewm(adjust=False) on 5,000 values", t6, True)

def t7():
    flat = [7.0, 7.0, 7.0, 7.0]
    assert best_alpha(flat, [0.6, 0.2, 0.4]) == 0.2, "every alpha gives zero error on a flat series, so the tie goes to the smallest alpha"
    assert __close(ses_forecast([42], 0.5, 2), [42.0, 42.0]), "a single value is its own level"
__t("Ties and single values", t7, True)
