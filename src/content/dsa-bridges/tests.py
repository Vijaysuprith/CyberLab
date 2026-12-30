import random as _random


def _brute(n, edges):
    out = set()
    for skip in range(len(edges)):
        adj = [[] for _ in range(n)]
        for i, (u, v) in enumerate(edges):
            if i != skip:
                adj[u].append(v)
                adj[v].append(u)
        a, b = edges[skip]
        seen, st = {a}, [a]
        while st:
            x = st.pop()
            for y in adj[x]:
                if y not in seen:
                    seen.add(y)
                    st.append(y)
        if b not in seen:
            out.add((min(a, b), max(a, b)))
    return sorted(out)


def t1():
    edges = [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4)]
    got = find_bridges(5, edges)
    assert got == [(1, 3), (3, 4)], f"0-1-2 is a ring (no bridges); 1-3 and 3-4 are single links: expected [(1, 3), (3, 4)], got {got}"
__t("A ring with a tail", t1)


def t2():
    edges = [(0, 1), (1, 2), (2, 3), (3, 0), (2, 4), (4, 5), (5, 6), (6, 4)]
    got = find_bridges(7, edges)
    assert got == [(2, 4)], f"two rings joined by one link 2-4: that link is the only bridge; got {got}"
__t("Two rings joined by one link", t2)


def t3():
    got = find_bridges(3, [(0, 1), (0, 1), (1, 2)])
    assert got == [(1, 2)], f"0-1 has two parallel cables, so cutting one leaves the other: only (1, 2) is a bridge; got {got}"
__t("Parallel cables are not bridges", t3)


def t4():
    got = find_bridges(6, [(1, 0), (2, 3), (4, 3)])
    assert got == [(0, 1), (2, 3), (3, 4)], f"a forest: every link is a bridge, written (small, big) and sorted; got {got}"
    assert find_bridges(3, []) == [], "no links, no bridges"
__t("Disconnected networks and isolated nodes", t4)


def t5():
    rng = _random.Random(1974)
    for trial in range(6):
        n = 25
        edges = [(rng.randrange(n), rng.randrange(n)) for _ in range(30)]
        edges = [(u, v) for u, v in edges if u != v]
        want = _brute(n, edges)
        got = find_bridges(n, edges)
        assert got == want, f"random network {trial}: expected {want}, got {got}"
__t("Random small networks against brute force", t5, True)


def t6():
    n = 100_000
    edges = [(i, i + 1) for i in range(n - 1)]
    got = find_bridges(n, edges)
    assert len(got) == n - 1, f"a chain of {n:,} nodes: every one of the {n - 1:,} links is a bridge (use an explicit stack, not recursion); got {len(got)}"
    edges.append((0, n - 1))
    got = find_bridges(n, edges)
    assert got == [], f"closing the chain into a ring leaves no bridges; got {len(got)}"
__t("100,000-node chain, then a ring", t6, True)
