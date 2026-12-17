import numpy as _np

def t1():
    s, c = fit_line([1, 2, 3, 4], [5, 7, 9, 11])
    assert abs(s - 2) < 1e-9 and abs(c - 3) < 1e-9, f"points on y = 2x + 3 should give (2, 3), got ({s}, {c})"
__t("Points exactly on a line", t1)

def t2():
    km = [2, 3.5, 5, 6, 8, 10, 12]
    fare = [48, 60, 85, 90, 118, 140, 170]
    s, c = fit_line(km, fare)
    ws, wc = _np.polyfit(km, fare, 1)
    assert abs(s - ws) < 1e-9 and abs(c - wc) < 1e-9, (
        f"auto fares vs distance: least squares gives slope {ws:.4f} Rs/km and intercept {wc:.4f}, got ({s:.4f}, {c:.4f}). "
        "Use every point, not just the first and last")
__t("Auto fares against distance", t2)

def t3():
    x = [1, 2, 3, 4, 5, 6]
    y = [3, 5, 4, 8, 7, 12]
    s, c = fit_line(x, y)
    res = [b - (s * a + c) for a, b in zip(x, y)]
    assert abs(sum(res)) < 1e-9, f"least-squares residuals always add up to 0, yours add up to {sum(res):.4f}"
    assert abs(s * 3.5 + c - sum(y) / 6) < 1e-9, "the line must pass through (mean x, mean y)"
__t("Residuals sum to zero", t3)

def t4():
    x = [0, 1, 2, 3, 4, 100]
    y = [1, 3, 5, 7, 9, 0]
    s, c = fit_line(x, y)
    ws, wc = _np.polyfit(x, y, 1)
    assert abs(s - ws) < 1e-9 and abs(c - wc) < 1e-9, (
        f"one far-away point drags the least-squares line: expected slope {ws:.5f}, got {s:.5f}")
__t("One outlier pulls the line", t4)

def t5():
    for x, y in (([1, 2, 3], [1, 2]), ([4], [7]), ([], []), ([5, 5, 5], [1, 2, 3])):
        try:
            fit_line(x, y)
        except ValueError:
            continue
        raise AssertionError(f"fit_line({x}, {y}) should raise ValueError")
    s, c = fit_line([3, 1, 2], [9, 1, 4])
    ws, wc = _np.polyfit([3, 1, 2], [9, 1, 4], 1)
    assert abs(s - ws) < 1e-9 and abs(c - wc) < 1e-9, "x does not have to be sorted"
__t("Bad input and unsorted x", t5, True)

def t6():
    rng = _np.random.default_rng(3)
    x = rng.uniform(0, 50, 50000)
    y = 1.8 * x + 32 + rng.normal(0, 4, 50000)
    s, c = fit_line(x.tolist(), y.tolist())
    ws, wc = _np.polyfit(x, y, 1)
    assert abs(s - ws) < 1e-7 and abs(c - wc) < 1e-6, f"50,000 noisy points: expected ({ws:.6f}, {wc:.6f}), got ({s:.6f}, {c:.6f})"
    assert abs(s - 1.8) < 0.01, "the true slope is 1.8"
__t("50,000 noisy points", t6, True)
