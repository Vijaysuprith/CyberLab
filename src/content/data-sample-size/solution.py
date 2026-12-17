import math
from statistics import NormalDist


def sample_size(margin, confidence=0.95, p=0.5, population=None):
    if not 0 < margin < 1:
        raise ValueError("margin must be between 0 and 1")
    if not 0 < confidence < 1:
        raise ValueError("confidence must be between 0 and 1")
    if not 0 < p < 1:
        raise ValueError("p must be between 0 and 1")
    if population is not None and population < 1:
        raise ValueError("population must be at least 1")
    z = NormalDist().inv_cdf(1 - (1 - confidence) / 2)
    n = z * z * p * (1 - p) / margin ** 2
    if population is not None:
        n = n / (1 + (n - 1) / population)
    return int(math.ceil(round(n, 9)))
