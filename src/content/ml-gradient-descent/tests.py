import numpy as _np

def __data(seed, n=200):
    r = _np.random.default_rng(seed)
    X = r.normal(size=(n, 2))
    y = 3 * X[:, 0] - 2 * X[:, 1] + 5 + r.normal(scale=0.1, size=n)
    return X, y

def t1():
    X, y = __data(0)
    w, b = fit_linear(X, y)
    assert abs(w[0] - 3) < 0.1 and abs(w[1] + 2) < 0.1 and abs(b - 5) < 0.1, f"expected w close to [3, -2] and b close to 5, got w={_np.round(w, 3)}, b={b:.3f}"
__t("Recovers y = 3x1 - 2x2 + 5", t1)

def t2():
    X, y = __data(1)
    w, b = fit_linear(X, y)
    assert _np.shape(w) == (2,), f"w should have shape (2,), got {_np.shape(w)}"
__t("Weights have one value per feature", t2)

def t3():
    r = _np.random.default_rng(5)
    X = r.normal(size=(300, 3)); y = X @ _np.array([1.5, 0.0, -4.0]) - 1 + r.normal(scale=0.05, size=300)
    w, b = fit_linear(X, y)
    assert _np.allclose(w, [1.5, 0.0, -4.0], atol=0.1) and abs(b + 1) < 0.1, f"got w={_np.round(w, 3)}, b={b:.3f}"
__t("Works for three features", t3, True)

def t4():
    X, y = __data(2)
    w, b = fit_linear(X, y, lr=0.05, epochs=50)
    w2, b2 = fit_linear(X, y, lr=0.05, epochs=1500)
    loss = lambda w_, b_: float(_np.mean((X @ w_ + b_ - y) ** 2))
    assert loss(w2, b2) < loss(w, b), "more epochs should lower the loss: are you updating w and b every step?"
__t("Loss goes down with more epochs", t4, True)

def t5():
    assert "sklearn" not in __src and "lstsq" not in __src and "linalg" not in __src, "write the gradient descent updates yourself"
__t("No shortcut solvers", t5, True)
