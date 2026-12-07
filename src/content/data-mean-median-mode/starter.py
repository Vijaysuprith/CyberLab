def centre(values):
    """Return {"mean": float, "median": float, "modes": [...]} for a non-empty list of numbers.

    mean   = sum / count
    median = middle value of the sorted data (average of the two middle values when the count is even)
    modes  = every value that appears the most times, sorted ascending
    Raise ValueError for an empty list. Do not change the list you are given.
    Standard library only, and no statistics module."""
    n = len(values)
    mean = sum(values) / n
    # TODO: the data is not sorted, and an even count has two middle values
    median = values[n // 2]
    # TODO: max() picks only one value, even when several are tied
    modes = [max(set(values), key=values.count)]
    return {"mean": mean, "median": float(median), "modes": modes}
