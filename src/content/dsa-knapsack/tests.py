import random as _random


def _ref(items, cap):
    dp = [0] * (cap + 1)
    for w, v in items:
        for c in range(cap, w - 1, -1):
            if dp[c - w] + v > dp[c]:
                dp[c] = dp[c - w] + v
    return dp[cap]


def _check(items, cap, got, label):
    assert isinstance(got, tuple) and len(got) == 2, f"{label}: return a (best_value, chosen) tuple"
    best, chosen = got
    want = _ref(items, cap)
    assert best == want, f"{label}: the best value is {want}, got {best}"
    assert chosen == sorted(set(chosen)), f"{label}: chosen must be sorted indices, each once"
    assert all(0 <= i < len(items) for i in chosen), f"{label}: index out of range in chosen"
    weight = sum(items[i][0] for i in chosen)
    value = sum(items[i][1] for i in chosen)
    assert weight <= cap, f"{label}: the chosen items weigh {weight}, over the capacity {cap}"
    assert value == best, f"{label}: the chosen items are worth {value}, but best_value says {best}"


def t1():
    items = [(1, 1), (3, 4), (4, 5), (5, 7)]
    got = best_pack(items, 7)
    assert got == (9, [1, 2]), f"weights 3 + 4 = 7 give 4 + 5 = 9: expected (9, [1, 2]), got {got}"
__t("Four items, capacity 7", t1)


def t2():
    items = [(5, 10), (4, 40), (6, 30), (3, 50)]
    _check(items, 10, best_pack(items, 10), "capacity 10")
    got = best_pack([(2, 3)], 10)
    assert got == (3, [0]), f"one item can be packed once only, even if five copies would fit: (3, [0]); got {got}"
__t("Each item at most once", t2)


def t3():
    items = [(10, 60), (20, 100), (30, 120)]
    got = best_pack(items, 50)
    assert got == (220, [1, 2]), f"best value per kg picks 10 + 20 (worth 160), but 20 + 30 is worth 220: expected (220, [1, 2]), got {got}"
__t("Greedy by value per kg is not enough", t3)


def t4():
    assert best_pack([], 10) == (0, []), "no items: (0, [])"
    assert best_pack([(5, 9), (6, 9)], 4) == (0, []), "nothing fits: (0, [])"
    items = [(3, 5), (3, 5), (3, 5)]
    _check(items, 6, best_pack(items, 6), "three equal items, room for two")
__t("Empty bag, nothing fits, ties", t4)


def t5():
    rng = _random.Random(1978)
    items = [(rng.randint(1, 60), rng.randint(1, 100)) for _ in range(25)]
    _check(items, 300, best_pack(items, 300), "25 random items")
__t("25 random items", t5, True)


def t6():
    rng = _random.Random(1957)
    items = [(rng.randint(20, 400), rng.randint(10, 1_000)) for _ in range(110)]
    _check(items, 3_000, best_pack(items, 3_000), "110 items, capacity 3,000")
__t("110 items, capacity 3,000 (2^110 subsets is impossible)", t6, True)
