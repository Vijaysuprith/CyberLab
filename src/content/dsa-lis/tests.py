import random as _random
from bisect import bisect_left as _bl


def _len(nums):
    t = []
    for x in nums:
        j = _bl(t, x)
        t[j:j + 1] = [x]
    return len(t)


def _check(nums, got, label):
    assert isinstance(got, list), f"{label}: return a list"
    assert len(got) == _len(nums), f"{label}: the longest increasing subsequence has length {_len(nums)}, got length {len(got)}"
    assert all(a < b for a, b in zip(got, got[1:])), f"{label}: the values must be strictly increasing"
    it = iter(nums)
    assert all(any(x == y for y in it) for x in got), f"{label}: the values must appear in nums in this order"


def t1():
    nums = [10, 9, 2, 5, 3, 7, 101, 18]
    got = longest_increasing(nums)
    _check(nums, got, "[10, 9, 2, 5, 3, 7, 101, 18]")
__t("Example: length 4", t1)


def t2():
    nums = [3, 4, 5, 1]
    got = longest_increasing(nums)
    assert got == [3, 4, 5], f"the only longest is [3, 4, 5]; [1, 4, 5] is not in order in nums. Got {got}"
__t("A later small value must not sneak in", t2)


def t3():
    nums = [7, 7, 7, 7]
    got = longest_increasing(nums)
    assert got == [7], f"strictly increasing: equal values do not count, so the answer is [7]; got {got}"
    assert longest_increasing([]) == [], "empty list gives []"
__t("Equal values and empty input", t3)


def t4():
    marks = [52, 61, 48, 70, 66, 74, 59, 81, 77, 90]
    got = longest_increasing(marks)
    _check(marks, got, "ten weekly mock-test scores")
__t("Weekly mock-test scores", t4)


def t5():
    nums = list(range(50_000, 0, -1))
    got = longest_increasing(nums)
    assert len(got) == 1, f"a strictly decreasing list has no increasing pair: length 1, got {len(got)}"
    nums = list(range(60_000))
    got = longest_increasing(nums)
    assert got == nums, "an already sorted list is its own answer"
__t("Sorted and reversed lists of 50,000+", t5, True)


def t6():
    rng = _random.Random(1999)
    nums = [rng.randint(-10**6, 10**6) for _ in range(100_000)]
    got = longest_increasing(nums)
    _check(nums, got, "100,000 random numbers")
__t("100,000 random numbers (O(n^2) is too slow)", t6, True)
