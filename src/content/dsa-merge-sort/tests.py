import random as _random


def _inversions(a):
    # Reference count with a Fenwick tree over value ranks.
    ranks = {v: i + 1 for i, v in enumerate(sorted(set(a)))}
    tree = [0] * (len(ranks) + 1)
    seen = inv = 0
    for v in a:
        r = ranks[v]
        k, le = r, 0
        while k:
            le += tree[k]
            k -= k & -k
        inv += seen - le                 # earlier items strictly greater than v
        k = r
        while k < len(tree):
            tree[k] += 1
            k += k & -k
        seen += 1
    return inv


def t0():
    assert "sorted(" not in __src and ".sort(" not in __src, "write the merge yourself: no sorted() or list.sort()"
__t("Sorted by your own merge sort", t0)


def t1():
    got = sort_and_count([2, 4, 1, 3, 5])
    assert got == ([1, 2, 3, 4, 5], 3), (f"the out-of-order pairs are (2,1), (4,1) and (4,3): expected "
                                         f"([1, 2, 3, 4, 5], 3), got {got}")
__t("Five numbers, three inversions", t1)


def t2():
    got = sort_and_count([5, 4, 3, 2, 1])
    assert got == ([1, 2, 3, 4, 5], 10), f"a reversed list of 5 has every pair out of order: 5*4/2 = 10, got {got}"
    got = sort_and_count([1, 2, 3])
    assert got == ([1, 2, 3], 0), f"an already sorted list has 0 inversions, got {got}"
__t("Reversed and already sorted", t2)


def t3():
    got = sort_and_count([3, 1, 3, 1])
    assert got == ([1, 1, 3, 3], 3), (f"equal values are not an inversion: only (3,1), (3,1) and (3,1) at positions "
                                      f"(0,1), (0,3), (2,3) count, so 3. Got {got}")
__t("Equal values are not inversions", t3)


def t4():
    data = [9, -2, 7, 0]
    copy = list(data)
    sort_and_count(data)
    assert data == copy, f"your function changed the caller's list to {data}; work on copies"
    assert sort_and_count([]) == ([], 0), "an empty list sorts to [] with 0 inversions"
    assert sort_and_count([42]) == ([42], 0), "one item: ([42], 0)"
__t("Empty, one item, input left untouched", t4, True)


def t5():
    rng = _random.Random(8)
    for _ in range(200):
        a = [rng.randint(-5, 5) for _ in range(rng.randint(0, 25))]
        want = (sorted(a), _inversions(a))
        got = sort_and_count(a)
        assert got == want, f"for {a}: expected {want}, got {got}"
__t("200 small random lists with repeats", t5, True)


def t6():
    rng = _random.Random(1234)
    a = [rng.randint(0, 10**9) for _ in range(30_000)]
    got_sorted, got_inv = sort_and_count(a)
    assert got_sorted == sorted(a), "the 30,000-item list did not come back sorted"
    want = _inversions(a)
    assert got_inv == want, f"30,000 random numbers have {want:,} inversions, got {got_inv:,}"
__t("30,000 numbers in O(n log n)", t6, True)
