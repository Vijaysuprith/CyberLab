import math


def rolling_zscores(values, window):
    if window < 2:
        raise ValueError("window must be at least 2")
    out = [None] * len(values)
    for i in range(window, len(values)):
        win = values[i - window:i]
        mean = sum(win) / window
        std = math.sqrt(sum((v - mean) ** 2 for v in win) / (window - 1))
        diff = values[i] - mean
        if std == 0:
            out[i] = 0.0 if diff == 0 else math.copysign(math.inf, diff)
        else:
            out[i] = diff / std
    return out


def find_spikes(values, window, threshold=3.0):
    zs = rolling_zscores(values, window)
    return [i for i, z in enumerate(zs) if z is not None and abs(z) > threshold]
