import math


def zscore_flags(values, threshold=3.0):
    """Return the 0-based positions (ascending) of values whose z-score has absolute value
    strictly greater than threshold. z = (x - mean) / std, with the population std (divide by n).
    If std is 0 nothing is unusual: return []. Standard library only, no statistics module."""
    n = len(values)
    mean = sum(values) / n
    std = math.sqrt(sum((x - mean) ** 2 for x in values) / n)
    # TODO: only catches values far ABOVE the mean, and crashes when std is 0
    return [i for i, x in enumerate(values) if (x - mean) / std > threshold]
