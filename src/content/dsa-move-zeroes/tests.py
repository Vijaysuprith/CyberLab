import random as _random

class _Counted(list):
    """A list that counts the work your code makes it do: items read or written,
    and items shifted by remove(), pop(i), insert(i, x) or del. Stops past a budget."""
    work = 0
    budget = None
    def _do(self, k):
        _Counted.work += k
        if _Counted.budget is not None and _Counted.work > _Counted.budget:
            b = _Counted.budget
            _Counted.budget = None
            raise AssertionError(f"stopped after more than {b:,} item moves on a list of {len(self):,}: "
                                 "remove(0) or pop(i) shifts everything after it, once per zero (O(n^2)). "
                                 "Use a write pointer and swap instead.")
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
    def __delitem__(self, i):
        self._do(len(self))
        super().__delitem__(i)
    def __iter__(self):
        self._do(len(self))
        return super().__iter__()
    def remove(self, x):
        self._do(len(self))
        super().remove(x)
    def insert(self, i, v):
        self._do(len(self))
        super().insert(i, v)
    def pop(self, i=-1):
        self._do(len(self) - (i if i >= 0 else len(self) + i))
        return super().pop(i)
    def index(self, *a):
        self._do(len(self))
        return super().index(*a)
    def count(self, x):
        self._do(len(self))
        return super().count(x)

def _run(amounts):
    before = amounts
    got = move_zeroes(amounts)
    assert got is None, "change the list in place and return None (like list.sort())"
    assert amounts is before, "change the list you were given"

def t1():
    a = [250, 0, 40, 0, 1200, 99]
    _run(a)
    assert a == [250, 40, 1200, 99, 0, 0], f"payments keep their order, failed ones go last: expected [250, 40, 1200, 99, 0, 0], got {a}"
__t("Pushes failed payments to the end", t1)

def t2():
    a = [0, 1, 0, 3, 12]
    _run(a)
    assert a == [1, 3, 12, 0, 0], f"expected [1, 3, 12, 0, 0], got {a}"
__t("Keeps the order of the other amounts", t2)

def t3():
    a = [0, 0, 0, 5]
    _run(a)
    assert a == [5, 0, 0, 0], f"expected [5, 0, 0, 0], got {a}"
    a = [7, 8, 9]
    _run(a)
    assert a == [7, 8, 9], f"no zeroes: nothing moves, got {a}"
__t("Leading zeroes and no zeroes", t3)

def t4():
    a = []
    _run(a)
    assert a == [], f"empty stays empty, got {a}"
    a = [0]
    _run(a)
    assert a == [0], f"a single zero stays, got {a}"
    a = [0, 0, 0]
    _run(a)
    assert a == [0, 0, 0], f"all zeroes stay, got {a}"
__t("Empty list and all zeroes", t4, True)

def t5():
    a = [-5, 0, 3, 0, -1, 0]
    _run(a)
    assert a == [-5, 3, -1, 0, 0, 0], f"refunds (negative amounts) are not zero: expected [-5, 3, -1, 0, 0, 0], got {a}"
__t("Negative amounts are not zero", t5, True)

def t6():
    rng = _random.Random(2016)
    plain = [0 if rng.random() < 0.5 else rng.randint(1, 5000) for _ in range(100_000)]
    want = [x for x in plain if x != 0] + [0] * plain.count(0)
    a = _Counted(plain)
    _Counted.work = 0
    _Counted.budget = 6 * len(a)
    try:
        _run(a)
    finally:
        _Counted.budget = None
    assert list(list.__iter__(a)) == want, "the 100,000 amounts are not in the right order after moving the zeroes"
__t("100,000 payments, half of them failed", t6, True)
