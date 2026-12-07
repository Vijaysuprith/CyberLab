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
    sales = [1200, 900, 1500, 700, 1100]
    got = range_totals(sales, [(0, 2), (1, 3), (4, 4)])
    assert got == [3600, 3100, 1100], (f"days 0-2: 1200+900+1500 = 3600, days 1-3: 900+1500+700 = 3100, day 4 alone: 1100. "
                                       f"Expected [3600, 3100, 1100], got {got}")
__t("Totals for a few date ranges", t1)

def t2():
    sales = [500, -200, 300, 400]
    got = range_totals(sales, [(0, 3), (1, 2), (0, 0), (3, 3)])
    assert got == [1000, 100, 500, 400], f"both ends are included and refunds are negative: expected [1000, 100, 500, 400], got {got}"
__t("Both ends included, refund days count", t2)

def t3():
    rng = _random.Random(7)
    plain = [rng.randint(-50, 2000) for _ in range(180)]
    queries = []
    for _ in range(2000):
        a, b = rng.randrange(180), rng.randrange(180)
        queries.append((min(a, b), max(a, b)))
    sales = _Counted(plain)
    _limit(sales, 3)
    try:
        got = range_totals(sales, queries)
    finally:
        _unlimit()
    l, r = queries[0]
    assert got[0] == sum(plain[l:r + 1]), f"query {queries[0]}: expected {sum(plain[l:r + 1])}, got {got[0]}"
    assert len(got) == 2000, f"expected 2000 answers, got {len(got)}"
__t("A semester (180 days), 2,000 queries, a few passes over the sales", t3)

def t4():
    got = range_totals([42], [(0, 0), (0, 0)])
    assert got == [42, 42], f"one day, asked twice: expected [42, 42], got {got}"
    got = range_totals([1, 2, 3], [])
    assert got == [], f"no queries: expected [], got {got}"
__t("One day, and no queries", t4, True)

def t5():
    sales = [0, 0, 5, -5, 0]
    got = range_totals(sales, [(0, 4), (2, 3), (0, 1), (1, 4)])
    assert got == [0, 0, 0, 0], f"every range here nets to zero: expected [0, 0, 0, 0], got {got}"
__t("Zeros and ranges that cancel out", t5, True)

def t6():
    rng = _random.Random(2024)
    n = 40_000
    plain = [rng.randint(-1000, 5000) for _ in range(n)]
    queries = [(0, n - 1), (n - 1, n - 1), (123, 39_876)]
    for _ in range(20_000):
        a, b = rng.randrange(n), rng.randrange(n)
        queries.append((min(a, b), max(a, b)))
    sales = _Counted(plain)
    _limit(sales, 3)
    try:
        got = range_totals(sales, queries)
    finally:
        _unlimit()
    assert len(got) == len(queries), f"expected {len(queries)} answers, got {len(got)}"
    for i in (0, 1, 2, 5_000, 20_002):
        l, r = queries[i]
        want = sum(plain[l:r + 1])
        assert got[i] == want, f"query {i} {queries[i]}: expected {want}, got {got[i]}"
__t("40,000 days and 20,000 queries", t6, True)
