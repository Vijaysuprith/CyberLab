import itertools
import math

import numpy as np

TOL = 1e-9


def _extreme(stats, observed, alternative):
    if alternative == "two-sided":
        return np.abs(stats) >= abs(observed) - TOL
    if alternative == "greater":
        return stats >= observed - TOL
    return stats <= observed + TOL


def permutation_test(a, b, n_perm=10000, alternative="two-sided", seed=0):
    if alternative not in ("two-sided", "greater", "less"):
        raise ValueError("alternative must be 'two-sided', 'greater' or 'less'")
    a = np.asarray(a, dtype=float)
    b = np.asarray(b, dtype=float)
    if len(a) == 0 or len(b) == 0:
        raise ValueError("both groups need at least one value")
    if n_perm < 1:
        raise ValueError("n_perm must be at least 1")
    na, nb = len(a), len(b)
    pool = np.concatenate([a, b])
    total = pool.sum()
    observed = a.mean() - b.mean()
    n_splits = math.comb(na + nb, na)
    if n_splits <= n_perm:
        idx = np.array(list(itertools.combinations(range(na + nb), na)))
        sum_a = pool[idx].sum(axis=1)
        stats = sum_a / na - (total - sum_a) / nb
        return float(_extreme(stats, observed, alternative).sum() / n_splits)
    rng = np.random.default_rng(seed)
    shuffled = rng.permuted(np.tile(pool, (n_perm, 1)), axis=1)
    sum_a = shuffled[:, :na].sum(axis=1)
    stats = sum_a / na - (total - sum_a) / nb
    return float((_extreme(stats, observed, alternative).sum() + 1) / (n_perm + 1))
