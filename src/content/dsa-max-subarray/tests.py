class _Counted(list):
    """A list that counts how many items your code reads. A slice or a full pass
    (for, sum, set, sorted, list, ...) counts every item it touches. Once the count
    passes the test's budget, the test stops with a clear message."""
    reads = 0
    budget = None
    def _read(self, k):
        _Counted.reads += k
        if _Counted.budget is not None and _Counted.reads > _Counted.budget:
            b = _Counted.budget
            _Counted.budget = None
            raise AssertionError(f"stopped after reading more than {b:,} items from a list of {len(self):,}: "
                                 "the code keeps going back over the same items. One or two passes are enough here.")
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
    def __reversed__(self):
        self._read(len(self))
        return super().__reversed__()
    def __contains__(self, x):
        self._read(len(self))
        return super().__contains__(x)
    def index(self, *a):
        self._read(len(self))
        return super().index(*a)
    def count(self, x):
        self._read(len(self))
        return super().count(x)
    def copy(self):
        self._read(len(self))
        return super().copy()

def _limit(data, passes):
    """Allow `passes` full reads of data from now on."""
    _Counted.reads = 0
    _Counted.budget = passes * len(data)

def _unlimit():
    _Counted.budget = None

import random as _random

def _check(profits, got, want):
    assert isinstance(got, (tuple, list)) and len(got) == 3, f"return (best, start, end), got {got!r}"
    best, s, e = got
    assert best == want, f"the best total is {want}, got {best}"
    assert 0 <= s <= e < len(profits), f"start and end must be valid days with start <= end, got start={s}, end={e}"
    total = sum(profits[s:e + 1])
    assert total == best, f"days {s}..{e} add up to {total}, not the {best} you reported"

def t1():
    profits = [-200, 100, -300, 400, -100, 200, 100, -500, 400]
    got = best_stretch(profits)
    _check(profits, got, 600)
    assert tuple(got) == (600, 3, 6), f"days 3 to 6 (400 - 100 + 200 + 100) make 600: expected (600, 3, 6), got {got}"
__t("Finds the best run of days", t1)

def t2():
    profits = [-300, -50, -200]
    got = best_stretch(profits)
    _check(profits, got, -50)
    assert tuple(got) == (-50, 1, 1), f"every day is a loss, so the best run is the single least bad day: expected (-50, 1, 1), got {got}"
__t("Every day is a loss", t2)

def t3():
    profits = [500, -100, 300]
    got = best_stretch(profits)
    _check(profits, got, 700)
__t("Keeps going through a small dip", t3)

def t4():
    got = best_stretch([42])
    assert tuple(got) == (42, 0, 0), f"one day: expected (42, 0, 0), got {got}"
    got = best_stretch([-7])
    assert tuple(got) == (-7, 0, 0), f"one losing day is still the only run: expected (-7, 0, 0), got {got}"
__t("A single day", t4, True)

def t5():
    profits = [0, -1, 0, 3, -5, 2, 1]
    got = best_stretch(profits)
    _check(profits, got, 3)
    profits = [-1, 4, -4, 4, -1]
    got = best_stretch(profits)
    _check(profits, got, 4)
__t("Zeros and ties (any best run is accepted)", t5, True)

def t6():
    rng = _random.Random(1984)
    plain = [rng.randint(-100, 90) for _ in range(50_000)]
    plain[20_000:20_050] = [100] * 50
    profits = _Counted(plain)
    _limit(profits, 3)
    try:
        got = best_stretch(profits)
    finally:
        _unlimit()
    _check(plain, got, 5402)
__t("50,000 days in a few passes", t6, True)
