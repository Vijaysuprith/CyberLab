import numpy as np


def fit_linear(X, y, lr=0.1, epochs=2000):
    """Fit y = X @ w + b with batch gradient descent on mean squared error.
    X: array of shape (n, d); y: shape (n,). Return (w, b) with w of shape (d,).
    Implement the updates yourself with numpy; no sklearn, no np.linalg solvers."""
    X = np.asarray(X, dtype=float)
    y = np.asarray(y, dtype=float)
    w = np.zeros(X.shape[1])
    b = 0.0
    for _ in range(epochs):
        pred = X @ w + b
        error = pred - y
        # TODO: compute the gradients of MSE with respect to w and b, then step downhill
    return w, b
