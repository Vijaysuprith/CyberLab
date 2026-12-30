import random as _random


def _ref(n, links):
    p = list(range(n))

    def f(x):
        while p[x] != x:
            p[x] = p[p[x]]
            x = p[x]
        return x
    c, out = n, []
    for a, b in links:
        ra, rb = f(a), f(b)
        if ra != rb:
            p[ra] = rb
            c -= 1
        out.append(c)
    return out


def t1():
    got = components_after_each(5, [(0, 1), (1, 2), (3, 4)])
    assert got == [4, 3, 2], f"5 machines: after 0-1 there are 4 groups, after 1-2 there are 3, after 3-4 there are 2; got {got}"
__t("Five machines, three cables", t1)


def t2():
    got = components_after_each(4, [(0, 1), (1, 0), (2, 3), (0, 1), (1, 3), (0, 2)])
    assert got == [3, 3, 2, 2, 1, 1], f"a cable inside an existing group changes nothing: expected [3, 3, 2, 2, 1, 1], got {got}"
__t("Repeated and redundant cables", t2)


def t3():
    assert components_after_each(3, []) == [], "no cables: empty list"
    got = components_after_each(1, [(0, 0)])
    assert got == [1], f"a cable from a machine to itself leaves 1 component; got {got}"
__t("No cables and self-loops", t3)


def t4():
    got = components_after_each(6, [(0, 1), (2, 3), (4, 5), (1, 3), (3, 5), (0, 4)])
    assert got == [5, 4, 3, 2, 1, 1], f"three pairs, then joined into one network: expected [5, 4, 3, 2, 1, 1], got {got}"
__t("Groups merging into one network", t4)


def t5():
    n = 60_000
    links = [(0, i) for i in range(1, n)] + [(i, i - 1) for i in range(n - 1, 0, -1)]
    got = components_after_each(n, links)
    assert got[n - 2] == 1 and got[-1] == 1 and got[:3] == [n - 1, n - 2, n - 3], f"a star of {n:,} machines, then redundant cables: counts should fall to 1 and stay there"
__t("60,000 machines in a star (needs a fast find)", t5, True)


def t6():
    rng = _random.Random(2026)
    n = 50_000
    links = [(rng.randrange(n), rng.randrange(n)) for _ in range(80_000)]
    got = components_after_each(n, links)
    want = _ref(n, links)
    assert got == want, f"80,000 random cables on {n:,} machines: final count should be {want[-1]}, got {got[-1] if got else None}"
__t("80,000 random cables", t6, True)
