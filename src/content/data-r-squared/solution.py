def r_squared(y_true, y_pred):
    y = [float(v) for v in y_true]
    p = [float(v) for v in y_pred]
    if len(y) != len(p):
        raise ValueError("y_true and y_pred must have the same length")
    if len(y) < 2:
        raise ValueError("need at least two values")
    mean = sum(y) / len(y)
    ss_res = sum((a - b) ** 2 for a, b in zip(y, p))
    ss_tot = sum((a - mean) ** 2 for a in y)
    if ss_tot == 0:
        return 1.0 if ss_res == 0 else 0.0
    return 1.0 - ss_res / ss_tot
