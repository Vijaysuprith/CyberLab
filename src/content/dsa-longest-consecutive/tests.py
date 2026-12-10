import random as _random

class _Counted(list):
    """A list that counts how many items your code reads (indexing, slicing, for,
    `in`, set(), sorted(), ...) and stops once the test's budget is passed."""
    reads = 0
    budget = None
    def _read(self, k):
        _Counted.reads += k
        if _Counted.budget is not None and _Counted.reads > _Counted.budget:
            b = _Counted.budget
            _Counted.budget = None
            raise AssertionError(f"stopped after reading more than {b:,} items from a list of {len(self):,}: "
                                 "the code searches the list again and again (O(n^2)). Put the days in a set once "
                                 "and ask the set instead.")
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

def t1():
    got = longest_streak([100, 4, 200, 1, 3, 2])
    assert got == 4, f"days 1, 2, 3, 4 make a run of 4 (100 and 200 stand alone): expected 4, got {got}"
__t("Finds the longest streak in an unsorted list", t1)

def t2():
    got = longest_streak([5, 6, 6, 7, 5, 8])
    assert got == 4, f"solving twice on day 5 or 6 does not break the streak 5, 6, 7, 8: expected 4, got {got}"
__t("Repeated days do not break a streak", t2)

def t3():
    got = longest_streak([0, 3, 7, 2, 5, 8, 4, 6, 0, 1])
    assert got == 9, f"0 through 8 are all there: expected 9, got {got}"
__t("A long streak in scrambled order", t3)

def t4():
    got = longest_streak([])
    assert got == 0, f"no days at all: expected 0, got {got}"
    got = longest_streak([42])
    assert got == 1, f"one day is a streak of 1: expected 1, got {got}"
    got = longest_streak([9, 9, 9])
    assert got == 1, f"the same day three times is still a streak of 1: expected 1, got {got}"
__t("Empty list, one day, one day repeated", t4, True)

def t5():
    got = longest_streak([-3, -1, -2, 0, 10, 11])
    assert got == 4, f"-3, -2, -1, 0 is a run of 4: expected 4, got {got}"
__t("Negative day numbers", t5, True)

def t6():
    rng = _random.Random(7)
    plain = list(range(0, 300_000, 3))          # 100,000 isolated days: no run longer than 1
    plain[40_000:40_000] = list(range(500_001, 500_001 + 777))
    rng.shuffle(plain)
    days = _Counted(plain)
    _Counted.reads = 0
    _Counted.budget = 4 * len(days)
    try:
        got = longest_streak(days)
    finally:
        _Counted.budget = None
    assert got == 777, f"the only run longer than 1 is 500001..500777: expected 777, got {got}"
__t("100,000 days in a few passes", t6, True)
