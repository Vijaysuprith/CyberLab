import numpy as _np

def __ref(Q, K, V, mask=None):
    s = Q @ _np.swapaxes(K, -1, -2) / _np.sqrt(Q.shape[-1])
    if mask is not None:
        s = _np.where(mask, s, -1e300)
    s = s - s.max(axis=-1, keepdims=True)
    w = _np.exp(s)
    w = w / w.sum(axis=-1, keepdims=True)
    return w @ V, w

def __mha(X, Wq, Wk, Wv, Wo, h, causal):
    n, d = X.shape
    dh = d // h
    outs = []
    for i in range(h):
        sl = slice(i * dh, (i + 1) * dh)
        m = _np.tril(_np.ones((n, n), bool)) if causal else None
        outs.append(__ref(X @ Wq[:, sl], X @ Wk[:, sl], X @ Wv[:, sl], m)[0])
    return _np.concatenate(outs, axis=1) @ Wo

def t1():
    Q = _np.array([[1.0, 0.0]])
    K = _np.array([[1.0, 0.0], [0.0, 1.0]])
    V = _np.array([[10.0, 0.0], [0.0, 10.0]])
    out, w = attention(Q, K, V)
    a = _np.exp(1 / _np.sqrt(2))
    want_w = _np.array([[a / (a + 1), 1 / (a + 1)]])
    assert _np.allclose(w, want_w), (
        f"scores = Q K^T / sqrt(d_k) = [1/sqrt(2), 0], weights = softmax of that row = {want_w.round(4)}; got {_np.round(w, 4)}. "
        "Forgetting the sqrt(d_k) gives [0.731, 0.269]")
    assert _np.allclose(out, want_w @ V), f"output = weights @ V = {(want_w @ V).round(4)}, got {_np.round(out, 4)}"
__t("One query, two keys, by hand", t1)

def t2():
    rng = _np.random.default_rng(1)
    Q = rng.normal(0, 1, (2, 5, 4))
    K = rng.normal(0, 1, (2, 7, 4))
    V = rng.normal(0, 1, (2, 7, 3))
    out, w = attention(Q, K, V)
    ro, rw = __ref(Q, K, V)
    assert out.shape == (2, 5, 3) and w.shape == (2, 5, 7), f"shapes: output (2, 5, 3), weights (2, 5, 7); got {out.shape}, {w.shape}"
    assert _np.allclose(out, ro) and _np.allclose(w, rw), "a batch of 2: 5 queries attend over 7 keys in each item separately"
    assert _np.allclose(w.sum(axis=-1), 1.0), "every row of weights sums to 1"
__t("Batches and different query/key counts", t2)

def t3():
    rng = _np.random.default_rng(2)
    X = rng.normal(0, 1, (6, 4))
    m = causal_mask(6)
    assert m.shape == (6, 6) and m[3, 3] and m[3, 0] and not m[0, 3], "causal_mask(n)[i, j] is True when j <= i"
    out, w = attention(X, X, X, m)
    assert _np.all(w[_np.triu_indices(6, 1)] == 0.0), "a token must give exactly 0 weight to tokens after it"
    assert _np.allclose(out[0], X[0]), "the first token can only see itself, so its output is its own value row"
    assert _np.allclose(out, __ref(X, X, X, m)[0]), "masked attention: set masked scores to -inf before the softmax"
__t("Causal mask: no peeking ahead", t3)

def t4():
    rng = _np.random.default_rng(3)
    Q = rng.normal(0, 1, (4, 8)) * 1000
    K = rng.normal(0, 1, (4, 8)) * 1000
    V = rng.normal(0, 1, (4, 2))
    with _np.errstate(over="raise", invalid="raise"):
        out, w = attention(Q, K, V, causal_mask(4))
    assert _np.all(_np.isfinite(out)) and _np.allclose(w.sum(axis=-1), 1), (
        "scores in the hundreds of thousands: subtract each row's max before exp, and let masked entries become exactly 0")
    for args in ((Q, K, V, _np.zeros((4, 4), bool)), (Q, K[:, :3], V, None), (Q, K, V[:3], None)):
        try:
            attention(*args)
        except ValueError:
            continue
        raise AssertionError("raise ValueError when a query may see no key at all, or the shapes of Q, K and V do not fit")
__t("Huge scores, empty rows and bad shapes", t4, True)

def t5():
    rng = _np.random.default_rng(4)
    X = rng.normal(0, 1, (5, 8))
    W = [rng.normal(0, 0.5, (8, 8)) for _ in range(4)]
    for h in (1, 2, 4):
        for causal in (False, True):
            got = multi_head_attention(X, *W, n_heads=h, causal=causal)
            assert _np.allclose(got, __mha(X, *W, h, causal)), (
                f"n_heads={h}, causal={causal}: project with Wq, Wk, Wv, split the 8 columns into {h} heads of {8 // h}, "
                "attend in each head with d_k = 8 // n_heads, put the heads side by side again, then multiply by Wo")
    perm = rng.permutation(5)
    a = multi_head_attention(X, *W, n_heads=2)
    b = multi_head_attention(X[perm], *W, n_heads=2)
    assert _np.allclose(a[perm], b), "without a mask attention has no idea of order: shuffling tokens shuffles outputs the same way"
    try:
        multi_head_attention(X, *W, n_heads=3)
    except ValueError:
        pass
    else:
        raise AssertionError("8 columns cannot be split into 3 heads: raise ValueError")
__t("Multi-head attention", t5, True)

def t6():
    rng = _np.random.default_rng(5)
    X = rng.normal(0, 1, (256, 64))
    W = [rng.normal(0, 0.125, (64, 64)) for _ in range(4)]
    got = multi_head_attention(X, *W, n_heads=8, causal=True)
    assert got.shape == (256, 64) and _np.allclose(got, __mha(X, *W, 8, True)), "256 tokens, d_model 64, 8 causal heads"
__t("256 tokens, 8 heads", t6, True)
