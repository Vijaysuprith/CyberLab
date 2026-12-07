import math


def std_dev(values, sample=True):
    n = len(values)
    if n < (2 if sample else 1):
        raise ValueError("not enough values")
    mean = sum(values) / n
    ss = sum((x - mean) ** 2 for x in values)
    return math.sqrt(ss / (n - 1 if sample else n))
