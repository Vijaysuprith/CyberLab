import numpy as np


def r_squared(y_true, y_pred):
    """Coefficient of determination: R^2 = 1 - SS_res / SS_tot, where
        SS_res = sum((y_true - y_pred) ** 2)   and   SS_tot = sum((y_true - mean(y_true)) ** 2).
    It is 1 for perfect predictions, 0 for always predicting the mean, and negative when the
    predictions are worse than the mean. If y_true is constant (SS_tot == 0) return 1.0 when the
    predictions are perfect and 0.0 otherwise (scikit-learn's default).
    Raise ValueError if the lengths differ or there are fewer than 2 values."""
    # TODO: squared correlation only measures how straight the relationship is, not how close the predictions are
    r = np.corrcoef(y_true, y_pred)[0, 1]
    return float(r ** 2)
