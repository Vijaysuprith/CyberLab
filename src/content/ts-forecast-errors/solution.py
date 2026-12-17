import math


def forecast_errors(actual, predicted):
    if len(actual) == 0 or len(actual) != len(predicted):
        raise ValueError("need two non-empty lists of the same length")
    errs = [a - p for a, p in zip(actual, predicted)]
    n = len(errs)
    mae = sum(abs(e) for e in errs) / n
    rmse = math.sqrt(sum(e * e for e in errs) / n)
    pct = [abs(e) / abs(a) * 100 for e, a in zip(errs, actual) if a != 0]
    mape = sum(pct) / len(pct) if pct else None
    return {"mae": mae, "rmse": rmse, "mape": mape}
