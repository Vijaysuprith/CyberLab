def rolling_mean(values, window):
    """Trailing rolling mean. Return a list the same length as values where item i is the mean of
    values[i - window + 1 .. i]. Items with fewer than window values before them are None, and so is
    any item whose window contains a None (a missing reading). Do not modify values.
    It must handle 200,000 values quickly: keep a running sum instead of re-adding the window each time.
    Raise ValueError if window < 1."""
    out = []
    for i in range(len(values)):
        # TODO: the first window - 1 items average fewer values, and missing readings are silently skipped
        chunk = [v for v in values[max(0, i - window + 1): i + 1] if v is not None]
        out.append(sum(chunk) / len(chunk) if chunk else None)
    return out
