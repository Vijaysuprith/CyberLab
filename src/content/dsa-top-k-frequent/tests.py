def _check(items, k, want, why):
    got = top_k_frequent(items, k)
    if len(want) <= 10:
        assert got == want, f"k = {k}: expected {want}, got {got} ({why})"
        return
    assert isinstance(got, list) and len(got) == len(want), f"k = {k}: expected a list of {len(want)} items, got {len(got) if isinstance(got, list) else type(got).__name__} ({why})"
    bad = next((i for i in range(len(want)) if got[i] != want[i]), None)
    assert bad is None, f"k = {k}: position {bad} should be {want[bad]!r}, got {got[bad]!r} ({why})"


def t1():
    pay = ["chai@sbi", "canteen@upi", "chai@sbi", "xerox@paytm", "chai@sbi", "canteen@upi"]
    _check(pay, 2, ["chai@sbi", "canteen@upi"], "3 payments and 2 payments")
    _check(pay, 1, ["chai@sbi"], "the single most paid merchant")
__t("Most frequent first", t1)


def t2():
    pay = ["xerox", "momos", "juice", "momos", "xerox", "juice", "bus"]
    _check(pay, 3, ["juice", "momos", "xerox"], "all three have 2 payments, so alphabetical order decides")
    _check(pay, 2, ["juice", "momos"], "ties broken alphabetically, then cut to 2")
__t("Ties go alphabetical", t2)


def t3():
    pay = ["b", "a", "b", "c", "a", "b", "d"]
    _check(pay, 10, ["b", "a", "c", "d"], "only 4 distinct items, so return all of them: b(3), a(2), then c and d with 1 each")
__t("k larger than the number of distinct items", t3)


def t4():
    _check([], 3, [], "no payments at all")
    _check(["upi"], 0, [], "k = 0 asks for nothing")
    _check(["solo"] * 5, 1, ["solo"], "one merchant, many payments")
__t("Empty input, k = 0, one item", t4, True)


def t5():
    import random
    rng = random.Random(5)
    merchants = [f"m{i:04d}@upi" for i in range(5000)]
    weights = [1.0 / (i + 1) for i in range(5000)]      # a few big merchants, a long tail
    pay = rng.choices(merchants, weights=weights, k=200000)
    counts = {}
    for m in pay:
        counts[m] = counts.get(m, 0) + 1
    want = sorted(counts, key=lambda m: (-counts[m], m))
    _check(pay, 10, want[:10], "200,000 payments to 5,000 merchants")
    _check(pay, 300, want[:300], "200,000 payments, top 300")
__t("200,000 payments", t5, True)


def t6():
    pay = ["zz", "yy", "xx", "ww"] * 1000 + ["aa"] * 999
    _check(pay, 5, ["ww", "xx", "yy", "zz", "aa"], "four merchants tie on 1000 payments; aa has one fewer")
__t("Large ties", t6, True)
