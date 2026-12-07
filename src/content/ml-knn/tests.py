import numpy as _np

def t1():
    X = [[1, 1], [1, 2], [2, 1], [8, 8], [8, 9], [9, 8], [1.5, 7.5]]
    y = ["hostel", "hostel", "hostel", "day", "day", "day", "hostel"]
    got = knn_predict(X, y, [[2.5, 6.5], [7, 7]], k=3)
    assert list(got) == ["hostel", "day"], f"[2.5, 6.5] sits nearest the hostel points and [7, 7] nearest the day points: expected ['hostel', 'day'], got {list(got)}"
__t("Two clusters, k=3", t1)

def t2():
    X = [[0, 0], [1, 0], [2, 0], [3, 0], [10, 0]]
    y = ["a", "b", "b", "b", "a"]
    got = knn_predict(X, y, [[0.2, 0]], k=3)
    assert list(got) == ["b"], f"the nearest point is 'a', but 2 of the 3 nearest are 'b'; majority wins. Got {list(got)}"
__t("Majority vote beats the single nearest point", t2)

def t3():
    X = [[0], [1], [3], [4]]
    y = ["a", "b", "b", "a"]
    got = knn_predict(X, y, [[0.4]], k=4)
    assert list(got) == ["a"], f"2-2 tie: the closest of the tied labels is 'a' at distance 0.4. Got {list(got)}"
    got = knn_predict([[0], [2]], ["x", "y"], [[1]], k=1)
    assert list(got) == ["x"], f"equal distances: the earlier training row wins. Got {list(got)}"
__t("Ties are broken by distance, then by row order", t3)

def t4():
    r = _np.random.default_rng(0)
    X = r.normal(size=(30, 3)); y = list(r.integers(0, 3, 30))
    got = knn_predict(X, y, X, k=1)
    assert list(got) == y, "with k=1 each training point's nearest neighbour is itself"
__t("k=1 on the training data returns the labels", t4, True)

def t5():
    from sklearn.neighbors import KNeighborsClassifier
    r = _np.random.default_rng(42)
    X = _np.vstack([r.normal(0, 1.2, (250, 4)), r.normal(1.5, 1.2, (250, 4))]); y = _np.array([0] * 250 + [1] * 250)
    Xt = r.normal(0.75, 1.5, (200, 4))
    ref = KNeighborsClassifier(n_neighbors=5).fit(X, y).predict(Xt)
    got = _np.asarray(knn_predict(X, y, Xt, k=5))
    assert len(got) == 200, f"expected 200 predictions, got {len(got)}"
    agree = (got == ref).mean()
    assert agree == 1.0, f"should agree with sklearn KNeighborsClassifier(n_neighbors=5) on every point; agreed on {agree:.0%}"
__t("Agrees with sklearn on 500 x 200 points", t5, True)

def t6():
    assert "sklearn" not in __src, "write the neighbour search yourself; the tests compare against sklearn"
__t("Written without sklearn", t6, True)
