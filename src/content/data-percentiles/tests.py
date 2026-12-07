def close(a, b, tol=1e-9):
    return abs(a - b) <= tol * max(1.0, abs(b))

def t1():
    got = percentile([15, 20, 35, 40, 50], 40)
    assert close(got, 29.0), f"h = 4 * 0.40 = 1.6, so 60% of the way from 20 to 35: 29.0. Got {got}"
__t("Interpolates between two sorted values", t1)

def t2():
    got = percentile([3, 1, 2, 4], 50)
    assert close(got, 2.5), f"sort first: 1 2 3 4, h = 1.5, so the 50th percentile is 2.5 (the median). Got {got}"
__t("Sorts first; 50th percentile is the median", t2)

def t3():
    got = percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 90)
    assert close(got, 9.1), f"h = 9 * 0.9 = 8.1, between 9 and 10: 9.1 (numpy gives the same). Got {got}"
__t("90th percentile of 1..10", t3)

def t4():
    latency_ms = [12, 250, 48, 95, 31, 610, 77, 54, 40, 1500, 66, 88]
    p50, p95, p99 = (percentile(latency_ms, q) for q in (50, 95, 99))
    assert close(p50, 71.5), f"p50 should be 71.5, got {p50}"
    assert close(p95, 1010.5, 1e-6), f"p95 should be 1010.5, got {p95}"
    assert close(p99, 1402.1, 1e-6), f"p99 should be 1402.1, got {p99}"
__t("Latency p50, p95 and p99", t4)

def t5():
    assert close(percentile([10, 20], 0), 10.0), "p = 0 is the minimum"
    assert close(percentile([10, 20], 100), 20.0), "p = 100 is the maximum (careful not to index past the end)"
    assert close(percentile([5], 37), 5.0), "a single value is every percentile"
__t("Edges: p = 0, p = 100, one value", t5, True)

def t6():
    for bad in (([], 50), ([1, 2, 3], -1), ([1, 2, 3], 100.5)):
        try:
            percentile(*bad)
        except ValueError:
            continue
        raise AssertionError(f"percentile{bad} should raise ValueError")
    data = [4, 8, 15, 16, 23, 42]
    before = list(data)
    percentile(data, 30)
    assert data == before, "do not sort the caller's list in place; use sorted()"
__t("Bad input raises; input not changed", t6, True)

def t7():
    data = [((i * 7919) % 10007) / 7 for i in range(30000)]
    s = sorted(data)
    for q in (0.1, 25, 33.3, 99.9):
        h = (len(s) - 1) * q / 100
        lo = int(h)
        want = s[lo] + (h - lo) * (s[lo + 1] - s[lo])
        got = percentile(data, q)
        assert close(got, want, 1e-9), f"p={q}: expected {want}, got {got}"
    assert "numpy" not in __src and "statistics" not in __src, "do the interpolation yourself: no numpy, no statistics.quantiles"
__t("30,000 values, fractional p, by hand", t7, True)
