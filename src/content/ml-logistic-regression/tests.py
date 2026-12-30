import numpy as _np

def __data(n, d, seed):
    rng = _np.random.default_rng(seed)
    X = rng.normal(0, 1, (n, d))
    true_w = _np.linspace(-1.5, 2.0, d)
    p = 1 / (1 + _np.exp(-(X @ true_w - 0.3)))
    y = (rng.random(n) < p).astype(int)
    return X, y

def __grad(X, y, w, b, C):
    z = X @ w + b
    p = _np.where(z >= 0, 1 / (1 + _np.exp(-_np.abs(z))), _np.exp(-_np.abs(z)) / (1 + _np.exp(-_np.abs(z))))
    return _np.append(C * X.T @ (p - y) + w, C * (p - y).sum())

def t1():
    # campus placements: CGPA (centred on 7.5) and number of internships
    X = _np.array([[1.2, 1], [0.8, 2], [-0.5, 0], [-1.1, 1], [0.3, 0], [1.6, 2], [-0.2, 1], [-1.4, 0],
                   [0.9, 0], [0.1, 2], [-0.8, 2], [1.1, 1], [-0.3, 0], [0.5, 1], [-1.0, 0], [0.7, 2]])
    y = _np.array([1, 1, 0, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1])
    w, b = fit_logistic(X, y, C=1.0)
    g = __grad(X, y, _np.asarray(w, float), float(b), 1.0)
    assert _np.max(_np.abs(g)) < 1e-6, (
        "at the minimum of C * sum(log loss) + 0.5 * ||w||^2 the gradient is zero: C * X^T (p - y) + w for the weights "
        f"and C * sum(p - y) for the intercept. Largest gradient entry: {_np.max(_np.abs(g)):.2e}")
__t("Placement data: gradient is zero at the answer", t1)

def t2():
    from sklearn.linear_model import LogisticRegression
    X, y = __data(300, 4, 1)
    for C in (0.05, 1.0, 20.0):
        w, b = fit_logistic(X, y, C=C)
        ref = LogisticRegression(C=C, tol=1e-12, max_iter=10000).fit(X, y)
        assert _np.allclose(w, ref.coef_[0], atol=1e-5) and abs(b - ref.intercept_[0]) < 1e-5, (
            f"C={C}: scikit-learn's LogisticRegression (L2, intercept not penalised) gives w={ref.coef_[0].round(5)}, "
            f"b={ref.intercept_[0]:.5f}; got w={_np.round(w, 5)}, b={b:.5f}")
__t("Matches scikit-learn for C = 0.05, 1 and 20", t2)

def t3():
    X = _np.zeros((10, 2))
    y = _np.array([1, 1, 1, 1, 1, 1, 1, 1, 0, 0])
    w, b = fit_logistic(X, y, C=0.01)
    assert _np.allclose(w, 0, atol=1e-8) and abs(b - _np.log(4)) < 1e-6, (
        "with no useful features the intercept alone must match the base rate 8/10: b = log(0.8 / 0.2) = 1.386. "
        f"If the intercept were penalised, a small C would pull it towards 0. Got w={w}, b={b}")
__t("The intercept is not penalised", t3)

def t4():
    with _np.errstate(over="raise", invalid="raise", divide="raise"):
        p = predict_proba(_np.array([[1000.0], [-1000.0], [0.0]]), _np.array([1.0]), 0.0)
        assert abs(p[0] - 1) < 1e-12 and p[1] < 1e-300 + 1e-12 and abs(p[2] - 0.5) < 1e-12, (
            f"sigmoid(1000) = 1, sigmoid(-1000) = 0, sigmoid(0) = 0.5 without overflow, got {p}")
        X = _np.array([[-3.0], [-2.0], [-1.0], [1.0], [2.0], [3.0]]) * 50
        y = _np.array([0, 0, 0, 1, 1, 1])
        w, b = fit_logistic(X, y, C=1000.0)
    assert _np.all(_np.isfinite(w)) and _np.isfinite(b), "perfectly separable data still has a finite answer with L2"
    g = __grad(X, y, _np.asarray(w, float), float(b), 1000.0)
    assert _np.max(_np.abs(g)) < 1e-5, f"separable data, C=1000: gradient should be ~0, got {_np.max(_np.abs(g)):.2e}"
__t("No overflow on huge scores or separable data", t4, True)

def t5():
    for X, y in (([[1.0], [2.0]], [0, 2]), ([[1.0], [2.0]], [0]), ([[1.0], [2.0]], [0, 1])):
        try:
            fit_logistic(X, y, C=1.0 if y != [0, 1] else -1.0)
        except ValueError:
            continue
        raise AssertionError(f"fit_logistic({X}, {y}) should raise ValueError (labels not 0/1, length mismatch, or C <= 0)")
__t("Bad input", t5, True)

def t6():
    from sklearn.linear_model import LogisticRegression
    X, y = __data(4000, 10, 9)
    X[:, 3] *= 40           # one feature on a much bigger scale
    w, b = fit_logistic(X, y, C=0.5)
    ref = LogisticRegression(C=0.5, tol=1e-12, max_iter=20000).fit(X, y)
    p, q = predict_proba(X, w, b), ref.predict_proba(X)[:, 1]
    assert _np.max(_np.abs(p - q)) < 1e-5, f"4,000 rows x 10 features: probabilities differ from scikit-learn by {_np.max(_np.abs(p - q)):.2e}"
__t("4,000 rows, badly scaled feature", t6, True)
