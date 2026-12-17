def time_series_splits(n, n_splits, test_size=None, gap=0):
    if n_splits < 2:
        raise ValueError("n_splits must be at least 2")
    if test_size is None:
        test_size = n // (n_splits + 1)
    if test_size < 1 or gap < 0:
        raise ValueError("test_size must be >= 1 and gap >= 0")
    first = n - n_splits * test_size
    if first - gap <= 0:
        raise ValueError("not enough samples for this many splits")
    out = []
    for s in range(first, n, test_size):
        out.append((list(range(0, s - gap)), list(range(s, s + test_size))))
    return out
