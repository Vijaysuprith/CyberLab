import numpy as _np

def __hostel(n, seed):
    # mess complaints: (temperature of the dal in C, minutes waited, rupees spent at the canteen after)
    rng = _np.random.default_rng(seed)
    y = rng.choice(["fine", "cold", "late"], size=n, p=[0.6, 0.25, 0.15])
    centre = {"fine": (62, 8, 20), "cold": (38, 10, 60), "late": (58, 35, 90)}
    spread = {"fine": (5, 3, 10), "cold": (6, 4, 25), "late": (7, 9, 30)}
    X = _np.array([rng.normal(centre[c], spread[c]) for c in y])
    return X, y

def t1():
    X = _np.array([[1.0, 2.0], [1.2, 1.8], [0.8, 2.2], [3.0, 0.5], [3.2, 0.7], [2.8, 0.3], [3.1, 0.4], [2.9, 0.6]])
    y = _np.array(["a", "a", "a", "b", "b", "b", "b", "b"])
    m = fit_gnb(X, y)
    assert list(m["classes"]) == ["a", "b"], f"classes sorted: ['a', 'b'], got {list(m['classes'])}"
    assert _np.allclose(m["priors"], [3 / 8, 5 / 8]), f"priors are class frequencies 3/8 and 5/8, got {m['priors']}"
    assert _np.allclose(m["means"], [[1.0, 2.0], [3.0, 0.5]]), f"per-class feature means, got {m['means']}"
    eps = 1e-9 * X.var(axis=0).max()
    want = _np.array([X[:3].var(axis=0), X[3:].var(axis=0)]) + eps
    assert _np.allclose(m["vars"], want, rtol=1e-12, atol=0), (
        "per-class POPULATION variance (divide by the count, ddof=0) plus epsilon = var_smoothing * the largest variance "
        f"of any feature over all rows. Expected {want}, got {m['vars']}")
__t("Priors, means and smoothed variances", t1)

def t2():
    from sklearn.naive_bayes import GaussianNB
    X, y = __hostel(300, 1)
    m = fit_gnb(X, y)
    ref = GaussianNB().fit(X, y)
    assert _np.allclose(m["means"], ref.theta_) and _np.allclose(m["vars"], ref.var_, rtol=1e-10), (
        "means and variances must match scikit-learn's GaussianNB theta_ and var_")
    lp = predict_log_proba(m, X[:50])
    want = ref.predict_log_proba(X[:50])
    assert _np.allclose(lp, want, atol=1e-8), f"log posteriors differ from scikit-learn by up to {_np.max(_np.abs(lp - want)):.2e}"
    assert list(predict(m, X[:50])) == list(ref.predict(X[:50])), "predictions must match scikit-learn"
__t("Mess complaints: matches scikit-learn's GaussianNB", t2)

def t3():
    X, y = __hostel(300, 1)
    m = fit_gnb(X, y)
    far = _np.array([[500.0, 900.0, 4000.0], [-300.0, 0.0, 5.0]])
    lp = predict_log_proba(m, far)
    assert _np.all(_np.isfinite(lp)), (
        f"a point far from every class makes each likelihood underflow to 0.0 if you multiply densities; stay in "
        f"log space and normalise with log-sum-exp. Got {lp}")
    assert _np.allclose(_np.exp(lp).sum(axis=1), 1.0), "posteriors must sum to 1 in every row"
__t("Far-away points: log space and log-sum-exp", t3)

def t4():
    X = _np.array([[1.0, 5.0], [1.0, 6.0], [1.0, 7.0], [2.0, 1.0], [2.0, 2.0]])
    y = _np.array([0, 0, 0, 1, 1])
    m = fit_gnb(X, y)
    assert _np.all(m["vars"] > 0), "a feature that is constant inside a class gets variance epsilon, never 0"
    lp = predict_log_proba(m, _np.array([[1.0, 6.0], [2.0, 1.5]]))
    assert _np.all(_np.isfinite(lp)) and list(predict(m, [[1.0, 6.0], [2.0, 1.5]])) == [0, 1], (
        f"var_smoothing keeps constant features usable: expected [0, 1] and finite log posteriors, got {lp}")
__t("Constant features inside a class", t4, True)

def t5():
    for args in (([[1.0], [2.0]], [0]), ([1.0, 2.0], [0, 1]), ([], [])):
        try:
            fit_gnb(*args)
        except ValueError:
            continue
        raise AssertionError(f"fit_gnb{args} should raise ValueError (X must be 2-D with one row per label)")
__t("Bad input", t5, True)

def t6():
    from sklearn.naive_bayes import GaussianNB
    X, y = __hostel(5000, 7)
    X = X * _np.array([1.0, 1e3, 1e-3])
    m = fit_gnb(X, y, var_smoothing=1e-6)
    ref = GaussianNB(var_smoothing=1e-6).fit(X, y)
    assert _np.allclose(predict_log_proba(m, X), ref.predict_log_proba(X), atol=1e-7), "5,000 rows with features on wildly different scales"
    assert (predict(m, X) == ref.predict(X)).all(), "predictions on 5,000 rows must match scikit-learn"
__t("5,000 rows, mixed scales, var_smoothing=1e-6", t6, True)
