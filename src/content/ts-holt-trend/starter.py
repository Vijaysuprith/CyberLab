def holt(y, alpha, beta, h=0, phi=1.0):
    """Holt's linear trend method (with an optional damping factor phi).
    Start with level l0 = y[0] and trend b0 = y[1] - y[0], then for t = 1 .. n-1:
        fitted_t = l_{t-1} + phi * b_{t-1}                       (one-step forecast made before seeing y_t)
        l_t = alpha * y_t + (1 - alpha) * (l_{t-1} + phi * b_{t-1})
        b_t = beta * (l_t - l_{t-1}) + (1 - beta) * phi * b_{t-1}
    Forecast k steps past the end: l_n + (phi + phi^2 + ... + phi^k) * b_n   (phi = 1 gives l_n + k * b_n).
    Return {"level": [n values], "trend": [n values], "fitted": [n-1 values], "forecast": [h values]}.
    Raise ValueError if len(y) < 2, alpha or beta is outside [0, 1], phi is outside (0, 1], or h < 0."""
    level, trend = [float(y[0])], [float(y[1] - y[0])]
    fitted = []
    for t in range(1, len(y)):
        fitted.append(level[-1] + trend[-1])
        level.append(alpha * y[t] + (1 - alpha) * level[-1])
        trend.append(trend[-1])        # TODO: the level ignores the trend and the trend is never updated
    forecast = [level[-1] + k * trend[-1] for k in range(1, h + 1)]
    return {"level": level, "trend": trend, "fitted": fitted, "forecast": forecast}


def fit_holt(y, alphas, betas, phi=1.0):
    """Try every (alpha, beta) in the grid and return (alpha, beta, sse) with the smallest sum of squared
    one-step errors sum((y_t - fitted_t) ** 2) for t = 1..n-1. On a tie keep the first one found
    (alphas in the outer loop)."""
    # TODO
    return alphas[0], betas[0], float("inf")
