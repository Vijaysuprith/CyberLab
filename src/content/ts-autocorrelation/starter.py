import numpy as np


def acf(x, max_lag):
    """Sample autocorrelation r_0 .. r_max_lag of the series x (a list of numbers):
        m   = mean of x
        r_k = sum over t of (x[t] - m) * (x[t + k] - m), for t = 0 .. n - k - 1,
              divided by sum over all t of (x[t] - m) ** 2
    Return a list of max_lag + 1 floats (r_0 is 1.0).
    Raise ValueError if x is constant or max_lag >= len(x)."""
    x = np.asarray(x, dtype=float)
    out = []
    for k in range(max_lag + 1):
        # TODO: correlates the raw values, without subtracting the mean
        out.append(float(np.sum(x[:len(x) - k] * x[k:]) / np.sum(x * x)))
    return out


def season_length(x, min_lag=2, max_lag=None, min_r=0.3):
    """Estimate the season length of x:
      1. Remove a straight-line trend (least squares fit of x against 0..n-1).
      2. Compute acf of what is left up to max_lag (default len(x) // 2).
      3. Among lags k in [min_lag, max_lag - 1] that are local peaks (r_k > r_{k-1} and r_k >= r_{k+1})
         with r_k >= min_r, return the k with the largest r_k (ties: the smaller k).
    Return None if there is no such peak or the detrended series is constant."""
    # TODO
    r = acf(x, max_lag or len(x) // 2)
    return int(np.argmax(r[min_lag:])) + min_lag
