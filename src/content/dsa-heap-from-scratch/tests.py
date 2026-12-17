import random as _random
import bisect as _bisect


def _bad_parent(a):
    for i in range(1, len(a)):
        if a[i] < a[(i - 1) // 2]:
            return i
    return None


def t0():
    assert "heapq" not in __src, "write the heap yourself: no heapq this time"
    assert "sorted(" not in __src and ".sort(" not in __src, "no sorting: a heap only needs parent-child comparisons"
__t("Built by hand (no heapq, no sorting)", t0)


def t1():
    h = MinHeap()
    for x in [5, 3, 8, 1, 9, 2]:
        h.push(x)
    assert len(h) == 6, f"six pushes: len should be 6, got {len(h)}"
    assert h.peek() == 1, f"the smallest item 1 should be on top, peek() gave {h.peek()}"
    out = [h.pop() for _ in range(6)]
    assert out == [1, 2, 3, 5, 8, 9], f"popping everything should give the items smallest first: expected [1, 2, 3, 5, 8, 9], got {out}"
__t("Push six numbers, pop them in order", t1)


def t2():
    h = MinHeap([9, 4, 7, 1, 8, 2, 6])
    i = _bad_parent(h.data)
    assert i is None, f"after building, data[{i}] = {h.data[i]} is smaller than its parent data[{(i - 1) // 2}] = {h.data[(i - 1) // 2]}: {h.data}"
    assert h.peek() == 1, f"peek() should be 1, got {h.peek()}"
__t("Build from a list keeps the heap rule", t2)


def t3():
    h = MinHeap()
    for fn in (h.pop, h.peek):
        try:
            fn()
        except IndexError:
            pass
        else:
            raise AssertionError(f"{fn.__name__}() on an empty heap should raise IndexError, like list.pop() does")
    h.push(4)
    assert h.pop() == 4 and len(h) == 0, "push one item and pop it: the heap should then be empty"
__t("Empty heap raises IndexError", t3)


def t4():
    h = MinHeap([3, 3, 1, 1, 2, 2])
    h.push(1)
    out = [h.pop() for _ in range(len(h))]
    assert out == [1, 1, 1, 2, 2, 3, 3], f"duplicates must all come out: expected [1, 1, 1, 2, 2, 3, 3], got {out}"
    h = MinHeap([("b", 2), ("a", 9)])
    assert h.pop() == ("a", 9), "tuples compare by their first item, so ('a', 9) comes before ('b', 2)"
__t("Duplicates and tuples", t4, True)


def t5():
    rng = _random.Random(31)
    h = MinHeap()
    model = []                                   # kept sorted, as a reference
    for step in range(20_000):
        if model and rng.random() < 0.45:
            got = h.pop()
            want = model.pop(0)
            assert got == want, f"step {step}: pop() should return the smallest item {want}, got {got}"
        else:
            x = rng.randint(-1000, 1000)
            h.push(x)
            _bisect.insort(model, x)
    i = _bad_parent(h.data)
    assert i is None, f"after 20,000 mixed pushes and pops, data[{i}] is smaller than its parent"
    assert len(h) == len(model), f"len should be {len(model)}, got {len(h)}"
    out = [h.pop() for _ in range(len(h))]
    assert out == sorted(model), "draining the heap must give every remaining item in sorted order"
__t("20,000 mixed pushes and pops", t5, True)


class _Key:
    calls = 0
    __slots__ = ("v",)
    def __init__(self, v): self.v = v
    def __lt__(self, o): _Key.calls += 1; return self.v < o.v
    def __le__(self, o): _Key.calls += 1; return self.v <= o.v
    def __gt__(self, o): _Key.calls += 1; return self.v > o.v
    def __ge__(self, o): _Key.calls += 1; return self.v >= o.v


def t6():
    n = 1 << 14
    items = [_Key(v) for v in range(n, 0, -1)]    # worst case for pushing one by one
    _Key.calls = 0
    h = MinHeap(items)
    used = _Key.calls
    assert used <= 3 * n, (f"building a heap of {n:,} items used {used:,} comparisons. Bottom-up heapify needs fewer "
                           f"than 2n = {2 * n:,}; pushing items one at a time costs about n log n.")
    assert h.peek().v == 1, f"the smallest key is 1, peek() gave {h.peek().v}"
__t("Building from 16,384 items takes O(n) comparisons", t6, True)
