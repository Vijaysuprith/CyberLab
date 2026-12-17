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


def _hours(sets, k):
    return sum(-(-p // k) for p in sets)


def _check_min(sets, hours, got):
    # got must finish in time, and got - 1 must not.
    assert isinstance(got, int) and got >= 1, f"the answer must be a whole number of at least 1, got {got!r}"
    assert _hours(sets, got) <= hours, f"at speed {got} you need {_hours(sets, got)} hours, more than the {hours} you have"
    assert got == 1 or _hours(sets, got - 1) > hours, (
        f"speed {got - 1} also finishes in {_hours(sets, got - 1)} <= {hours} hours, so {got} is not the minimum")


def t1():
    got = min_speed([3, 6, 7, 11], 8)
    assert got == 4, (f"at 4 problems an hour the sets take 1 + 2 + 2 + 3 = 8 hours; at 3 they take 1 + 2 + 3 + 4 = 10. "
                      f"Expected 4, got {got}")
__t("Four sets in eight hours", t1)


def t2():
    got = min_speed([30, 11, 23, 4, 20], 5)
    assert got == 30, f"5 sets in 5 hours: every set must be done in one hour, so k = the biggest set = 30; got {got}"
    got = min_speed([30, 11, 23, 4, 20], 6)
    assert got == 23, f"with one spare hour the 30-problem set can take two hours at 23 (2 + 1 + 1 + 1 + 1 = 6); got {got}"
__t("Exactly as many hours as sets, then one more", t2)


def t3():
    got = min_speed([5, 5], 1)
    assert got == -1, f"two sets cannot fit in one hour at any speed: expected -1, got {got}"
    got = min_speed([7], 100)
    assert got == 1, f"one set of 7 with 100 hours: speed 1 is enough; got {got}"
__t("Impossible plans and lots of spare time", t3)


def t4():
    got = min_speed([10**9], 2)
    assert got == 500_000_000, f"10^9 problems in 2 hours needs 500,000,000 an hour; got {got}"
    got = min_speed([10**9, 1], 3)
    assert got == 500_000_000, f"the 1-problem set takes an hour, leaving 2 for the big one: 500,000,000; got {got}"
    got = min_speed([10**9 - 1], 3)
    assert got == 333_333_333, f"999,999,999 in 3 hours: 333,333,333 an hour exactly; got {got}"
__t("Huge sets", t4, True)


def t5():
    rng = _random.Random(21)
    for _ in range(300):
        sets = [rng.randint(1, 60) for _ in range(rng.randint(1, 8))]
        hours = rng.randint(len(sets), 3 * sum(sets) // 2 + len(sets))
        _check_min(sets, hours, min_speed(sets, hours))
__t("300 random small plans", t5, True)


def t6():
    rng = _random.Random(9)
    n = 20_000
    sets = _Counted(rng.randint(1, 10**9) for _ in range(n))
    plain = list(sets)
    hours = n + 7_777
    got = _budgeted(lambda: min_speed(sets, hours), 45 * n,
                    "trying speeds one by one is far too slow. Each check costs one pass; binary search needs about 30.")
    _check_min(plain, hours, got)
__t("20,000 sets of up to a billion problems in about 30 passes", t6, True)
