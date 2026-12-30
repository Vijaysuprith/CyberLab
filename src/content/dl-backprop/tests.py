import numpy as _np

def __params(n_in, n_hid, n_out, seed):
    rng = _np.random.default_rng(seed)
    return {"W1": rng.normal(0, 0.8, (n_in, n_hid)), "b1": rng.normal(0, 0.3, n_hid),
            "W2": rng.normal(0, 0.8, (n_hid, n_out)), "b2": rng.normal(0, 0.3, n_out)}

def __loss(p, X, y):
    h = _np.tanh(X @ p["W1"] + p["b1"])
    z = h @ p["W2"] + p["b2"]
    z = z - z.max(axis=1, keepdims=True)
    lp = z - _np.log(_np.exp(z).sum(axis=1, keepdims=True))
    return -lp[_np.arange(len(y)), y].mean()

def __numgrad(p, X, y, eps=1e-6):
    g = {}
    for k, v in p.items():
        g[k] = _np.zeros_like(v)
        it = _np.nditer(v, flags=["multi_index"])
        for _ in it:
            i = it.multi_index
            old = v[i]
            v[i] = old + eps
            up = __loss(p, X, y)
            v[i] = old - eps
            down = __loss(p, X, y)
            v[i] = old
            g[k][i] = (up - down) / (2 * eps)
    return g

def t1():
    X = _np.array([[0.5, -1.0], [1.5, 0.3], [-0.7, 0.8]])
    y = _np.array([0, 2, 1])
    p = {"W1": _np.array([[0.1, -0.2], [0.4, 0.3]]), "b1": _np.array([0.0, 0.1]),
         "W2": _np.array([[0.5, -0.5, 0.2], [-0.3, 0.8, 0.1]]), "b2": _np.array([0.0, 0.0, 0.0])}
    loss, _ = loss_and_grads(p, X, y)
    want = __loss(p, X, y)
    assert abs(loss - want) < 1e-12, (
        f"h = tanh(X W1 + b1); logits = h W2 + b2; loss = mean over rows of -log softmax(logits)[true class]. "
        f"Expected {want:.10f}, got {loss}")
__t("Forward pass and cross-entropy loss", t1)

def t2():
    rng = _np.random.default_rng(3)
    X = rng.normal(0, 1, (6, 4))
    y = rng.integers(0, 3, 6)
    p = __params(4, 5, 3, 1)
    _, g = loss_and_grads({k: v.copy() for k, v in p.items()}, X, y)
    num = __numgrad({k: v.copy() for k, v in p.items()}, X, y)
    for k in ("W2", "b2"):
        err = _np.max(_np.abs(g[k] - num[k]))
        assert err < 1e-7, (
            f"d loss / d {k} is off by {err:.2e} from a finite-difference check. Output layer: dlogits = (softmax - one_hot) / n, "
            "dW2 = h^T dlogits, db2 = column sums")
__t("Output layer gradients pass a numerical check", t2)

def t3():
    rng = _np.random.default_rng(4)
    X = rng.normal(0, 1, (6, 4))
    y = rng.integers(0, 3, 6)
    p = __params(4, 5, 3, 2)
    _, g = loss_and_grads({k: v.copy() for k, v in p.items()}, X, y)
    num = __numgrad({k: v.copy() for k, v in p.items()}, X, y)
    for k in ("W1", "b1"):
        err = _np.max(_np.abs(g[k] - num[k]))
        assert err < 1e-7, (
            f"d loss / d {k} is off by {err:.2e}. Hidden layer: dh = dlogits W2^T, then multiply by tanh'(z1) = 1 - h^2 "
            "before dW1 = X^T dz1 and db1 = column sums")
__t("Hidden layer gradients pass a numerical check", t3)

def t4():
    X = _np.array([[0, 0], [0, 1], [1, 0], [1, 1]], float)
    y = _np.array([0, 1, 1, 0])               # XOR: no straight line separates it, a hidden layer can
    p = __params(2, 6, 2, 0)
    first, _ = loss_and_grads(p, X, y)
    for _ in range(1500):
        loss, g = loss_and_grads(p, X, y)
        p = sgd_step(p, g, 0.5)
    final, _ = loss_and_grads(p, X, y)
    assert final < 0.05 and final < first, f"1,500 steps of gradient descent (lr 0.5) should drive XOR's loss from {first:.3f} below 0.05, got {final:.4f}"
__t("Learn XOR with gradient descent", t4, True)

def t5():
    p = __params(2, 3, 2, 5)
    p["W2"] = p["W2"] * 1000
    X = _np.array([[5.0, -5.0], [-5.0, 5.0]])
    with _np.errstate(over="raise", invalid="raise"):
        loss, g = loss_and_grads(p, X, _np.array([0, 1]))
    assert _np.isfinite(loss) and all(_np.all(_np.isfinite(v)) for v in g.values()), (
        "logits in the thousands: subtract the row max before exp (log-softmax), or the loss overflows")
    for bad_y in ([0, 2], [0, -1]):
        try:
            loss_and_grads(p, X, _np.array(bad_y))
        except ValueError:
            continue
        raise AssertionError(f"labels {bad_y} are outside 0..1 and should raise ValueError")
__t("Huge logits and bad labels", t5, True)

def t6():
    rng = _np.random.default_rng(9)
    X = rng.normal(0, 1, (400, 10))
    y = rng.integers(0, 4, 400)
    p = __params(10, 16, 4, 3)
    _, g = loss_and_grads({k: v.copy() for k, v in p.items()}, X, y)
    i, j = 7, 11
    for k, idx in (("W1", (i % 10, j % 16)), ("W2", (j % 16, 2)), ("b1", (5,))):
        q = {kk: v.copy() for kk, v in p.items()}
        q[k][idx] += 1e-6
        up = __loss(q, X, y)
        q[k][idx] -= 2e-6
        down = __loss(q, X, y)
        assert abs(g[k][idx] - (up - down) / 2e-6) < 1e-7, f"batch of 400: {k}{idx} gradient is wrong (did you average over the batch?)"
    new = sgd_step(p, g, 0.1)
    assert _np.allclose(new["W1"], p["W1"] - 0.1 * g["W1"]), "sgd_step: new = old - lr * grad for every parameter"
    assert _np.allclose(p["W1"], __params(10, 16, 4, 3)["W1"]), "sgd_step must return new arrays and leave the old parameters unchanged"
__t("Batch of 400 and one SGD step", t6, True)
