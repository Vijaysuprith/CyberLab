import random as _random


def t0():
    for bad in ("isqrt", "math.sqrt", "import math", "from math", "decimal", "** 0.5", "**0.5", "** .5", "**.5", "pow("):
        assert bad not in __src, f"found {bad!r} in your code: find the root by binary search with integers only"
__t("Integers and binary search only", t0)


def t1():
    got = [int_sqrt(n) for n in (0, 1, 2, 3, 4, 8, 9, 10, 15, 16, 17)]
    want = [0, 1, 1, 1, 2, 2, 3, 3, 3, 4, 4]
    assert got == want, f"int_sqrt rounds down: for n = 0, 1, 2, 3, 4, 8, 9, 10, 15, 16, 17 expected {want}, got {got}"
__t("Small numbers round down", t1)


def t2():
    got = int_sqrt(1_000_000)
    assert got == 1000, f"1000 * 1000 = 1,000,000: expected 1000, got {got}"
    got = int_sqrt(999_999)
    assert got == 999, f"one less than 1000^2 must give 999, got {got}"
__t("Around a perfect square", t2)


def t3():
    try:
        int_sqrt(-1)
    except ValueError:
        return
    raise AssertionError("int_sqrt(-1) should raise ValueError: a negative number has no real square root")
__t("Negative input raises ValueError", t3)


def t4():
    r = 10**20 + 7
    for n, want in ((r * r, r), (r * r - 1, r - 1), (r * r + 2 * r, r)):
        got = int_sqrt(n)
        assert got == want, (f"int_sqrt({n}) should be {want}, got {got}. A float keeps only about 16 significant "
                             f"digits, so n ** 0.5 cannot tell these numbers apart.")
__t("40-digit numbers where floats are wrong", t4, True)


def t5():
    rng = _random.Random(42)
    for _ in range(1500):
        n = rng.randint(0, 10 ** rng.randint(1, 50))
        r = int_sqrt(n)
        assert r * r <= n < (r + 1) * (r + 1), f"int_sqrt({n}) returned {r}, but the answer r must satisfy r*r <= n < (r+1)*(r+1)"
__t("1,500 random numbers up to 50 digits", t5, True)
