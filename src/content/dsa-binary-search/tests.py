class _Counted(list):
    """A list that counts how many items you read. Bulk reads count every item."""
    reads = 0
    def __getitem__(self, i):
        if isinstance(i, slice):
            r = super().__getitem__(i)
            _Counted.reads += len(r)
            return r
        _Counted.reads += 1
        return super().__getitem__(i)
    def __iter__(self):
        _Counted.reads += len(self)
        return super().__iter__()
    def __reversed__(self):
        _Counted.reads += len(self)
        return super().__reversed__()
    def __contains__(self, x):
        _Counted.reads += len(self)
        return super().__contains__(x)
    def index(self, *a):
        _Counted.reads += len(self)
        return super().index(*a)
    def count(self, x):
        _Counted.reads += len(self)
        return super().count(x)

def t1():
    got = first_index([3, 8, 15, 22, 40], 22)
    assert got == 3, f"expected 3, got {got}"
__t("Finds a value in a sorted list", t1)

def t2():
    got = first_index([1, 2, 2, 2, 2, 5, 9], 2)
    assert got == 1, f"2 appears at positions 1 to 4; expected the first, 1, got {got}"
__t("Returns the first of several duplicates", t2)

def t3():
    got = first_index([10, 20, 30], 25)
    assert got == -1, f"25 is not in the list: expected -1, got {got}"
    got = first_index([10, 20, 30], 99)
    assert got == -1, f"99 is bigger than everything: expected -1, got {got}"
__t("Missing values give -1", t3)

def t4():
    got = first_index([], 7)
    assert got == -1, f"empty list: expected -1, got {got}"
    got = first_index([7], 7)
    assert got == 0, f"one-item list [7]: expected 0, got {got}"
__t("Empty and single-item lists", t4, True)

def t5():
    got = first_index([4, 4, 4, 4, 4, 4], 4)
    assert got == 0, f"every item is 4: expected 0, got {got}"
    got = first_index([1, 2, 3], 0)
    assert got == -1, f"0 is smaller than everything: expected -1, got {got}"
__t("All duplicates, and a target below the minimum", t5, True)

def t6():
    data = _Counted([i // 3 for i in range(1_000_000)])   # each value appears 3 times
    _Counted.reads = 0
    got = first_index(data, 200_000)
    n = _Counted.reads
    assert got == 600_000, f"expected 600000, got {got}"
    assert n <= 25, f"binary search on 1,000,000 items needs about 20 reads; you made {n}"
    _Counted.reads = 0
    got = first_index(data, 999_999)
    n = _Counted.reads
    assert got == -1 and n <= 25, f"expected -1 within 25 reads, got {got} after {n} reads"
__t("1,000,000 items in at most 25 reads", t6, True)
