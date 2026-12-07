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

def t1():
    got = count_stretches([200, 300, 500, 100, 400], 500)
    assert got == 3, f"[200, 300], [500] and [100, 400] each total 500: expected 3, got {got}"
__t("Counts stretches that hit the target", t1)

def t2():
    got = count_stretches([300, -100, 100, 300], 300)
    assert got == 4, (f"[300] at the start, [300, -100, 100], [-100, 100, 300] and [300] at the end each total 300: expected 4, got {got}. "
                      "A negative day can bring a too-big total back to k.")
__t("Negative days (spending more than collected)", t2)

def t3():
    got = count_stretches([0, 0, 0], 0)
    assert got == 6, f"three zero days: [0] x3, [0, 0] x2 and [0, 0, 0] all total 0: expected 6, got {got}"
__t("Days with zero net count too", t3)

def t4():
    got = count_stretches([1, -1, 1, -1], 0)
    assert got == 4, f"[1, -1] twice, [-1, 1] once, and the whole list: expected 4, got {got}"
    got = count_stretches([5, 5, 5], 0)
    assert got == 0, f"no stretch of positive days can total 0: expected 0, got {got}"
__t("Target of zero (balanced stretches)", t4, True)

def t5():
    got = count_stretches([], 0)
    assert got == 0, f"no days, no stretches (the empty stretch does not count): expected 0, got {got}"
    got = count_stretches([7], 7)
    assert got == 1, f"one day of exactly 7: expected 1, got {got}"
    got = count_stretches([-3, -2], -5)
    assert got == 1, f"k can be negative: [-3, -2] totals -5, expected 1, got {got}"
__t("Empty, single day and a negative target", t5, True)

def t6():
    rng = _random.Random(560)
    plain = [rng.randint(-3, 3) for _ in range(30_000)]
    nets = _Counted(plain)
    _limit(nets, 3)
    try:
        got = count_stretches(nets, 4)
    finally:
        _unlimit()
    assert got == 1_870_543, f"30,000 days with values from -3 to 3, k = 4: expected 1870543, got {got}"
__t("30,000 days in a few passes", t6, True)
