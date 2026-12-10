import random as _random

class _Counted(list):
    """A list that counts how many temperatures your code reads and stops past a budget."""
    reads = 0
    budget = None
    def _read(self, k):
        _Counted.reads += k
        if _Counted.budget is not None and _Counted.reads > _Counted.budget:
            b = _Counted.budget
            _Counted.budget = None
            raise AssertionError(f"stopped after reading more than {b:,} temperatures from a list of {len(self):,}: "
                                 "scanning forward from every day is O(n^2) when the weather keeps cooling. "
                                 "Keep a stack of days still waiting for a warmer one.")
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

def _brute(t):
    out = []
    for i in range(len(t)):
        d = 0
        for j in range(i + 1, len(t)):
            if t[j] > t[i]:
                d = j - i
                break
        out.append(d)
    return out

def t1():
    temps = [73, 74, 75, 71, 69, 72, 76, 73]
    got = days_until_warmer(temps)
    want = [1, 1, 4, 2, 1, 1, 0, 0]
    assert list(got) == want, f"expected {want}, got {list(got)}"
__t("The classic week", t1)

def t2():
    temps = [31, 29, 28, 30, 33]
    got = days_until_warmer(temps)
    want = [4, 2, 1, 1, 0]
    assert list(got) == want, f"day 0 (31) waits until day 4 (33): expected {want}, got {list(got)}"
__t("A warmer day several days away", t2)

def t3():
    got = days_until_warmer([30, 30, 31])
    assert list(got) == [2, 1, 0], f"an equal temperature is not warmer: expected [2, 1, 0], got {list(got)}"
    got = days_until_warmer([30, 40, 50, 60])
    assert list(got) == [1, 1, 1, 0], f"warming every day: expected [1, 1, 1, 0], got {list(got)}"
__t("Equal is not warmer", t3)

def t4():
    got = days_until_warmer([])
    assert list(got) == [], f"no days: expected [], got {list(got)}"
    got = days_until_warmer([25])
    assert list(got) == [0], f"one day never sees a warmer one: expected [0], got {list(got)}"
    got = days_until_warmer([9, 8, 7, 6])
    assert list(got) == [0, 0, 0, 0], f"cooling every day: expected [0, 0, 0, 0], got {list(got)}"
__t("Empty, one day, always cooling", t4, True)

def t5():
    rng = _random.Random(42)
    for _ in range(40):
        temps = [rng.randint(-5, 10) for _ in range(rng.randint(1, 30))]
        got = days_until_warmer(temps)
        want = _brute(temps)
        assert list(got) == want, f"for {temps}: expected {want}, got {list(got)}"
__t("Matches a forward scan on random weeks, cold days included", t5, True)

def t6():
    n = 100_000
    plain = [40_000 - i // 2 for i in range(n - 1)] + [50_000]   # cooling for months, then one hot day
    temps = _Counted(plain)
    _Counted.reads = 0
    _Counted.budget = 5 * n
    try:
        got = days_until_warmer(temps)
    finally:
        _Counted.budget = None
    got = list(got)
    assert len(got) == n, f"return one answer per day: expected {n:,}, got {len(got):,}"
    assert got[0] == n - 1 and got[n - 2] == 1 and got[-1] == 0, \
        f"every day waits for the last one: expected answer[0] = {n - 1}, answer[-2] = 1, answer[-1] = 0, got {got[0]}, {got[n - 2]}, {got[-1]}"
    assert got[1] == n - 2 and got[2] == n - 3, "equal neighbours are not warmer, so day 1 also waits for the last day"
__t("100,000 days of cooling, in O(n)", t6, True)
