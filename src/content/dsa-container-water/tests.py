import random as _random

class _Counted(list):
    """A list that counts how many items your code reads and stops past a budget."""
    reads = 0
    budget = None
    def _read(self, k):
        _Counted.reads += k
        if _Counted.budget is not None and _Counted.reads > _Counted.budget:
            b = _Counted.budget
            _Counted.budget = None
            raise AssertionError(f"stopped after reading more than {b:,} heights from a list of {len(self):,}: "
                                 "trying every pair of walls is O(n^2). Start with the widest pair and move one side inward each step.")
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

def _brute(h):
    return max((min(h[i], h[j]) * (j - i) for i in range(len(h)) for j in range(i + 1, len(h))), default=0)

def t1():
    got = max_water([1, 8, 6, 2, 5, 4, 8, 3, 7])
    assert got == 49, f"the walls of height 8 (index 1) and 7 (index 8) hold min(8, 7) * 7 = 49: expected 49, got {got}"
__t("The classic example", t1)

def t2():
    got = max_water([1, 1])
    assert got == 1, f"two walls of height 1, 1 apart: expected 1, got {got}"
    got = max_water([4, 3, 2, 1, 4])
    assert got == 16, f"the two 4s at the ends hold 4 * 4 = 16: expected 16, got {got}"
__t("Small cases", t2)

def t3():
    h = [2, 3, 10, 5, 7, 8, 9]
    got = max_water(h)
    assert got == 36, f"walls 10 (index 2) and 9 (index 6) hold 9 * 4 = 36: expected 36, got {got}"
__t("The best pair is not at the ends", t3)

def t4():
    got = max_water([])
    assert got == 0, f"no walls hold no water: expected 0, got {got}"
    got = max_water([5])
    assert got == 0, f"one wall holds no water: expected 0, got {got}"
    got = max_water([0, 0, 0])
    assert got == 0, f"zero-height walls hold nothing: expected 0, got {got}"
__t("Fewer than two walls, and flat ground", t4, True)

def t5():
    rng = _random.Random(11)
    for _ in range(60):
        h = [rng.randint(0, 30) for _ in range(rng.randint(2, 25))]
        got = max_water(h)
        want = _brute(h)
        assert got == want, f"for heights {h} the best pair holds {want}, got {got}"
__t("Matches trying every pair on random walls", t5, True)

def t6():
    rng = _random.Random(2024)
    n = 100_000
    plain = [rng.randint(1, 10_000) for _ in range(n)]
    plain[30_000] = 1_000_000
    plain[90_000] = 1_000_000
    h = _Counted(plain)
    _Counted.reads = 0
    _Counted.budget = 4 * n
    try:
        got = max_water(h)
    finally:
        _Counted.budget = None
    assert got == 60_000_000_000, f"the two walls of 1,000,000 are 60,000 apart: expected 60,000,000,000, got {got:,}"
__t("100,000 walls in one sweep", t6, True)
