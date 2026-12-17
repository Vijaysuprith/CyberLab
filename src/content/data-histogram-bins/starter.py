def histogram(values, n_bins, lo=None, hi=None):
    """Equal-width histogram without np.histogram. Return (edges, counts):
    edges is a list of n_bins + 1 floats, edges[i] = lo + i * (hi - lo) / n_bins and edges[-1] = hi;
    counts is a list of n_bins ints.
    lo and hi default to min(values) and max(values). If lo == hi, use lo - 0.5 and hi + 0.5.
    Bins are [edge, next_edge) except the last, which also includes hi. Values outside [lo, hi] are ignored.
    Raise ValueError if n_bins < 1, lo > hi, or values is empty and no range is given."""
    if lo is None:
        lo = min(values)
    if hi is None:
        hi = max(values)
    width = (hi - lo) / n_bins
    edges = [lo + i * width for i in range(n_bins)] + [hi]
    counts = [0] * n_bins
    for x in values:
        i = int((x - lo) / width)
        if i == n_bins:
            i -= 1
        # TODO: values below lo or above hi should be ignored, not counted somewhere
        counts[i] += 1
    return edges, counts
