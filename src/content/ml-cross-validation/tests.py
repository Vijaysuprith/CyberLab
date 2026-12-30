import numpy as _np

class _Nearest1:
    """1-nearest-neighbour classifier: tiny and sensitive to how features are scaled."""
    def fit(self, X, y):
        self.X, self.y = _np.asarray(X, float), _np.asarray(y)
        return self
    def predict(self, X):
        d = ((_np.asarray(X, float)[:, None, :] - self.X[None, :, :]) ** 2).sum(axis=2)
        return self.y[d.argmin(axis=1)]

def __drift(n, seed):
    # attendance %, hours on the library Wi-Fi, and a late-joining batch whose Wi-Fi hours are logged in minutes
    rng = _np.random.default_rng(seed)
    y = (rng.random(n) < 0.5).astype(int)
    a = rng.normal(70 + 12 * y, 9)
    b = rng.normal(3 + 1.5 * y, 1.2)
    b[int(n * 0.8):] *= 60
    return _np.column_stack([a, b]), y

def t1():
    from sklearn.model_selection import KFold
    folds = kfold_indices(10, 3)
    tests = [list(map(int, te)) for _, te in folds]
    assert tests == [[0, 1, 2, 3], [4, 5, 6], [7, 8, 9]], (
        f"10 rows, 3 folds: sizes 4, 3, 3 (the first 10 % 3 = 1 fold gets the extra row), in order. Got {tests}")
    for (tr, te), (rtr, rte) in zip(kfold_indices(17, 5), KFold(5).split(_np.zeros(17))):
        assert list(tr) == list(rtr) and list(te) == list(rte), f"must match scikit-learn's KFold(5): {list(rte)} vs {list(te)}"
__t("Fold sizes match KFold", t1)

def t2():
    n, k = 103, 10
    seen = []
    for tr, te in kfold_indices(n, k):
        assert len(set(tr) & set(te)) == 0, "a row cannot be in train and test of the same fold"
        assert len(tr) + len(te) == n, "train + test must cover every row"
        seen += list(te)
    assert sorted(seen) == list(range(n)), "every row must be tested exactly once across the folds"
__t("Every row is tested exactly once", t2)

def t3():
    from sklearn.model_selection import KFold, cross_val_score
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    from sklearn.neighbors import NearestCentroid
    X, y = __drift(60, 2)
    got = cv_accuracy(NearestCentroid, X, y, k=5)
    want = cross_val_score(make_pipeline(StandardScaler(), NearestCentroid()), X, y, cv=KFold(5))
    assert _np.allclose(got, want), (
        f"the scaler must be fitted on the training rows of each fold only, exactly like a scikit-learn Pipeline inside "
        f"cross_val_score: expected {list(want.round(4))}, got {[round(g, 4) for g in got]}")
__t("Scaling inside each fold, like a Pipeline", t3)

def t4():
    calls = []
    def make():
        calls.append(1)
        return _Nearest1()
    X = _np.array([[1, 5, 0], [2, 5, 1], [8, 5, 9], [9, 5, 8], [1.5, 5, 0.5], [8.5, 5, 8.5]], float)
    y = _np.array([0, 0, 1, 1, 0, 1])
    got = cv_accuracy(make, X, y, k=3)
    assert len(calls) == 3, f"build a fresh model for every fold (make_model called {len(calls)} times, expected 3)"
    assert all(_np.isfinite(got)) and _np.allclose(got, [1.0, 1.0, 1.0]), (
        f"the middle feature is constant (std 0): divide by 1 instead of 0, so no NaNs. Expected [1, 1, 1], got {got}")
__t("Constant feature and a fresh model per fold", t4, True)

def t5():
    for args in ((5, 1), (5, 6), (3, 0)):
        try:
            kfold_indices(*args)
        except ValueError:
            continue
        raise AssertionError(f"kfold_indices{args} should raise ValueError (need 2 <= k <= n)")
    try:
        cv_accuracy(_Nearest1, [[1], [2], [3]], [0, 1], k=2)
    except ValueError:
        pass
    else:
        raise AssertionError("cv_accuracy with 3 rows and 2 labels should raise ValueError")
__t("Bad k and mismatched lengths", t5, True)

def t6():
    from sklearn.model_selection import KFold, cross_val_score
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import StandardScaler
    from sklearn.neighbors import NearestCentroid
    X, y = __drift(3000, 9)
    got = cv_accuracy(NearestCentroid, X, y, k=10)
    want = cross_val_score(make_pipeline(StandardScaler(), NearestCentroid()), X, y, cv=KFold(10))
    assert _np.allclose(got, want), f"3,000 rows, 10 folds: expected {list(want.round(4))}, got {[round(g, 4) for g in got]}"
    raw = cv_accuracy(NearestCentroid, X, y, k=10, scale=False)
    want_raw = cross_val_score(NearestCentroid(), X, y, cv=KFold(10))
    assert _np.allclose(raw, want_raw), "scale=False must use the raw features"
__t("3,000 rows, 10 folds", t6, True)
