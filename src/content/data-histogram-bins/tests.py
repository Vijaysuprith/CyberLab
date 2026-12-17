import numpy as _np

def __close(a, b):
    return len(a) == len(b) and all(abs(x - y) < 1e-9 for x, y in zip(a, b))

def t1():
    marks = [12, 35, 47, 50, 58, 61, 66, 72, 79, 88, 95, 100]
    edges, counts = histogram(marks, 5, 0, 100)
    assert __close(edges, [0, 20, 40, 60, 80, 100]), f"5 bins from 0 to 100 have edges 0, 20, ..., 100, got {edges}"
    assert list(counts) == [1, 1, 3, 4, 3], (
        f"expected [1, 1, 3, 4, 3]: 47, 50, 58 fall in [40, 60) and 100 belongs to the last bin [80, 100]. Got {list(counts)}")
__t("Class test marks in 5 bins", t1)

def t2():
    edges, counts = histogram([2, 4, 4, 5, 7, 9], 3)
    assert __close(edges, [2, 2 + 7 / 3, 2 + 14 / 3, 9]), f"without lo and hi the range is min..max = 2..9, got edges {edges}"
    assert list(counts) == [3, 1, 2], f"2, 4, 4 | 5 | 7, 9 -> [3, 1, 2], got {list(counts)}"
__t("Range defaults to min and max", t2)

def t3():
    edges, counts = histogram([0, 10, 20, 30], 3, 0, 30)
    assert list(counts) == [1, 1, 2], (
        f"a value on an inner edge goes into the bin on its right (10 -> [10, 20)); 30 is the top edge and goes into the last bin. "
        f"Expected [1, 1, 2], got {list(counts)}")
__t("Values exactly on an edge", t3)

def t4():
    edges, counts = histogram([-5, 0, 50, 101, 250], 2, 0, 100)
    assert list(counts) == [1, 1], f"-5, 101 and 250 are outside [0, 100] and must be ignored: expected [1, 1], got {list(counts)}"
    assert sum(counts) == 2, "counts should only include values inside the range"
__t("Values outside the range are ignored", t4)

def t5():
    edges, counts = histogram([5, 5, 5], 2)
    assert __close(edges, [4.5, 5.0, 5.5]), f"all values equal: widen the range to 4.5..5.5 like numpy does, got {edges}"
    assert list(counts) == [0, 3], f"5.0 is the inner edge, so it goes right: expected [0, 3], got {list(counts)}"
    for args in (([1, 2], 0), ([], 3), ([1, 2], 2, 5, 1)):
        try:
            histogram(*args)
        except ValueError:
            continue
        raise AssertionError(f"histogram{args} should raise ValueError")
    edges, counts = histogram([], 2, 0, 1)
    assert list(counts) == [0, 0], "no values but a given range: all bins are empty"
__t("Constant data and bad input", t5, True)

def t6():
    rng = _np.random.default_rng(42)
    data = rng.normal(70, 12, 40000).round(1)
    for bins, rng_ in ((10, None), (37, (40.0, 100.0))):
        if rng_ is None:
            edges, counts = histogram(data.tolist(), bins)
            want_c, want_e = _np.histogram(data, bins)
        else:
            edges, counts = histogram(data.tolist(), bins, *rng_)
            want_c, want_e = _np.histogram(data, bins, range=rng_)
        assert __close(edges, want_e.tolist()), f"{bins} bins: edges differ from np.histogram"
        assert list(counts) == want_c.tolist(), f"{bins} bins, range {rng_}: counts differ from np.histogram"
__t("40,000 values agree with np.histogram", t6, True)
