def t1():
    got = iqr_outliers([120, 130, 125, 128, 122, 9800, 127, 124])
    assert got == [5], f"expected [5], got {got}"
__t("Finds one huge transaction", t1)

def t2():
    got = iqr_outliers([10, 11, 12, 13, 14])
    assert got == [], f"no outliers expected, got {got}"
__t("No false alarms on tidy data", t2)

def t3():
    data = [50, 52, 49, 51, 48, 50, 53, 47, 400, 420, 51, 49, 52, 50, 48, 51, 1]
    got = iqr_outliers(data)
    assert got == [8, 9, 16], f"expected [8, 9, 16], got {got}. Two big values together inflate the standard deviation; quartiles are robust."
__t("Several outliers, both sides", t3, True)

def t4():
    got = iqr_outliers([5, 5, 5, 5, 5, 6])
    assert got == [5], f"when IQR is 0, anything different from the box is outside. Got {got}"
__t("Works when the IQR is zero", t4, True)

def t5():
    got = iqr_outliers((1.0, 2.0, 3.0, 4.0, 100.0))
    assert got == [4] and all(isinstance(i, int) for i in got), f"return a list of plain ints, got {got!r}"
__t("Accepts tuples, returns plain ints", t5, True)
