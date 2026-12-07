import numpy as _np

def t1():
    data = [[0, 0], [0, 0], [1, 1], [1, 1]]
    s = MyStandardScaler().fit(data)
    out = s.transform(data)
    assert _np.allclose(s.mean_, [0.5, 0.5]), f"mean_ should be [0.5, 0.5], got {s.mean_}"
    assert _np.allclose(out, [[-1, -1], [-1, -1], [1, 1], [1, 1]]), f"expected rows of -1 and +1 (std 0.5), got {out.tolist()}"
    assert _np.allclose(s.transform([[2, 2]]), [[3, 3]]), "new value 2 should become (2 - 0.5) / 0.5 = 3"
__t("The scikit-learn docs example", t1)

def t2():
    from sklearn.preprocessing import StandardScaler
    r = _np.random.default_rng(0)
    X = _np.column_stack([r.normal(170, 8, 40), r.normal(65000, 15000, 40), r.integers(0, 5, 40)])
    mine = MyStandardScaler().fit(X); ref = StandardScaler().fit(X)
    assert _np.allclose(mine.mean_, ref.mean_), "mean_ differs from sklearn"
    assert _np.allclose(mine.scale_, ref.scale_), f"scale_ differs from sklearn: {mine.scale_} vs {ref.scale_}. sklearn uses the population std (ddof=0)"
    assert _np.allclose(mine.transform(X), ref.transform(X)), "transformed values differ from sklearn"
__t("Matches sklearn StandardScaler", t2)

def t3():
    from sklearn.preprocessing import StandardScaler
    r = _np.random.default_rng(1)
    train = r.normal(50, 10, size=(30, 3)); test = r.normal(60, 10, size=(10, 3))
    mine = MyStandardScaler().fit(train)
    assert _np.allclose(mine.transform(test), StandardScaler().fit(train).transform(test)), "transform must reuse the training mean and std, not refit on the test data"
__t("Test data is scaled with training statistics", t3)

def t4():
    X = [[5.0, 1.0], [5.0, 2.0], [5.0, 3.0]]
    out = MyStandardScaler().fit_transform(X)
    assert not _np.isnan(out).any(), "a constant column must not produce NaN (0 / 0)"
    assert _np.allclose(out[:, 0], 0) and _np.allclose(MyStandardScaler().fit(X).scale_[0], 1.0), "a constant column becomes all zeros, with scale_ 1.0 as in sklearn"
__t("Constant column does not divide by zero", t4, True)

def t5():
    s = MyStandardScaler()
    assert s.fit([[1.0], [3.0]]) is s, "fit should return self so calls can be chained"
    X = [[1.0, 10.0], [2.0, 20.0], [4.0, 40.0]]
    assert _np.allclose(MyStandardScaler().fit_transform(X), MyStandardScaler().fit(X).transform(X)), "fit_transform must equal fit then transform"
__t("fit returns self; fit_transform agrees", t5, True)

def t6():
    r = _np.random.default_rng(2)
    X = r.exponential(3.0, size=(5000, 6)) * _np.array([1, 10, 100, 1000, 0.1, 5])
    out = MyStandardScaler().fit_transform(X)
    assert _np.allclose(out.mean(axis=0), 0, atol=1e-9) and _np.allclose(out.std(axis=0), 1), "every column should end with mean 0 and std 1"
__t("5,000 rows end with mean 0 and std 1", t6, True)

def t7():
    assert "sklearn" not in __src, "write the scaler yourself with numpy; the tests compare it against sklearn"
__t("Written without sklearn", t7, True)
