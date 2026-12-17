def ses(values, alpha):
    """Simple exponential smoothing.
    values: a list of numbers in time order. alpha: the smoothing weight, 0 < alpha <= 1.
    Return a list of levels, the same length as values:
        level[0] = values[0]
        level[t] = alpha * values[t] + (1 - alpha) * level[t - 1]
    Return [] for an empty list. Raise ValueError if alpha is not in (0, 1]."""
    levels = []
    for i, x in enumerate(values):
        if i == 0:
            levels.append(x)
        else:
            # TODO: the weights are the wrong way round
            levels.append((1 - alpha) * x + alpha * levels[-1])
    return levels


def ses_forecast(values, alpha, h):
    """Forecast the next h values: every forecast is the last level (a flat line)."""
    # TODO
    return [values[-1]] * h


def best_alpha(values, alphas):
    """Return the alpha from alphas with the smallest sum of squared one-step-ahead errors.
    The one-step forecast for values[t] (t >= 1) is level[t - 1]. Ties go to the smaller alpha."""
    # TODO
    return alphas[0]
