import random as _random
import bisect as _bisect


def _medians_slow(values):
    # Reference: keep a sorted copy and read the middle after every add.
    s, out = [], []
    for v in values:
        _bisect.insort(s, v)
        n = len(s)
        out.append(s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2)
    return out


def _run(values):
    m = MedianFinder()
    got = []
    for v in values:
        m.add(v)
        got.append(m.median())
    return got


def t1():
    got = _run([5, 15, 1, 3])
    want = [5, 10.0, 5, 4.0]
    assert got == want, (
        f"after 5 -> 5; after 5,15 -> (5+15)/2 = 10; after 1,5,15 -> 5; after 1,3,5,15 -> (3+5)/2 = 4. "
        f"Expected medians {want}, got {got}")
__t("Medians after each of 5, 15, 1, 3", t1)


def t2():
    got = _run([2, 4])
    assert got[-1] == 3, f"the median of an even count is the average of the two middle values: (2+4)/2 = 3, got {got[-1]}"
    got = _run([7, 7, 7, 1, 1])
    assert got == [7, 7.0, 7, 7.0, 7], f"repeated values are fine: expected [7, 7.0, 7, 7.0, 7], got {got}"
__t("Even counts average the two middle values", t2)


def t3():
    m = MedianFinder()
    assert m.median() is None, f"nothing added yet: median() should return None, got {m.median()!r}"
    m.add(10)
    assert m.median() == 10, f"one value: the median is that value (10), got {m.median()!r}"
    m.add(-4)
    assert m.median() == 3, f"10 and -4: (10 + -4) / 2 = 3, got {m.median()!r}"
    assert m.median() == 3, "calling median() twice in a row must not change anything"
__t("Empty finder, then median() called between adds", t3)


def t4():
    vals = list(range(20, 0, -1))
    got, want = _run(vals), _medians_slow(vals)
    assert got == want, f"a strictly falling stream 20, 19, ..., 1: expected {want}, got {got}"
__t("A falling stream", t4)


def t5():
    vals = [-3, -1, -2, 0, -5, 4, -100, 100]
    got, want = _run(vals), _medians_slow(vals)
    assert got == want, f"negative numbers and wide jumps: expected {want}, got {got}"
__t("Negative numbers and big jumps", t5, True)


def t6():
    rng = _random.Random(2024)
    vals = [rng.randint(-10**6, 10**6) for _ in range(3000)]
    got, want = _run(vals), _medians_slow(vals)
    bad = next((i for i, (a, b) in enumerate(zip(got, want)) if a != b), None)
    assert bad is None, f"after {bad + 1} values the median should be {want[bad]}, got {got[bad]}"
__t("3,000 random values match a sorted reference", t6, True)


def t7():
    rng = _random.Random(99)
    vals = [rng.randint(0, 1000) for _ in range(40_000)]
    m = MedianFinder()
    for i, v in enumerate(vals):
        m.add(v)
        if i % 4999 == 0 or i == len(vals) - 1:
            s = sorted(vals[: i + 1])
            n = len(s)
            want = s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2
            got = m.median()
            assert got == want, f"after {i + 1} values the median should be {want}, got {got}"
__t("40,000 adds stay fast and correct", t7, True)
