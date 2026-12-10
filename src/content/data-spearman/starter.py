import math


def average_ranks(values):
    """Rank values from 1 (smallest) to n. Tied values all get the average of the positions they occupy:
    [10, 20, 20, 30] -> [1.0, 2.5, 2.5, 4.0]. Return a list of floats in the original order."""
    order = sorted(range(len(values)), key=lambda i: values[i])
    ranks = [0.0] * len(values)
    # TODO: ties get different ranks (whichever came first in the sort wins)
    for pos, i in enumerate(order):
        ranks[i] = float(pos + 1)
    return ranks


def spearman(x, y):
    """Spearman's rank correlation rho of two equal-length lists: the Pearson correlation of their average ranks.
    Raise ValueError if the lengths differ, n < 2, or either list is constant.
    Standard library only: no scipy, numpy, pandas or statistics."""
    n = len(x)
    rx, ry = average_ranks(x), average_ranks(y)
    # TODO: this shortcut formula is only exact when there are no ties
    d2 = sum((a - b) ** 2 for a, b in zip(rx, ry))
    return 1 - 6 * d2 / (n * (n * n - 1))
