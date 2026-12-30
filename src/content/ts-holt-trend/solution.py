def holt(y, alpha, beta, h=0, phi=1.0):
    y = [float(v) for v in y]
    if len(y) < 2:
        raise ValueError("need at least 2 observations")
    if not (0 <= alpha <= 1 and 0 <= beta <= 1 and 0 < phi <= 1):
        raise ValueError("alpha and beta must be in [0, 1] and phi in (0, 1]")
    if h < 0:
        raise ValueError("h must be >= 0")
    level, trend = [y[0]], [y[1] - y[0]]
    fitted = []
    for t in range(1, len(y)):
        l, b = level[-1], trend[-1]
        fitted.append(l + phi * b)
        new_l = alpha * y[t] + (1 - alpha) * (l + phi * b)
        new_b = beta * (new_l - l) + (1 - beta) * phi * b
        level.append(new_l)
        trend.append(new_b)
    forecast = []
    damp = 0.0
    for k in range(1, h + 1):
        damp += phi ** k
        forecast.append(level[-1] + damp * trend[-1])
    return {"level": level, "trend": trend, "fitted": fitted, "forecast": forecast}


def sse(y, alpha, beta, phi=1.0):
    fit = holt(y, alpha, beta, 0, phi)["fitted"]
    return sum((float(a) - f) ** 2 for a, f in zip(y[1:], fit))


def fit_holt(y, alphas, betas, phi=1.0):
    best = None
    for a in alphas:
        for b in betas:
            e = sse(y, a, b, phi)
            if best is None or e < best[2]:
                best = (a, b, e)
    if best is None:
        raise ValueError("empty grid")
    return best
