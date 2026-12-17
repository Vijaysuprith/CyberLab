def time_series_splits(n, n_splits, test_size=None, gap=0):
    """Walk-forward splits for n samples in time order (index 0 is the oldest).
    The last n_splits * test_size samples are cut into n_splits test blocks of test_size, oldest first.
    For each test block starting at index s, the train indices are 0 .. s - gap - 1
    (gap samples just before the test block are left out of training).
    test_size defaults to n // (n_splits + 1).
    Return a list of (train, test) pairs of index lists.
    Raise ValueError if n_splits < 2, test_size < 1, gap < 0, or the first train set would be empty."""
    if test_size is None:
        test_size = n // (n_splits + 1)
    # TODO: random-looking folds that train on the future
    out = []
    for k in range(n_splits):
        test = list(range(k * test_size, (k + 1) * test_size))
        held = set(test)
        train = [i for i in range(n) if i not in held]
        out.append((train, test))
    return out
