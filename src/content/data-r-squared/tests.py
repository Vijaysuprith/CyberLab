import numpy as _np

Y = [62, 70, 75, 81, 88, 94]   # mess bill in Rs per day over six months

def t1():
    got = r_squared(Y, Y)
    assert abs(got - 1.0) < 1e-12, f"perfect predictions give R^2 = 1, got {got}"
    m = sum(Y) / len(Y)
    got = r_squared(Y, [m] * len(Y))
    assert abs(got) < 1e-12, f"always predicting the mean ({m:.2f}) gives R^2 = 0, got {got}"
__t("Perfect model and the mean model", t1)

def t2():
    pred = [64, 68, 77, 80, 86, 97]
    got = r_squared(Y, pred)
    ss_res = sum((a - b) ** 2 for a, b in zip(Y, pred))
    m = sum(Y) / 6
    ss_tot = sum((a - m) ** 2 for a in Y)
    want = 1 - ss_res / ss_tot
    assert abs(got - want) < 1e-9, f"SS_res = {ss_res}, SS_tot = {ss_tot:.3f}, so R^2 = {want:.5f}; got {got:.5f}"
__t("A reasonable model", t2)

def t3():
    pred = [v + 10 for v in Y]
    got = r_squared(Y, pred)
    assert got < 0.5, (
        f"every prediction is Rs 10 too high. The correlation is still perfect (r^2 = 1), but R^2 must punish the error: "
        f"1 - 600 / {sum((a - sum(Y) / 6) ** 2 for a in Y):.1f} = {1 - 600 / sum((a - sum(Y) / 6) ** 2 for a in Y):.4f}. Got {got:.4f}")
__t("Predictions that are all off by Rs 10", t3)

def t4():
    pred = list(reversed(Y))
    got = r_squared(Y, pred)
    assert got < -2, f"predicting the trend backwards is far worse than the mean, so R^2 is strongly negative; got {got:.4f}"
__t("Worse than the mean gives a negative score", t4)

def t5():
    got = r_squared([5, 5, 5], [5, 5, 5])
    assert got == 1.0, f"constant y_true, perfect predictions: return 1.0 (no division by zero), got {got}"
    got = r_squared([5, 5, 5], [5, 5, 6])
    assert got == 0.0, f"constant y_true, imperfect predictions: return 0.0, got {got}"
    for a, b in (([1, 2, 3], [1, 2]), ([4], [4]), ([], [])):
        try:
            r_squared(a, b)
        except ValueError:
            continue
        raise AssertionError(f"r_squared({a}, {b}) should raise ValueError")
__t("Constant targets and bad input", t5, True)

def t6():
    rng = _np.random.default_rng(8)
    y = rng.normal(200, 30, 20000)
    p = 0.8 * y + 45 + rng.normal(0, 10, 20000)
    got = r_squared(y.tolist(), p.tolist())
    want = 1 - ((y - p) ** 2).sum() / ((y - y.mean()) ** 2).sum()
    assert abs(got - want) < 1e-9, f"20,000 predictions: expected {want:.6f}, got {got:.6f}"
    r2 = _np.corrcoef(y, p)[0, 1] ** 2
    assert abs(got - r2) > 0.01, "R^2 of a biased model is not the squared correlation"
__t("20,000 biased predictions", t6, True)
