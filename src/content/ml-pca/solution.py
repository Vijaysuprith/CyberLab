import numpy as np


def pca_fit(X, n_components):
    X = np.asarray(X, dtype=float)
    if X.ndim != 2 or X.shape[0] < 2:
        raise ValueError("X must be 2-D with at least 2 rows")
    n, d = X.shape
    mean = X.mean(axis=0)
    Xc = X - mean
    _, s, Vt = np.linalg.svd(Xc, full_matrices=False)
    var = s ** 2 / (n - 1)
    total = var.sum()
    if total == 0:
        raise ValueError("every column is constant")
    ratio = var / total
    max_k = min(n, d)
    if isinstance(n_components, float):
        if not 0 < n_components < 1:
            raise ValueError("a float n_components must be in (0, 1)")
        # smallest k whose cumulative share of variance exceeds n_components
        k = min(int(np.searchsorted(np.cumsum(ratio), n_components, side="right") + 1), max_k)
    else:
        k = int(n_components)
        if not 1 <= k <= max_k:
            raise ValueError("n_components must be between 1 and min(n_rows, n_cols)")
    comps = Vt[:k].copy()
    for i in range(k):                        # sign convention: largest |entry| of each component is positive
        j = np.argmax(np.abs(comps[i]))
        if comps[i, j] < 0:
            comps[i] = -comps[i]
    return {"mean": mean, "components": comps, "explained_variance": var[:k], "explained_variance_ratio": ratio[:k]}


def transform(model, X):
    return (np.asarray(X, dtype=float) - model["mean"]) @ model["components"].T


def inverse_transform(model, Z):
    return np.asarray(Z, dtype=float) @ model["components"] + model["mean"]
