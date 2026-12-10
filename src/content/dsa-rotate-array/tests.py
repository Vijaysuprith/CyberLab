class _Counted(list):
    """A list that counts the work your code makes it do: every item read or
    written, and every item shifted by insert(0, x) or pop(0). Stops past a budget."""
    work = 0
    budget = None
    def _do(self, k):
        _Counted.work += k
        if _Counted.budget is not None and _Counted.work > _Counted.budget:
            b = _Counted.budget
            _Counted.budget = None
            raise AssertionError(f"stopped after more than {b:,} item moves on a list of {len(self):,}: "
                                 "moving one step at a time with pop() and insert(0, x) shifts the whole list "
                                 "every time (O(n * k)). Rotate in a constant number of passes.")
    def __getitem__(self, i):
        if isinstance(i, slice):
            r = super().__getitem__(i)
            self._do(len(r))
            return r
        self._do(1)
        return super().__getitem__(i)
    def __setitem__(self, i, v):
        if isinstance(i, slice):
            v = list(v)
            self._do(len(v))
        else:
            self._do(1)
        super().__setitem__(i, v)
    def __iter__(self):
        self._do(len(self))
        return super().__iter__()
    def insert(self, i, v):
        self._do(len(self) - min(max(i if i >= 0 else len(self) + i, 0), len(self)) + 1)
        super().insert(i, v)
    def pop(self, i=-1):
        j = i if i >= 0 else len(self) + i
        self._do(len(self) - j)
        return super().pop(i)

def _run(nums, k):
    before = nums
    got = rotate_right(nums, k)
    assert got is None, "rotate the list in place and return None (like list.sort())"
    assert nums is before, "change the list you were given"
    return nums

def t1():
    roster = ["Anil", "Bhavna", "Chetan", "Divya", "Eshan", "Farah", "Gopal"]
    _run(roster, 3)
    want = ["Eshan", "Farah", "Gopal", "Anil", "Bhavna", "Chetan", "Divya"]
    assert roster == want, f"the last 3 move to the front: expected {want}, got {roster}"
__t("Rotates the duty roster 3 places", t1)

def t2():
    nums = [1, 2, 3, 4, 5, 6, 7]
    _run(nums, 9)
    assert nums == [6, 7, 1, 2, 3, 4, 5], f"9 steps on 7 items is the same as 2 steps: expected [6, 7, 1, 2, 3, 4, 5], got {nums}"
__t("k larger than the list wraps around", t2)

def t3():
    nums = [-1, -100, 3, 99]
    _run(nums, 2)
    assert nums == [3, 99, -1, -100], f"expected [3, 99, -1, -100], got {nums}"
    nums = [1, 2, 3]
    _run(nums, 3)
    assert nums == [1, 2, 3], f"k equal to the length is a full turn: expected [1, 2, 3], got {nums}"
__t("Half turn and full turn", t3)

def t4():
    nums = []
    _run(nums, 5)
    assert nums == [], f"an empty list stays empty (and must not divide by zero): got {nums}"
    nums = [42]
    _run(nums, 1_000_000)
    assert nums == [42], f"one item never moves: got {nums}"
    nums = [1, 2]
    _run(nums, 0)
    assert nums == [1, 2], f"k = 0 changes nothing: got {nums}"
__t("Empty list, one item, k = 0", t4, True)

def t5():
    n, k = 100_000, 123_456_789
    nums = _Counted(range(n))
    _Counted.work = 0
    _Counted.budget = 10 * n
    try:
        _run(nums, k)
    finally:
        _Counted.budget = None
    s = k % n
    want_first = n - s
    assert list.__getitem__(nums, 0) == want_first and list.__getitem__(nums, s) == 0 and list.__len__(nums) == n, \
        f"after rotating {n:,} items by {k:,} (= {s:,} steps), position 0 should hold {want_first} and position {s} should hold 0"
    assert list(list.__iter__(nums)) == list(range(want_first, n)) + list(range(want_first)), "the rotated list is not in the right order"
__t("100,000 items, a huge k", t5, True)

def t6():
    nums = _Counted(range(60_000))
    _Counted.work = 0
    _Counted.budget = 10 * 60_000
    try:
        _run(nums, 30_000)
    finally:
        _Counted.budget = None
    assert list(list.__iter__(nums)) == list(range(30_000, 60_000)) + list(range(30_000)), "the two halves should swap places"
__t("60,000 items rotated by half, in a few passes", t6, True)
