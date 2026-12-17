import numpy as np


def acf(x, max_lag):
    x = np.asarray(x, dtype=float)
    n = len(x)
    if max_lag >= n:
        raise ValueError("max_lag must be smaller than the series length")
    d = x - x.mean()
    denom = float(np.dot(d, d))
    if denom <= 1e-12 * max(1.0, float(np.dot(x, x))):
        raise ValueError("constant series has no autocorrelation")
    return [float(np.dot(d[:n - k], d[k:]) / denom) for k in range(max_lag + 1)]


def season_length(x, min_lag=2, max_lag=None, min_r=0.3):
    x = np.asarray(x, dtype=float)
    n = len(x)
    if max_lag is None:
        max_lag = n // 2
    t = np.arange(n, dtype=float)
    slope, intercept = np.polyfit(t, x, 1)
    resid = x - (slope * t + intercept)
    try:
        r = acf(resid, max_lag)
    except ValueError:
        return None
    best = None
    for k in range(max(min_lag, 1), max_lag):
        if r[k] > r[k - 1] and r[k] >= r[k + 1] and r[k] >= min_r:
            if best is None or r[k] > r[best]:
                best = k
    return best
