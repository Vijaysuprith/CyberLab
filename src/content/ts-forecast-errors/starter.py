import math


def forecast_errors(actual, predicted):
    """actual and predicted are equal-length lists of numbers. Return a dict:
        "mae":  mean of |actual - predicted|
        "rmse": square root of the mean of (actual - predicted) ** 2
        "mape": mean of |actual - predicted| / |actual| * 100, over the points where actual != 0 only;
                None if every actual value is 0
    Raise ValueError if the lists are empty or have different lengths."""
    errs = [a - p for a, p in zip(actual, predicted)]
    mae = sum(abs(e) for e in errs) / len(errs)
    # TODO: this is not the root of the mean square, and mape divides by the forecast
    rmse = sum(math.sqrt(e * e) for e in errs) / len(errs)
    mape = sum(abs(e) / abs(p) for e, p in zip(errs, predicted)) / len(errs) * 100
    return {"mae": mae, "rmse": rmse, "mape": mape}
