def seasonal_naive(history, season, horizon):
    """Forecast the next horizon values: each forecast equals the last observed value from the same
    point in the season. Numbering values from 1, step h = 1..horizon is y[T + h] = y[T + h - season * (k + 1)],
    where T = len(history) and k = (h - 1) // season (in Python: history[T + h - season * (k + 1) - 1]). Return a list of horizon numbers.
    Raise ValueError if season < 1, horizon < 0, or len(history) < season."""
    # TODO: only works while horizon <= season
    return list(history[-season:][:horizon])


def backtest(series, season, test_len):
    """Hold out the last test_len values, forecast them from the rest with
    (a) the naive method (repeat the last training value) and (b) seasonal_naive, and return
    {"naive": MAE, "seasonal_naive": MAE} (mean absolute error against the held-out values).
    Raise ValueError if test_len < 1 or fewer than season values are left for training."""
    train, test = series[:-test_len], series[-test_len:]
    naive = [train[-1]] * test_len
    snaive = seasonal_naive(train, season, test_len)
    mae = lambda f: sum(abs(a - b) for a, b in zip(test, f)) / test_len
    return {"naive": mae(naive), "seasonal_naive": mae(snaive)}
