def close(a, b, tol=1e-9):
    return abs(a - b) <= tol

AX = [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5]
AY1 = [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68]
AY3 = [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73]

def t1():
    got = pearson([1, 2, 3, 4, 5], [3, 5, 7, 9, 11])
    assert close(got, 1.0), f"y = 2x + 1 is a perfect straight line, so r = 1.0. Got {got}"
__t("Perfect positive line gives 1", t1)

def t2():
    got = pearson([1, 2, 3, 4, 5], [50, 40, 30, 20, 10])
    assert close(got, -1.0), f"y falls exactly as x rises, so r = -1.0. Got {got}"
__t("Perfect negative line gives -1", t2)

def t3():
    attendance = [62, 75, 80, 90, 55, 70, 85, 95]
    marks = [58, 66, 71, 80, 60, 61, 79, 84]
    got = pearson(attendance, marks)
    assert close(got, 0.9500, 1e-4), f"expected about 0.9500, got {got}"
__t("Attendance vs marks", t3)

def t4():
    r1, r3 = pearson(AX, AY1), pearson(AX, AY3)
    assert close(r1, 0.8164, 1e-3) and close(r3, 0.8163, 1e-3), (
        f"Anscombe's sets I and III both have r of about 0.816 although one is a noisy line and the other a perfect "
        f"line with one outlier. Got {r1:.4f} and {r3:.4f}")
__t("Anscombe's quartet: same r, different pictures", t4)

def t5():
    temp_c = [21.5, 24.0, 27.3, 30.1, 33.8, 29.4]
    sales = [120, 150, 190, 240, 310, 220]
    temp_f = [c * 9 / 5 + 32 for c in temp_c]
    a, b = pearson(temp_c, sales), pearson(temp_f, sales)
    assert close(a, b, 1e-12), f"changing units (Celsius to Fahrenheit) must not change r: {a} vs {b}"
    assert close(pearson(sales, temp_c), a, 1e-12), "r is symmetric: pearson(x, y) == pearson(y, x)"
__t("Unit changes and swapping x and y do not change r", t5, True)

def t6():
    for bad in (([1, 2, 3], [1, 2]), ([1], [2]), ([4, 4, 4], [1, 2, 3]), ([1, 2, 3], [7, 7, 7])):
        try:
            pearson(*bad)
        except ValueError:
            continue
        raise AssertionError(f"pearson{bad} should raise ValueError")
__t("Mismatched, too short or constant input raises", t6, True)

def t7():
    x = [1e9 + v for v in AX]
    y = [1e9 + v for v in AY1]
    got = pearson(x, y)
    assert close(got, 0.8164, 1e-3), (
        f"adding 1e9 to every value must not change r, got {got}. Subtract the means first instead of using "
        "the sum(x*y) - n*mx*my shortcut, which loses precision with big numbers.")
    assert "numpy" not in __src and "scipy" not in __src and "statistics" not in __src, "by hand: no numpy, scipy or statistics"
__t("Large offsets, by hand", t7, True)
