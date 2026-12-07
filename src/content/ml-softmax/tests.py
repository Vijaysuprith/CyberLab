import numpy as _np

def __ref(z):
    e = _np.exp(_np.asarray(z, dtype=float))
    return e / e.sum()

def t1():
    got = _np.asarray(softmax([1.0, 2.0, 3.0]))
    assert _np.allclose(got, [0.09003057, 0.24472847, 0.66524096]), f"expected about [0.090, 0.245, 0.665], got {got}"
    assert abs(got.sum() - 1) < 1e-12, "probabilities must add up to 1"
__t("Three scores become probabilities", t1)

def t2():
    import warnings
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        got = _np.asarray(softmax([1000.0, 1001.0, 1002.0]))
    assert not _np.isnan(got).any(), "exp(1000) overflows to inf and inf / inf is NaN: subtract the max first"
    assert _np.allclose(got, __ref([0, 1, 2])), f"softmax ignores a constant shift, so this equals softmax([0, 1, 2]); got {got}"
__t("Large scores do not overflow", t2)

def t3():
    z = _np.array([[1.0, 2.0, 3.0], [5.0, 5.0, 5.0]])
    got = _np.asarray(softmax(z))
    assert got.shape == (2, 3), f"output shape should match input (2, 3), got {got.shape}"
    assert _np.allclose(got.sum(axis=1), 1), f"each row is one example and must sum to 1, got row sums {got.sum(axis=1)}"
    assert _np.allclose(got[1], [1 / 3] * 3), "equal scores give equal probabilities"
__t("Each row of a batch sums to 1", t3)

def t4():
    import warnings
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        got = _np.asarray(softmax([-1000.0, -1000.0]))
    assert _np.allclose(got, [0.5, 0.5]), f"exp(-1000) underflows to 0 and 0 / 0 is NaN; shifting gives [0.5, 0.5]. Got {got}"
__t("Very negative scores do not underflow to NaN", t4, True)

def t5():
    z = _np.array([[1.0, 10.0], [2.0, 20.0], [3.0, 30.0]])
    got = _np.asarray(softmax(z, axis=0))
    assert _np.allclose(got.sum(axis=0), 1), f"with axis=0 each column sums to 1, got {got.sum(axis=0)}"
    assert _np.allclose(got[:, 0], __ref([1, 2, 3])), "column 0 should be softmax([1, 2, 3])"
__t("Respects axis=0", t5, True)

def t6():
    r = _np.random.default_rng(0)
    z = r.normal(0, 3, size=(2000, 50))
    got = _np.asarray(softmax(z))
    e = _np.exp(z); ref = e / e.sum(axis=1, keepdims=True)
    assert _np.allclose(got, ref), "values differ from the plain formula on ordinary scores"
    assert _np.array_equal(got.argmax(axis=1), z.argmax(axis=1)), "softmax keeps the order: the largest score gets the largest probability"
__t("Matches the formula on a 2,000 x 50 batch", t6, True)

def t7():
    assert "scipy" not in __src and "torch" not in __src, "write it with numpy; scipy.special.softmax comes later"
__t("Written with numpy only", t7, True)
