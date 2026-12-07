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

def t1():
    got = first_repeat(["1RV23CS045", "1RV23CS101", "1RV23EC007", "1RV23CS045"])
    assert got == "1RV23CS045", f"1RV23CS045 was submitted twice: expected '1RV23CS045', got {got!r}"
__t("Finds the roll number that was submitted twice", t1)

def t2():
    got = first_repeat(["1RV23CS045", "1RV23CS101", "1RV23EC007"])
    assert got is None, f"all three roll numbers are different: expected None, got {got!r}"
__t("Returns None when everyone is unique", t2)

def t3():
    got = first_repeat(["A1", "B2", "C3", "B2", "A1"])
    assert got == "B2", (f"B2 repeats at position 3, before A1 repeats at position 4: expected 'B2', got {got!r}. "
                         "The answer is the earliest second appearance, not the earliest first appearance.")
__t("Earliest second appearance wins", t3)

def t4():
    got = first_repeat(["Z9", "M5", "A1", "M5", "A1"])
    assert got == "M5", (f"expected 'M5' (it repeats first), got {got!r}. "
                         "Sorting and checking neighbours finds A1, the alphabetically smallest repeat, which is a different question.")
__t("Not the alphabetically first repeat", t4, True)

def t5():
    got = first_repeat([])
    assert got is None, f"no forms: expected None, got {got!r}"
    got = first_repeat(["1RV23CS045"])
    assert got is None, f"one form: expected None, got {got!r}"
    got = first_repeat(["1rv23cs045", "1RV23CS045"])
    assert got is None, f"roll numbers are compared exactly, so different case means different strings: expected None, got {got!r}"
__t("Empty list, one form, and exact comparison", t5, True)

def t6():
    rolls = _Counted(f"1RV23CS{i:05d}" for i in range(50_000))
    _limit(rolls, 3)
    try:
        got = first_repeat(rolls)
    finally:
        _unlimit()
    assert got is None, f"50,000 different roll numbers: expected None, got {got!r}"
__t("50,000 unique forms in a few passes", t6, True)

def t7():
    base = [f"1RV23CS{i:05d}" for i in range(40_000)]
    rolls = _Counted(base + ["1RV23CS39999", "1RV23CS00000"])
    _limit(rolls, 3)
    try:
        got = first_repeat(rolls)
    finally:
        _unlimit()
    assert got == "1RV23CS39999", f"the first repeat is the last-but-one form, 1RV23CS39999; got {got!r}"
__t("40,000 forms with the repeat at the very end", t7, True)
