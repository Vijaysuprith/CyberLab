import math

def close(a, b, tol=1e-9):
    return abs(a - b) <= tol * max(1.0, abs(b))

DATA = [2, 4, 4, 4, 5, 5, 7, 9]

def t1():
    got = std_dev(DATA, sample=False)
    assert close(got, 2.0), f"mean is 5, squared deviations sum to 32, 32 / 8 = 4, sqrt = 2.0. Got {got}"
__t("Population standard deviation (divide by n)", t1)

def t2():
    got = std_dev(DATA, sample=True)
    assert close(got, math.sqrt(32 / 7)), f"sample version divides by n - 1 = 7: sqrt(32 / 7) = {math.sqrt(32/7):.6f}. Got {got}"
__t("Sample standard deviation (divide by n - 1)", t2)

def t3():
    got = std_dev([12, 15, 11, 18, 14])
    assert close(got, math.sqrt(30 / 4)), f"the default should be sample=True: mean 14, squared deviations sum to 30, sqrt(30 / 4) = {math.sqrt(7.5):.6f}. Got {got}"
__t("Default is the sample version", t3)

def t4():
    got = std_dev([5, 5, 5, 5])
    assert got == 0.0, f"identical values have no spread, expected 0.0, got {got}"
__t("No spread gives zero", t4)

def t5():
    for bad, kw in (([], {"sample": False}), ([7], {"sample": True}), ([], {"sample": True})):
        try:
            std_dev(bad, **kw)
        except ValueError:
            continue
        raise AssertionError(f"std_dev({bad}, {kw}) should raise ValueError: too few values")
    assert std_dev([7], sample=False) == 0.0, "one value is a valid population with spread 0"
__t("Too few values raise ValueError", t5, True)

def t6():
    big = [1e9 + 4, 1e9 + 7, 1e9 + 13, 1e9 + 16]
    got = std_dev(big)
    assert close(got, math.sqrt(30), 1e-6), (
        f"expected sqrt(30) = {math.sqrt(30):.6f}, got {got}. The shortcut sqrt(mean(x^2) - mean(x)^2) subtracts two "
        "huge nearly-equal numbers and loses the answer; subtract the mean first, then square.")
__t("Large values: subtract the mean before squaring", t6, True)

def t7():
    data = [((i * 37) % 101) / 10 for i in range(50000)]
    m = sum(data) / len(data)
    want = math.sqrt(sum((x - m) ** 2 for x in data) / (len(data) - 1))
    got = std_dev(data)
    assert close(got, want, 1e-9), f"expected {want}, got {got}"
    assert "statistics" not in __src and "numpy" not in __src, "do it by hand: no statistics module and no numpy"
__t("50,000 values, by hand", t7, True)
