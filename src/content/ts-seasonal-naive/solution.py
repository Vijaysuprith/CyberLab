def seasonal_naive(history, season, horizon):
    if season < 1:
        raise ValueError("season must be at least 1")
    if horizon < 0:
        raise ValueError("horizon cannot be negative")
    if len(history) < season:
        raise ValueError("need at least one full season of history")
    last = list(history[-season:])
    return [last[j % season] for j in range(horizon)]


def backtest(series, season, test_len):
    if test_len < 1:
        raise ValueError("test_len must be at least 1")
    if len(series) - test_len < season:
        raise ValueError("not enough training data")
    train, test = list(series[:-test_len]), list(series[-test_len:])
    naive = [train[-1]] * test_len
    snaive = seasonal_naive(train, season, test_len)

    def mae(f):
        return sum(abs(a - b) for a, b in zip(test, f)) / test_len

    return {"naive": mae(naive), "seasonal_naive": mae(snaive)}
