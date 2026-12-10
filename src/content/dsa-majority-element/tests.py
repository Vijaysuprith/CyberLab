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
            raise AssertionError(f"stopped after reading more than {b:,} votes from a list of {len(self):,}: "
                                 "counting each candidate with a fresh pass over the list is O(n^2). Two passes are enough.")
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
    def count(self, x):
        self._read(len(self))
        return super().count(x)
    def index(self, *a):
        self._read(len(self))
        return super().index(*a)

def t1():
    votes = ["Asha", "Ravi", "Asha", "Asha", "Meera", "Asha", "Ravi"]
    got = majority(votes)
    assert got == "Asha", f"Asha has 4 of 7 votes, more than half: expected 'Asha', got {got!r}"
__t("Finds the class rep with a majority", t1)

def t2():
    votes = ["Asha", "Ravi", "Meera", "Asha", "Ravi", "Meera"]
    got = majority(votes)
    assert got is None, f"nobody has more than 3 of 6 votes: expected None, got {got!r}"
__t("No majority means None", t2)

def t3():
    votes = ["Ravi", "Asha", "Ravi", "Asha"]
    got = majority(votes)
    assert got is None, f"a 2-2 tie is exactly half, not more than half: expected None, got {got!r}"
    votes = ["Ravi", "Asha", "Ravi", "Asha", "Ravi"]
    got = majority(votes)
    assert got == "Ravi", f"3 of 5 is a majority: expected 'Ravi', got {got!r}"
__t("Exactly half is not enough", t3)

def t4():
    got = majority([])
    assert got is None, f"no votes: expected None, got {got!r}"
    got = majority(["Kiran"])
    assert got == "Kiran", f"one vote out of one is a majority: expected 'Kiran', got {got!r}"
__t("No votes and a single vote", t4, True)

def t5():
    votes = ["A", "A", "B", "C", "D", "A", "E", "A", "A"]
    got = majority(votes)
    assert got == "A", f"A has 5 of 9 even though the others interrupt it: expected 'A', got {got!r}"
    votes = ["B", "C", "A", "A", "A"]
    got = majority(votes)
    assert got == "A", f"the majority can be bunched at the end: expected 'A', got {got!r}"
    votes = ["A", "A", "B", "B", "C"]
    got = majority(votes)
    assert got is None, f"the survivor of pass one is 'C', but it has 1 of 5 votes: expected None, got {got!r}"
__t("Order of votes does not fool it", t5, True)

def t6():
    rng = _random.Random(1981)
    names = [f"cand{i}" for i in range(2000)]
    plain = ["cand7"] * 50_001 + [rng.choice(names[8:]) for _ in range(49_999)]
    rng.shuffle(plain)
    votes = _Counted(plain)
    _Counted.reads = 0
    _Counted.budget = 3 * len(votes)
    try:
        got = majority(votes)
    finally:
        _Counted.budget = None
    assert got == "cand7", f"cand7 has 50,001 of 100,000 votes: expected 'cand7', got {got!r}"
    plain = ["cand7"] * 50_000 + ["cand9"] * 50_000
    rng.shuffle(plain)
    votes = _Counted(plain)
    _Counted.reads = 0
    _Counted.budget = 3 * len(votes)
    try:
        got = majority(votes)
    finally:
        _Counted.budget = None
    assert got is None, f"50,000 vs 50,000 is a tie: expected None, got {got!r}"
__t("100,000 votes in two passes", t6, True)
