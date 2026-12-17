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


def _rot(n, k, step=1):
    base = list(range(0, n * step, step))
    return base[k:] + base[:k]


def t1():
    nums = [40, 50, 60, 10, 20, 30]
    got = search_rotated(nums, 20)
    assert got == 4, f"20 sits at index 4 of {nums}; got {got}"
    got = search_rotated(nums, 50)
    assert got == 1, f"50 sits at index 1 of {nums}; got {got}"
__t("Find values on both sides of the rotation", t1)


def t2():
    nums = [40, 50, 60, 10, 20, 30]
    for target in (35, 5, 70):
        got = search_rotated(nums, target)
        assert got == -1, f"{target} is not in {nums}: expected -1, got {got}"
__t("Missing values return -1", t2)


def t3():
    nums = [10, 20, 30, 40, 50]
    got = [search_rotated(nums, x) for x in nums]
    assert got == [0, 1, 2, 3, 4], f"a list rotated by 0 is just sorted: expected [0, 1, 2, 3, 4], got {got}"
    nums = [50, 10, 20, 30, 40]
    got = [search_rotated(nums, x) for x in nums]
    assert got == [0, 1, 2, 3, 4], f"rotated by one, every value must still be found at its index: got {got}"
__t("Rotated by zero and by one", t3)


def t4():
    assert search_rotated([], 3) == -1, "an empty list contains nothing: -1"
    assert search_rotated([7], 7) == 0, "a single item is found at index 0"
    assert search_rotated([7], 8) == -1, "a single item that does not match: -1"
    assert search_rotated([2, 1], 1) == 1 and search_rotated([2, 1], 2) == 0, "two items, rotated: 2 at 0, 1 at 1"
__t("Empty, one item, two items", t4, True)


def t5():
    for n in range(1, 40):
        for k in range(n):
            nums = _rot(n, k, 3)
            for i, x in enumerate(nums):
                got = search_rotated(nums, x)
                assert got == i, f"in {nums} the value {x} is at index {i}; got {got}"
            for x in (-1, 1, 3 * n):
                got = search_rotated(nums, x)
                assert got == -1, f"{x} is not in {nums}: expected -1, got {got}"
__t("Every rotation of every list up to 39 items", t5, True)


def t6():
    n = 1 << 20
    for k, target_index in ((123_457, 900_000), (n - 3, 5), (1, n - 1)):
        nums = _Counted(_rot(n, k, 2))
        target = (target_index + k) % n * 2
        got = _budgeted(lambda: search_rotated(nums, target), 200,
                        "that is a scan, not a binary search. Halve the range every step.")
        assert got == target_index, f"in a rotated list of {n:,} items, {target} is at index {target_index:,}; got {got}"
        got = _budgeted(lambda: search_rotated(nums, target + 1), 200, "even a miss should take only about 20 steps.")
        assert got == -1, f"{target + 1} is odd and the list holds only even numbers: expected -1, got {got}"
__t("A million items in about 60 reads", t6, True)
