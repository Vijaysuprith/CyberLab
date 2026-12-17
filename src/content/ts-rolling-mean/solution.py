def rolling_mean(values, window):
    if window < 1:
        raise ValueError("window must be at least 1")
    out = []
    total = 0.0
    missing = 0
    for i, v in enumerate(values):
        if v is None:
            missing += 1
        else:
            total += v
        if i >= window:
            old = values[i - window]
            if old is None:
                missing -= 1
            else:
                total -= old
        if i >= window - 1 and missing == 0:
            out.append(total / window)
        else:
            out.append(None)
    return out
