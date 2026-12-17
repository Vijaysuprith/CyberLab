import random as _random


def t0():
    for bad in ("sorted(", ".sort(", "heapq", "statistics"):
        assert bad not in __src, f"no {bad.rstrip('(')} this time: find the k-th value by partitioning"
__t("Found by partitioning (no sorting)", t0)


def t1():
    marks = [71, 45, 88, 62, 95, 50, 77]
    got = kth_smallest(marks, 4)
    assert got == 71, f"sorted, the scores are 45 50 62 71 77 88 95, so the 4th smallest (the median) is 71; got {got}"
    assert kth_smallest(marks, 1) == 45, "k = 1 is the minimum, 45"
    assert kth_smallest(marks, 7) == 95, "k = len(nums) is the maximum, 95"
__t("Median, minimum and maximum of seven scores", t1)


def t2():
    a = [3, 1, 3, 3, 2, 3]
    want = [1, 2, 3, 3, 3, 3]
    got = [kth_smallest(a, k) for k in range(1, 7)]
    assert got == want, f"repeated values each take a place in the order: expected {want}, got {got}"
__t("Repeated values count once per copy", t2)


def t3():
    a = [9, -4, 0, 12, -4]
    copy = list(a)
    kth_smallest(a, 3)
    assert a == copy, f"the caller's list was changed to {a}; work on a copy"
    for k in (0, 6):
        try:
            kth_smallest(a, k)
        except ValueError:
            pass
        else:
            raise AssertionError(f"k = {k} is outside 1..{len(a)}: raise ValueError")
__t("Input untouched, bad k raises ValueError", t3)


def t4():
    a = [7] * 50_000
    got = kth_smallest(a, 25_000)
    assert got == 7, f"every value is 7, so the answer is 7; got {got}"
    a = [5] * 30_000 + [1] + [9] * 30_000
    got = kth_smallest(a, 1)
    assert got == 1, f"the only value below 5 is 1, got {got}"
__t("50,000 equal values (needs a three-way split)", t4, True)


def t5():
    a = list(range(5_000))
    got = kth_smallest(a, 2_501)
    assert got == 2_500, f"0..4999 already sorted: the 2,501st smallest is 2500, got {got}"
    a.reverse()
    got = kth_smallest(a, 2)
    assert got == 1, f"reversed: the 2nd smallest is 1, got {got}"
__t("Already sorted and reversed input", t5, True)


def t6():
    rng = _random.Random(77)
    a = [rng.randint(-10**6, 10**6) for _ in range(150_000)]
    s = sorted(a)
    for k in (1, 75_000, 75_001, 149_999):
        got = kth_smallest(a, k)
        assert got == s[k - 1], f"150,000 random numbers: the k = {k:,} smallest is {s[k - 1]}, got {got}"
__t("150,000 random numbers", t6, True)
