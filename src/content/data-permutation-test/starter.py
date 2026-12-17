import itertools
import math

import numpy as np


def permutation_test(a, b, n_perm=10000, alternative="two-sided", seed=0):
    """p-value for the difference in means, mean(a) - mean(b), with no scipy.
    1. observed = mean(a) - mean(b). Pool all len(a) + len(b) values.
    2. If math.comb(len(pool), len(a)) <= n_perm, run the EXACT test: try every way of choosing which
       len(a) pooled positions form group a (itertools.combinations), and
       p = (number of splits at least as extreme as observed) / (number of splits).
    3. Otherwise run n_perm random shuffles with np.random.default_rng(seed) (first len(a) values -> group a) and
       p = (number of shuffles at least as extreme + 1) / (n_perm + 1).
    "At least as extreme" (use a 1e-9 tolerance for float round-off):
       "two-sided": |stat| >= |observed|,  "greater": stat >= observed,  "less": stat <= observed.
    Raise ValueError if a or b is empty, n_perm < 1, or alternative is not one of the three."""
    a = np.asarray(a, dtype=float)
    b = np.asarray(b, dtype=float)
    observed = a.mean() - b.mean()
    pool = np.concatenate([a, b])
    rng = np.random.default_rng(seed)
    count = 0
    for _ in range(n_perm):
        s = rng.permutation(pool)
        stat = s[:len(a)].mean() - s[len(a):].mean()
        # TODO: two-sided only, no tolerance, no exact enumeration, and dividing by n_perm can return p = 0
        if abs(stat) > abs(observed):
            count += 1
    return count / n_perm
