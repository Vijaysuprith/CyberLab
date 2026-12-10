import random as _random

class _Num(int):
    """An int that counts every addition it takes part in, and stops past a budget."""
    adds = 0
    budget = None
    def _tick(self):
        _Num.adds += 1
        if _Num.budget is not None and _Num.adds > _Num.budget:
            b = _Num.budget
            _Num.budget = None
            raise AssertionError(f"stopped after more than {b:,} additions: trying every triple is O(n^3). "
                                 "Sort once, fix the first value, and find the other two with two pointers.")
    def __add__(self, other):
        self._tick()
        return int(self) + int(other)
    def __radd__(self, other):
        self._tick()
        return int(other) + int(self)

def _norm(got):
    assert isinstance(got, list), f"return a list of triples, got {type(got).__name__}"
    out = []
    for t in got:
        assert len(t) == 3, f"each triple has 3 values, got {t!r}"
        out.append([int(x) for x in t])
    return out

def _ref(nums):
    nums = sorted(nums)
    res = set()
    for i in range(len(nums)):
        seen = set()
        for j in range(i + 1, len(nums)):
            c = -nums[i] - nums[j]
            if c in seen:
                res.add(tuple(sorted((nums[i], c, nums[j]))))
            seen.add(nums[j])
    return sorted(list(t) for t in res)

def t1():
    got = _norm(three_sum([-1, 0, 1, 2, -1, -4]))
    want = [[-1, -1, 2], [-1, 0, 1]]
    assert got == want, f"expected {want}, got {got}"
__t("Finds the zero-sum triples", t1)

def t2():
    got = _norm(three_sum([-2, 0, 0, 2, 2]))
    want = [[-2, 0, 2]]
    assert got == want, f"[-2, 0, 2] can be built twice from these positions but is listed once: expected {want}, got {got}"
__t("Each triple is listed once", t2)

def t3():
    got = _norm(three_sum([0, 1, 1]))
    assert got == [], f"no three values sum to zero: expected [], got {got}"
    got = _norm(three_sum([0, 0, 0]))
    assert got == [[0, 0, 0]], f"three zeroes at three positions make [0, 0, 0]: expected [[0, 0, 0]], got {got}"
__t("No triple, and three zeroes", t3)

def t4():
    got = _norm(three_sum([]))
    assert got == [], f"empty input: expected [], got {got}"
    got = _norm(three_sum([1, -1]))
    assert got == [], f"two values cannot make a triple: expected [], got {got}"
    got = _norm(three_sum([0, 0, 0, 0, 0, 0]))
    assert got == [[0, 0, 0]], f"many zeroes still give one triple: expected [[0, 0, 0]], got {got}"
__t("Too few values and many zeroes", t4, True)

def t5():
    nums = [3, -2, 1, 0, -3, 2, -1, 3, -2, 1, 0, 4, -4]
    got = _norm(three_sum(nums))
    want = _ref(nums)
    assert got == want, f"expected {want}, got {got}"
    got = _norm(three_sum([1, 1, -2]))
    assert got == [[-2, 1, 1]], f"a value may be used twice only if it appears twice: expected [[-2, 1, 1]], got {got}"
    got = _norm(three_sum([1, -2]))
    assert got == [], f"[-2, 1, 1] needs 1 twice, but it appears once: expected [], got {got}"
__t("Duplicates everywhere, sorted output", t5, True)

def t6():
    rng = _random.Random(1995)
    plain = [rng.randint(-5000, 5000) for _ in range(600)]
    want = _ref(plain)
    nums = [_Num(x) for x in plain]
    _Num.adds = 0
    _Num.budget = 3 * len(nums) ** 2
    try:
        got = three_sum(nums)
    finally:
        _Num.budget = None
    got = _norm(got)
    assert got == want, f"expected {len(want)} triples, got {len(got)}; the first ones differ: {want[:3]} vs {got[:3]}"
__t("600 values in O(n^2)", t6, True)
