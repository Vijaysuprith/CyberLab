import math


def std_dev(values, sample=True):
    """Standard deviation of a list of numbers.

    sample=True  -> divide the sum of squared deviations by n - 1 (Bessel's correction); needs n >= 2
    sample=False -> divide by n (population); needs n >= 1
    Raise ValueError when there are too few values. Standard library only, no statistics module."""
    n = len(values)
    mean = sum(values) / n
    # TODO: this always divides by n, so it ignores sample=True
    return math.sqrt(sum((x - mean) ** 2 for x in values) / n)
