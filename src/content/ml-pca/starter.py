import numpy as np


def pca_fit(X, n_components):
    """Principal component analysis with numpy only (np.linalg.svd or np.linalg.eigh; no scikit-learn).
    1. Centre every column on its mean.
    2. Components are the unit directions of greatest variance, as ROWS, largest variance first; flip each so that
       its entry with the largest absolute value is positive.
    3. explained_variance = variance along each component (sample variance, divide by n - 1);
       explained_variance_ratio = that / total variance.
    n_components: an int k (1 <= k <= min(n_rows, n_cols)), or a float in (0, 1): keep the fewest components whose
    cumulative variance ratio is greater than it.
    Return {"mean", "components", "explained_variance", "explained_variance_ratio"} (numpy arrays).
    Raise ValueError for fewer than 2 rows, a bad n_components, or all-constant columns."""
    X = np.asarray(X, dtype=float)
    vals, vecs = np.linalg.eigh(X.T @ X / (len(X) - 1))   # TODO: not centred, and eigh sorts smallest first
    k = int(n_components)
    return {"mean": X.mean(axis=0), "components": vecs[:, :k].T, "explained_variance": vals[:k],
            "explained_variance_ratio": vals[:k] / vals.sum()}


def transform(model, X):
    """Project rows onto the components: (X - mean) @ components.T"""
    return (np.asarray(X, dtype=float) - model["mean"]) @ model["components"].T


def inverse_transform(model, Z):
    """Map projected rows back to the original space: Z @ components + mean"""
    return np.asarray(Z, dtype=float) @ model["components"] + model["mean"]
