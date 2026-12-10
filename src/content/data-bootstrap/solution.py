import numpy as np


def bootstrap_ci(values, stat="mean", n_boot=2000, alpha=0.05, seed=0):
    x = np.asarray(values, dtype=float)
    n = len(x)
    if n < 2:
        raise ValueError("need at least two values")
    if stat not in ("mean", "median"):
        raise ValueError("stat must be 'mean' or 'median'")
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, n, size=(n_boot, n))
    resamples = x[idx]
    stats = resamples.mean(axis=1) if stat == "mean" else np.median(resamples, axis=1)
    lo, hi = np.percentile(stats, [100 * alpha / 2, 100 * (1 - alpha / 2)])
    return (float(lo), float(hi))
