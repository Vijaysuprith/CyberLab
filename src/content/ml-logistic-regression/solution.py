import numpy as np


def sigmoid(z):
    z = np.asarray(z, dtype=float)
    out = np.empty_like(z)
    pos = z >= 0
    out[pos] = 1.0 / (1.0 + np.exp(-z[pos]))
    e = np.exp(z[~pos])
    out[~pos] = e / (1.0 + e)
    return out


def _objective(X, y, w, b, C):
    z = X @ w + b
    # log(1 + e^z) - y z, computed without overflow
    loss = np.logaddexp(0.0, z) - y * z
    return C * loss.sum() + 0.5 * w @ w


def fit_logistic(X, y, C=1.0, max_iter=100, tol=1e-10):
    X = np.asarray(X, dtype=float)
    y = np.asarray(y, dtype=float)
    if X.ndim != 2 or len(X) != len(y) or len(y) == 0:
        raise ValueError("X must be 2-D with one row per label")
    if not np.all((y == 0) | (y == 1)):
        raise ValueError("labels must be 0 or 1")
    if C <= 0:
        raise ValueError("C must be positive")
    n, d = X.shape
    A = np.hstack([X, np.ones((n, 1))])
    theta = np.zeros(d + 1)
    reg = np.ones(d + 1)
    reg[-1] = 0.0                      # the intercept is not penalised
    f = _objective(X, y, theta[:-1], theta[-1], C)
    for _ in range(max_iter):
        p = sigmoid(A @ theta)
        grad = C * A.T @ (p - y) + reg * theta
        if np.max(np.abs(grad)) < tol:
            break
        H = C * (A.T * (p * (1 - p))) @ A + np.diag(reg)
        step = np.linalg.solve(H + 1e-12 * np.eye(d + 1), grad)
        t = 1.0
        while True:                     # backtracking keeps every Newton step downhill
            cand = theta - t * step
            fc = _objective(X, y, cand[:-1], cand[-1], C)
            if fc <= f - 1e-4 * t * grad @ step or t < 1e-10:
                break
            t *= 0.5
        theta, f = cand, fc
    return theta[:-1], float(theta[-1])


def predict_proba(X, w, b):
    return sigmoid(np.asarray(X, dtype=float) @ np.asarray(w, dtype=float) + b)
