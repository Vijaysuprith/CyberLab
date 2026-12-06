def t1():
    links = [("A", "B", 5), ("B", "C", 3), ("A", "C", 10)]
    got = shortest_latency(links, "A")
    want = {"A": 0, "B": 5, "C": 8}
    assert got == want, f"A to C is faster through B (5 + 3 = 8 < 10): expected {want}, got {got}"
__t("A two-hop path beats a slow direct link", t1)

def t2():
    links = [("BLR", "MAA", 4), ("MAA", "HYD", 6), ("BLR", "BOM", 12), ("HYD", "BOM", 1)]
    got = shortest_latency(links, "BLR")
    want = {"BLR": 0, "MAA": 4, "HYD": 10, "BOM": 11}
    assert got == want, f"expected {want}, got {got}"
__t("Links work in both directions", t2)

def t3():
    links = [("A", "B", 1), ("C", "D", 1)]
    got = shortest_latency(links, "A")
    want = {"A": 0, "B": 1}
    assert got == want, f"C and D are not connected to A, so leave them out: expected {want}, got {got}"
__t("Unreachable routers are left out", t3)

def t4():
    got = shortest_latency([], "R1")
    assert got == {"R1": 0}, f"no links: expected {{'R1': 0}}, got {got}"
__t("A router with no links", t4, True)

def t5():
    links = [("A", "B", 9), ("A", "B", 2), ("B", "C", 0)]
    got = shortest_latency(links, "A")
    want = {"A": 0, "B": 2, "C": 2}
    assert got == want, f"use the faster of two parallel links, and 0 ms links are allowed: expected {want}, got {got}"
__t("Parallel links and zero latency", t5, True)

def t6():
    links = [("S", "X", 1), ("X", "Y", 1), ("Y", "Z", 1), ("S", "Z", 100), ("Z", "T", 1), ("S", "T", 50)]
    got = shortest_latency(links, "S")
    want = {"S": 0, "X": 1, "Y": 2, "Z": 3, "T": 4}
    assert got == want, f"expected {want}, got {got}"
__t("Long cheap path beats short expensive ones", t6, True)

def t7():
    n = 20000
    links = [(i, i + 1, 1) for i in range(n - 1)] + [(0, i, 3 * i) for i in range(2, n, 7)]
    got = shortest_latency(links, 0)
    assert len(got) == n and got[n - 1] == n - 1 and got[100] == 100, \
        f"chain of 20,000 routers: expected {n} entries with router {n-1} at {n-1} ms, got {len(got)} entries, last = {got.get(n-1)}"
__t("20,000 routers", t7, True)
