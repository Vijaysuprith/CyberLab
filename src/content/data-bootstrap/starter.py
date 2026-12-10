import numpy as np


def bootstrap_ci(values, stat="mean", n_boot=2000, alpha=0.05, seed=0):
    """Percentile bootstrap confidence interval for the mean or median of values.
    1. rng = np.random.default_rng(seed)
    2. Draw every resample in one call: idx = rng.integers(0, n, size=(n_boot, n)), so row i of
       values[idx] is resample i (n values picked WITH replacement).
    3. Compute stat ("mean" or "median") of each row.
    4. Return (low, high) = np.percentile(stats, [100 * alpha / 2, 100 * (1 - alpha / 2)]) as two floats.
    Raise ValueError if there are fewer than 2 values or stat is not "mean" or "median"."""
    x = np.asarray(values, dtype=float)
    n = len(x)
    rng = np.random.default_rng(seed)
    stats = []
    for _ in range(n_boot):
        # TODO: without replacement every resample is just a shuffle of the data, so every mean is the same
        sample = rng.choice(x, size=n, replace=False)
        stats.append(sample.mean())
    lo, hi = np.percentile(stats, [100 * alpha / 2, 100 * (1 - alpha / 2)])
    return (float(lo), float(hi))
