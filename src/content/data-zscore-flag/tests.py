import random

def daily_mb():
    rng = random.Random(7)
    return [round(rng.gauss(800, 60)) for _ in range(60)]

def t1():
    data = daily_mb()
    data[17] = 2400
    got = zscore_flags(data)
    assert got == [17], f"day 17 used 2400 MB against a usual ~800 MB, expected [17], got {got}"
__t("Flags one heavy day", t1)

def t2():
    data = daily_mb()
    data[5] = 50
    data[40] = 2200
    got = zscore_flags(data)
    assert got == [5, 40], f"unusually LOW values count too: take abs(z). Expected [5, 40], got {got}"
__t("Catches unusually low values as well", t2)

def t3():
    data = daily_mb()
    got = zscore_flags(data)
    assert got == [], f"ordinary random days should not be flagged at threshold 3, got {got}"
    got2 = zscore_flags(data, threshold=2.0)
    assert got2 == [17, 27, 46], f"with threshold=2.0 expected [17, 27, 46], got {got2}"
__t("Respects the threshold", t3)

def t4():
    got = zscore_flags([10, 10, 10, 10, 1000])
    assert got == [], (
        f"expected [], got {got}. With 5 values and divide-by-n std, no z-score can exceed sqrt(n - 1) = 2, "
        "so a threshold of 3 flags nothing. Small samples need a lower threshold or a robust method.")
    got2 = zscore_flags([10, 10, 10, 10, 1000], threshold=1.9)
    assert got2 == [4], f"z for 1000 is exactly 2.0 here, so threshold 1.9 should flag [4], got {got2}"
__t("Small samples cap the z-score", t4, True)

def t5():
    assert zscore_flags([5, 5, 5, 5]) == [], "all values equal: std is 0, return [] instead of dividing by zero"
    assert zscore_flags([]) == [], "no values, nothing to flag"
__t("Zero spread and empty input", t5, True)

def t6():
    data = [2, 4, 4, 4, 5, 5, 7, 9]  # mean 5, population std 2, so 9 has z = 2.0 exactly
    got = zscore_flags(data, threshold=2.0)
    assert got == [], f"9 sits exactly on z = 2.0; only strictly greater values are flagged. Got {got}"
    got2 = zscore_flags(data, threshold=1.99)
    assert got2 == [7], f"with threshold 1.99 position 7 (value 9) is flagged, got {got2}"
__t("Exactly on the threshold is not flagged", t6, True)

def t7():
    assert "statistics" not in __src and "numpy" not in __src, "compute the mean and std yourself: no statistics module and no numpy"
__t("No statistics module or numpy", t7, True)
