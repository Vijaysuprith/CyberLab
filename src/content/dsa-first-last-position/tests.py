class _Counted(list):
    """A list that counts how many items your code reads (indexing, slicing, for,
    `in`, index(), min(), ...) and stops once the test's budget is passed."""
    reads = 0
    budget = None
    why = ""
    def _read(self, k):
        _Counted.reads += k
        if _Counted.budget is not None and _Counted.reads > _Counted.budget:
            b = _Counted.budget
            _Counted.budget = None
            raise AssertionError(f"stopped after reading more than {b:,} items from a list of {len(self):,}: {_Counted.why}")
    def __getitem__(self, i):
        if isinstance(i, slice):
            r = super().__getitem__(i)
            self._read(len(r))
            return r
        self._read(1)
        return super().__getitem__(i)
    def __iter__(self):
        self._read(len(self))
        return super().__iter__()
    def __contains__(self, x):
        self._read(len(self))
        return super().__contains__(x)
    def index(self, *a):
        self._read(len(self))
        return super().index(*a)
    def count(self, x):
        self._read(len(self))
        return super().count(x)


def _budgeted(fn, budget, why):
    _Counted.reads = 0
    _Counted.budget = budget
    _Counted.why = why
    try:
        return fn()
    finally:
        _Counted.budget = None

import random as _random


def _ref(nums, target):
    idx = [i for i, x in enumerate(nums) if x == target]
    return [idx[0], idx[-1]] if idx else [-1, -1]


def t0():
    assert "import bisect" not in __src and "from bisect" not in __src, "write the two binary searches yourself: no bisect module"
__t("Binary searches written by hand", t0)


def t1():
    stops = [3, 5, 7, 7, 7, 8, 10]
    got = search_range(stops, 7)
    assert got == [2, 4], f"7 appears at indexes 2, 3 and 4 of {stops}: expected [2, 4], got {got}"
__t("A value that repeats in the middle", t1)


def t2():
    nums = [3, 5, 7, 7, 7, 8, 10]
    for target in (6, 1, 11):
        got = search_range(nums, target)
        assert got == [-1, -1], f"{target} is not in {nums}: expected [-1, -1], got {got}"
    got = search_range(nums, 10)
    assert got == [6, 6], f"10 appears once, at index 6: expected [6, 6], got {got}"
__t("Missing values and a value that appears once", t2)


def t3():
    assert search_range([], 4) == [-1, -1], "an empty list: [-1, -1]"
    got = search_range([2, 2, 2, 2], 2)
    assert got == [0, 3], f"the whole list is 2: expected [0, 3], got {got}"
    got = search_range([1, 2, 2], 2)
    assert got == [1, 2], f"the run of 2s reaches the end of the list: expected [1, 2], got {got}"
    got = search_range([2, 2, 3], 2)
    assert got == [0, 1], f"the run of 2s starts at index 0: expected [0, 1], got {got}"
__t("Empty list and runs at the edges", t3)


def t4():
    rng = _random.Random(3)
    for _ in range(400):
        nums = sorted(rng.randint(-4, 4) for _ in range(rng.randint(0, 20)))
        target = rng.randint(-5, 5)
        got, want = search_range(nums, target), _ref(nums, target)
        assert got == want, f"search_range({nums}, {target}) should be {want}, got {got}"
__t("400 small random lists", t4, True)


def t5():
    n = 1_000_000
    nums = _Counted([0] * 3 + [5] * (n - 6) + [9] * 3)
    why = "walking along a run of repeats is O(n). Use one binary search for the left edge and one for the right."
    got = _budgeted(lambda: search_range(nums, 5), 150, why)
    assert got == [3, n - 4], f"5 fills indexes 3 to {n - 4:,}: expected [3, {n - 4}], got {got}"
    got = _budgeted(lambda: search_range(nums, 7), 150, why)
    assert got == [-1, -1], f"7 is not in the list: expected [-1, -1], got {got}"
__t("A million items, one value repeated 999,994 times", t5, True)
