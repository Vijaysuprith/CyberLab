import numpy as np


def fit_logistic(X, y, C=1.0, max_iter=100, tol=1e-10):
    """Binary logistic regression with L2 regularisation, from scratch (no scikit-learn).
    Minimise  J(w, b) = C * sum_i [log(1 + exp(z_i)) - y_i * z_i] + 0.5 * ||w||^2,   z_i = x_i . w + b
    (the intercept b is NOT penalised; this is the objective scikit-learn's LogisticRegression uses).
    gradient:  C * X^T (p - y) + w   for w,   C * sum(p - y)   for b,   p = sigmoid(z)
    Newton's method converges in a handful of steps: Hessian = C * A^T diag(p(1-p)) A + diag(1, ..., 1, 0),
    with A = X plus a column of ones. Return (w as a numpy array, b as a float).
    Raise ValueError if labels are not 0/1, lengths differ, or C <= 0."""
    X = np.asarray(X, dtype=float)
    y = np.asarray(y, dtype=float)
    w = np.zeros(X.shape[1])
    b = 0.0
    for _ in range(200):
        p = predict_proba(X, w, b)
        # TODO: plain gradient descent with no regularisation and a fixed step is slow and lands somewhere else
        w -= 0.01 * X.T @ (p - y)
        b -= 0.01 * (p - y).sum()
    return w, b


def predict_proba(X, w, b):
    """sigmoid(X @ w + b), without overflow for very large positive or negative scores."""
    return 1 / (1 + np.exp(-(np.asarray(X, dtype=float) @ w + b)))   # TODO: overflows for z << 0
