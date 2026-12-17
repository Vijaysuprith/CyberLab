def t1():
    got = time_series_splits(12, 3, test_size=2, gap=2)
    want = [
        (list(range(0, 4)), [6, 7]),
        (list(range(0, 6)), [8, 9]),
        (list(range(0, 8)), [10, 11]),
    ]
    assert got == want, (
        f"test blocks are the last 6 samples, 2 at a time; each train set stops 2 samples (the gap) before its test block. "
        f"Expected {want}, got {got}")
__t("12 samples, 3 splits, gap 2", t1)

def t2():
    got = time_series_splits(10, 4)
    assert [len(te) for _, te in got] == [2, 2, 2, 2], f"default test_size = 10 // (4 + 1) = 2; got sizes {[len(te) for _, te in got]}"
    assert got[0] == ([0, 1], [2, 3]), f"first split: train [0, 1], test [2, 3]; got {got[0]}"
    assert got[-1] == (list(range(8)), [8, 9]), f"last split tests on the newest two samples; got {got[-1]}"
__t("Default test size", t2)

def t3():
    for train, test in time_series_splits(30, 5, test_size=3, gap=1):
        assert max(train) < min(test), f"every train index must be older than every test index; train ends {max(train)}, test starts {min(test)}"
        assert min(test) - max(train) == 2, "gap 1 leaves exactly one sample between train and test"
__t("Never train on the future", t3)

def t4():
    splits = time_series_splits(20, 4, test_size=3)
    sizes = [len(tr) for tr, _ in splits]
    assert sizes == [8, 11, 14, 17], f"each train set grows by one test block (expanding window); got sizes {sizes}"
    tests = [i for _, te in splits for i in te]
    assert tests == list(range(8, 20)), f"test blocks do not overlap and cover the last 12 samples in order; got {tests}"
__t("Expanding train sets", t4)

def t5():
    bad = [dict(n=10, n_splits=1), dict(n=10, n_splits=3, test_size=0), dict(n=10, n_splits=3, gap=-1),
           dict(n=10, n_splits=5, test_size=2), dict(n=10, n_splits=3, test_size=3, gap=1)]
    for kw in bad:
        try:
            time_series_splits(**kw)
        except ValueError:
            continue
        raise AssertionError(f"time_series_splits({kw}) leaves no valid training data or has a bad argument: raise ValueError")
__t("Impossible settings raise ValueError", t5, True)

def t6():
    splits = time_series_splits(100000, 5, test_size=24 * 7, gap=24)
    assert len(splits) == 5, "five splits"
    tr, te = splits[-1]
    assert te == list(range(100000 - 168, 100000)), "the last test block is the final week of hourly data"
    assert len(tr) == 100000 - 168 - 24, f"train stops a day (24 samples) before the test week; got {len(tr)} train samples"
    assert splits[0][1][0] == 100000 - 5 * 168, "the first test block starts 5 weeks from the end"
__t("A year-plus of hourly data", t6, True)
