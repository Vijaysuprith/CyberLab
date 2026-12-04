import numpy as np


def iqr_outliers(values):
    v = np.asarray(values, dtype=float)
    q1, q3 = np.percentile(v, [25, 75])
    iqr = q3 - q1
    lo, hi = q1 - 1.5 * iqr, q3 + 1.5 * iqr
    return [int(i) for i in np.flatnonzero((v < lo) | (v > hi))]
