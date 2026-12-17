from bisect import bisect_right


def histogram(values, n_bins, lo=None, hi=None):
    if n_bins < 1:
        raise ValueError("n_bins must be at least 1")
    values = list(values)
    if (lo is None or hi is None) and not values:
        raise ValueError("no values and no range")
    if lo is None:
        lo = min(values)
    if hi is None:
        hi = max(values)
    lo, hi = float(lo), float(hi)
    if lo > hi:
        raise ValueError("lo must not be greater than hi")
    if lo == hi:
        lo, hi = lo - 0.5, hi + 0.5
    step = (hi - lo) / n_bins
    edges = [lo + i * step for i in range(n_bins)] + [hi]
    counts = [0] * n_bins
    for x in values:
        if x < lo or x > hi:
            continue
        i = n_bins - 1 if x == hi else bisect_right(edges, x) - 1
        counts[min(i, n_bins - 1)] += 1
    return edges, counts
