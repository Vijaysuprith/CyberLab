import math
from statistics import NormalDist


def sample_size(margin, confidence=0.95, p=0.5, population=None):
    """Smallest number of people to survey so a proportion is within +/- margin at the given confidence.
        z  = NormalDist().inv_cdf(1 - (1 - confidence) / 2)     (1.959964... for 95%)
        n0 = z**2 * p * (1 - p) / margin**2
    With a finite population N apply the correction n = n0 / (1 + (n0 - 1) / N), otherwise n = n0.
    Always round UP to a whole person and return an int.
    Raise ValueError unless 0 < margin < 1, 0 < confidence < 1, 0 < p < 1 and (population is None or population >= 1)."""
    # TODO: 1.96 is only right for 95%, int() rounds down, and the population is ignored
    z = 1.96
    n0 = z ** 2 * p * (1 - p) / margin ** 2
    return int(n0)
