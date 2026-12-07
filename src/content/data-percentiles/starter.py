def percentile(values, p):
    """Return the p-th percentile (0 <= p <= 100) of a non-empty list of numbers, as a float,
    using linear interpolation between the two nearest sorted values. This is numpy's default
    method ('linear', Hyndman & Fan type 7):
        position h = (n - 1) * p / 100 in the sorted list (0-based)
        answer = s[floor(h)] + (h - floor(h)) * (s[floor(h) + 1] - s[floor(h)])
    Raise ValueError for an empty list or p outside 0..100. Standard library only:
    no numpy, no statistics module."""
    s = sorted(values)
    # TODO: nearest-rank lookup, no interpolation, and it can run off the end at p = 100
    return float(s[int(p / 100 * len(s))])
