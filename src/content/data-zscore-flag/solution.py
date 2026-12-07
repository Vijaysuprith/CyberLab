import math


def zscore_flags(values, threshold=3.0):
    n = len(values)
    if n == 0:
        return []
    mean = sum(values) / n
    std = math.sqrt(sum((x - mean) ** 2 for x in values) / n)
    if std == 0:
        return []
    return [i for i, x in enumerate(values) if abs(x - mean) / std > threshold]
