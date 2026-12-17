def ses(values, alpha):
    if not 0 < alpha <= 1:
        raise ValueError("alpha must be in (0, 1]")
    levels = []
    for x in values:
        if not levels:
            levels.append(float(x))
        else:
            levels.append(alpha * x + (1 - alpha) * levels[-1])
    return levels


def ses_forecast(values, alpha, h):
    if not values:
        raise ValueError("need at least one value")
    last = ses(values, alpha)[-1]
    return [last] * h


def best_alpha(values, alphas):
    best, best_sse = None, None
    for a in sorted(alphas):
        lv = ses(values, a)
        sse = sum((values[t] - lv[t - 1]) ** 2 for t in range(1, len(values)))
        if best_sse is None or sse < best_sse - 1e-12:
            best, best_sse = a, sse
    return best
