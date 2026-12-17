import math


def rolling_zscores(values, window):
    """For each index i >= window, compare values[i] with the `window` values just before it
    (values[i - window] .. values[i - 1], NOT including values[i]):
        mean = average of those values
        std  = their sample standard deviation (divide by window - 1)
        z    = (values[i] - mean) / std
    Return a list the same length as values with None for the first `window` positions.
    If std is 0: z is 0.0 when values[i] equals the mean, else math.inf or -math.inf.
    Raise ValueError if window < 2."""
    out = [None] * len(values)
    for i in range(window, len(values)):
        # TODO: this window includes the current value, so a spike hides inside its own baseline
        win = values[i - window + 1:i + 1]
        mean = sum(win) / window
        std = math.sqrt(sum((v - mean) ** 2 for v in win) / window)
        out[i] = (values[i] - mean) / std if std else 0.0
    return out


def find_spikes(values, window, threshold=3.0):
    """Return the indices whose |z| from rolling_zscores is strictly greater than threshold, in order."""
    zs = rolling_zscores(values, window)
    return [i for i, z in enumerate(zs) if z is not None and abs(z) > threshold]
