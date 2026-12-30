import random as _random

_I = float("inf")


def t1():
    edges = [(0, 1, 4), (0, 2, 5), (1, 3, 3), (2, 1, -3), (3, 4, 2)]
    got = shortest_paths(5, edges, 0)
    assert got == [0, 2, 5, 5, 7], f"0 -> 2 -> 1 costs 5 - 3 = 2, cheaper than 0 -> 1 (4): expected [0, 2, 5, 5, 7], got {got}"
__t("A negative edge makes a detour cheaper", t1)


def t2():
    got = shortest_paths(4, [(0, 1, 1), (2, 3, 1)], 0)
    assert got == [0, 1, _I, _I], f"nodes 2 and 3 cannot be reached from 0: inf; got {got}"
__t("Unreachable nodes stay at inf", t2)


def t3():
    edges = [(0, 1, 1), (1, 2, -1), (2, 3, -1), (3, 1, -1), (3, 4, 5), (0, 5, 2)]
    got = shortest_paths(7, edges, 0)
    want = [0, -_I, -_I, -_I, -_I, 2, _I]
    assert got == want, f"1 -> 2 -> 3 -> 1 adds up to -3, so 1, 2, 3 and 4 (after the cycle) go to -inf; 5 is unaffected, 6 unreachable. Expected {want}, got {got}"
__t("A negative cycle sends nodes to -inf", t3)


def t4():
    edges = [(1, 2, -5), (2, 1, -5), (0, 3, 7)]
    got = shortest_paths(4, edges, 0)
    assert got == [0, _I, _I, 7], f"the negative cycle 1 <-> 2 cannot be reached from 0, so it changes nothing; got {got}"
__t("An unreachable negative cycle does not matter", t4)


def t5():
    rates = [(0, 1, -2), (1, 2, -3), (2, 0, 6), (2, 3, 1)]
    got = shortest_paths(4, rates, 0)
    assert got == [0, -2, -5, -4], f"the cycle 0 -> 1 -> 2 -> 0 sums to +1, not negative: expected [0, -2, -5, -4], got {got}"
__t("A cycle that is not negative is fine", t5, True)


def t6():
    n = 700
    edges = [(i, i + 1, -1) for i in range(n - 1)][::-1]
    got = shortest_paths(n, edges, 0)
    assert got[-1] == -(n - 1) and got[350] == -350, f"a chain of {n} nodes listed backwards needs n - 1 rounds: dist[{n - 1}] should be {-(n - 1)}, got {got[-1]}"
__t("A 700-node chain in the worst edge order", t6, True)


def t7():
    rng = _random.Random(1958)
    n = 3_000
    edges = [(rng.randrange(n), rng.randrange(n), rng.randint(1, 50)) for _ in range(12_000)]
    got = shortest_paths(n, edges, 0)
    import heapq
    adj = [[] for _ in range(n)]
    for u, v, w in edges:
        adj[u].append((v, w))
    want, pq = [_I] * n, [(0, 0)]
    want[0] = 0
    while pq:
        d, u = heapq.heappop(pq)
        if d > want[u]:
            continue
        for v, w in adj[u]:
            if d + w < want[v]:
                want[v] = d + w
                heapq.heappush(pq, (want[v], v))
    assert got == want, "3,000 nodes, 12,000 positive edges: answers should match Dijkstra's"
__t("3,000 nodes, 12,000 positive edges", t7, True)


def t8():
    rng = _random.Random(1956)
    n = 300
    edges = [(i, i + 1, rng.randint(1, 9)) for i in range(n - 1)]
    edges += [(rng.randrange(n), rng.randrange(n), rng.randint(1, 50)) for _ in range(900)]
    edges.append((150, 0, -10_000))
    got = shortest_paths(n, edges, 0)
    assert got.count(-_I) == n, f"node 150 is reachable and has a -10,000 edge back to 0, a negative cycle that reaches every node: all {n} should be -inf, got {got.count(-_I)}"


__t("A negative cycle hidden in 300 nodes", t8, True)
