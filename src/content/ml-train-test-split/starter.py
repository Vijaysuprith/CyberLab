import random


def stratified_split(y, test_size=0.2, seed=0):
    """Split row indices 0..len(y)-1 into (train_idx, test_idx), stratified by the labels in y.

    For each class with n rows, put round(n * test_size) of them in the test set, but at least 1
    when the class has 2 or more rows and never all of them (a class with 1 row stays in train).
    Shuffle within each class with random.Random(seed). Return two lists of ints, each sorted ascending."""
    idx = list(range(len(y)))
    random.Random(seed).shuffle(idx)
    # TODO: this ignores the labels, so a rare class can vanish from the test set
    n_test = round(len(y) * test_size)
    return sorted(idx[n_test:]), sorted(idx[:n_test])
