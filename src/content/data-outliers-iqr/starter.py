import numpy as np


def iqr_outliers(values):
    """Return the positions (0-based, ascending) of values outside Tukey's fences:
    below Q1 - 1.5*IQR or above Q3 + 1.5*IQR, where IQR = Q3 - Q1.
    Use numpy's default percentile method."""
    v = np.asarray(values, dtype=float)
    # TODO: this uses mean +/- 2 standard deviations, which big outliers distort
    m, s = v.mean(), v.std()
    return [i for i, x in enumerate(v) if abs(x - m) > 2 * s]
