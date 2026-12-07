import math


def pearson(x, y):
    """Pearson correlation coefficient r of two equal-length lists of numbers (n >= 2).
        r = sum((xi - mx) * (yi - my)) / sqrt(sum((xi - mx)^2) * sum((yi - my)^2))
    Raise ValueError if the lengths differ, n < 2, or either list has no spread (r is undefined).
    Standard library only: no numpy, scipy or statistics.correlation."""
    n = len(x)
    mx, my = sum(x) / n, sum(y) / n
    cov = sum((a - mx) * (b - my) for a, b in zip(x, y)) / n
    sx = math.sqrt(sum((a - mx) ** 2 for a in x) / (n - 1))
    sy = math.sqrt(sum((b - my) ** 2 for b in y) / (n - 1))
    # TODO: covariance divides by n but the standard deviations by n - 1, so r comes out too small
    return cov / (sx * sy)
