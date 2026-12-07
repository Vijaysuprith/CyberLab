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
    got = gain_without([2, 3, 4, 5])
    assert got == [60, 40, 30, 24], f"bypassing each stage: 3*4*5, 2*4*5, 2*3*5, 2*3*4 = [60, 40, 30, 24], got {got}"
__t("Total gain with each stage bypassed", t1)

def t2():
    got = gain_without([3, 0, 2, 5])
    assert got == [0, 30, 0, 0], (f"stage 1 is dead (gain 0). Bypassing it leaves 3*2*5 = 30; every other answer still "
                                  f"includes the dead stage, so 0. Expected [0, 30, 0, 0], got {got}")
__t("One dead stage", t2)

def t3():
    got = gain_without([-1, 2, -3, 4])
    assert got == [-24, 12, -8, 6], f"inverting stages have negative gain: expected [-24, 12, -8, 6], got {got}"
__t("Negative gains", t3)

def t4():
    got = gain_without([0, 4, 0, 7])
    assert got == [0, 0, 0, 0], f"two dead stages: whichever one you bypass, the other is still there. Expected [0, 0, 0, 0], got {got}"
    got = gain_without([0, 9])
    assert got == [9, 0], f"expected [9, 0], got {got}"
__t("Two dead stages, and a dead stage at the front", t4, True)

def t5():
    got = gain_without([7])
    assert got == [1], f"one stage: bypassing it leaves an empty chain, whose gain is 1 (the empty product). Expected [1], got {got}"
    got = gain_without([])
    assert got == [], f"no stages: expected [], got {got}"
    data = [5, 6, 7]
    gain_without(data)
    assert data == [5, 6, 7], f"do not change the input list; it is now {data}"
__t("Single stage, empty chain, input untouched", t5, True)

def t6():
    rng = _random.Random(238)
    plain = [rng.choice((1, -1, 1, 2, -1)) for _ in range(30_000)]
    plain[17_000] = 0
    rest = 1
    for i, g in enumerate(plain):
        if i != 17_000:
            rest *= g
    gains = _Counted(plain)
    _limit(gains, 4)
    try:
        got = gain_without(gains)
    finally:
        _unlimit()
    assert len(got) == 30_000, f"expected 30,000 answers, got {len(got)}"
    bad = [i for i in range(30_000) if (got[i] != 0) != (i == 17_000)]
    assert not bad, f"only position 17000 (the dead stage) should be non-zero; position {bad[0]} is {got[bad[0]]}"
    assert got[17_000] == rest, "bypassing the dead stage should give the product of all other gains, but the value differs"
__t("30,000 stages in a few passes", t6, True)
