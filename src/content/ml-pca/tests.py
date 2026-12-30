import numpy as _np

def __signfix(C):
    C = _np.array(C, dtype=float)
    for i in range(len(C)):
        j = _np.argmax(_np.abs(C[i]))
        if C[i, j] < 0:
            C[i] = -C[i]
    return C

def __marks(n, seed):
    # marks in 6 subjects: maths, physics and programming move together; so do English, economics and design
    rng = _np.random.default_rng(seed)
    quant = rng.normal(0, 1, n)
    verbal = rng.normal(0, 1, n)
    M = _np.column_stack([quant, quant * 0.9, quant * 0.8 + verbal * 0.2, verbal, verbal * 0.7, verbal * 0.3 + quant * 0.3])
    return 60 + 12 * M + rng.normal(0, 3, (n, 6))

def t1():
    X = _np.array([[2.5, 2.4], [0.5, 0.7], [2.2, 2.9], [1.9, 2.2], [3.1, 3.0], [2.3, 2.7], [2.0, 1.6], [1.0, 1.1], [1.5, 1.6], [1.1, 0.9]])
    m = pca_fit(X, 2)
    vals, vecs = _np.linalg.eigh(_np.cov(X.T))
    order = vals.argsort()[::-1]
    assert _np.allclose(m["explained_variance"], vals[order]), (
        f"explained variance = eigenvalues of the sample covariance (divide by n - 1), largest first: {vals[order]}; got {m['explained_variance']}")
    assert _np.allclose(m["components"], __signfix(vecs[:, order].T)), (
        f"components are the unit eigenvectors as ROWS, largest |entry| made positive: {__signfix(vecs[:, order].T)}; got {m['components']}")
    assert _np.allclose(m["mean"], X.mean(axis=0)), "store the column means"
__t("Ten points in 2-D, against the covariance matrix", t1)

def t2():
    from sklearn.decomposition import PCA
    X = __marks(200, 1)
    m = pca_fit(X, 3)
    ref = PCA(n_components=3, svd_solver="full").fit(X)
    assert _np.allclose(m["explained_variance"], ref.explained_variance_), f"expected {ref.explained_variance_}, got {m['explained_variance']}"
    assert _np.allclose(m["explained_variance_ratio"], ref.explained_variance_ratio_), "ratio = component variance / total variance"
    assert _np.allclose(m["components"], __signfix(ref.components_)), "components must match scikit-learn's PCA up to the sign rule"
    Z = transform(m, X)
    assert Z.shape == (200, 3) and _np.allclose(Z, (X - X.mean(axis=0)) @ __signfix(ref.components_).T), (
        "transform = (X - mean) @ components.T, giving one row of 3 scores per student")
__t("Six subjects, matches scikit-learn's PCA", t2)

def t3():
    from sklearn.decomposition import PCA
    X = __marks(200, 1)
    for frac in (0.5, 0.8, 0.95):
        m = pca_fit(X, frac)
        k = PCA(n_components=frac, svd_solver="full").fit(X).n_components_
        assert len(m["components"]) == k, (
            f"n_components={frac}: keep the fewest components whose cumulative variance share exceeds {frac}: {k}; got {len(m['components'])}")
__t("Keep enough components for a share of the variance", t3)

def t4():
    X = __marks(120, 4) + 1000.0
    full = pca_fit(X, 6)
    assert _np.allclose(inverse_transform(full, transform(full, X)), X), "with every component, inverse_transform(transform(X)) gives X back"
    m = pca_fit(X, 2)
    R = inverse_transform(m, transform(m, X))
    err = ((X - R) ** 2).sum()
    want = full["explained_variance"][2:].sum() * (len(X) - 1)
    assert abs(err - want) < 1e-6 * want, (
        f"the squared reconstruction error equals (n - 1) * the variance of the dropped components: {want:.4f}; got {err:.4f}. "
        "(Forgetting to centre on the mean makes the first component point at the mean instead.)")
__t("Reconstruction error = variance thrown away", t4, True)

def t5():
    for args in (([[1.0, 2.0]], 1), ([[1.0, 2.0], [3.0, 4.0]], 3), ([[1.0, 2.0], [3.0, 4.0]], 0), ([[1.0, 2.0], [3.0, 4.0]], 1.5),
                 ([[5.0, 5.0], [5.0, 5.0]], 1)):
        try:
            pca_fit(*args)
        except ValueError:
            continue
        raise AssertionError(f"pca_fit{args} should raise ValueError")
__t("Bad input", t5, True)

def t6():
    from sklearn.decomposition import PCA
    rng = _np.random.default_rng(6)
    X = rng.normal(0, 1, (2000, 50)) @ rng.normal(0, 1, (50, 50)) + rng.normal(5, 2, 50)
    m = pca_fit(X, 10)
    ref = PCA(n_components=10, svd_solver="full").fit(X)
    assert _np.allclose(m["explained_variance"], ref.explained_variance_, rtol=1e-8), "2,000 x 50: explained variance differs from scikit-learn"
    assert _np.allclose(m["components"], __signfix(ref.components_), atol=1e-8), "2,000 x 50: components differ from scikit-learn"
__t("2,000 rows x 50 features", t6, True)
