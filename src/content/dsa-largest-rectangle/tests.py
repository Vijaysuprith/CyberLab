def _brute(h):
    best = 0
    for i in range(len(h)):
        low = h[i]
        for j in range(i, len(h)):
            low = min(low, h[j])
            best = max(best, low * (j - i + 1))
    return best

def t1():
    got = largest_rectangle([2, 1, 5, 6, 2, 3])
    assert got == 10, f"bars 5 and 6 together give a 5 x 2 rectangle: expected 10, got {got}"
__t("The classic histogram", t1)

def t2():
    got = largest_rectangle([3, 3, 3, 3])
    assert got == 12, f"four bars of height 3 make one 3 x 4 rectangle: expected 12, got {got}"
__t("Equal bars combine", t2)

def t3():
    got = largest_rectangle([6, 2, 5, 4, 5, 1, 6])
    assert got == 12, f"bars 5, 4, 5 give a 4 x 3 rectangle: expected 12, got {got}"
__t("The best rectangle is in the middle", t3)

def t4():
    assert largest_rectangle([]) == 0, "no bars, no rectangle: expected 0"
    assert largest_rectangle([7]) == 7, "a single bar of height 7: expected 7"
    assert largest_rectangle([0, 0]) == 0, "bars of height 0 hold no area: expected 0"
    got = largest_rectangle([2, 0, 2])
    assert got == 2, f"a 0 bar splits the histogram: expected 2, got {got}"
__t("Empty, single and zero-height bars", t4, True)

def t5():
    import random
    rng = random.Random(11)
    for _ in range(30):
        h = [rng.randint(0, 12) for _ in range(rng.randint(1, 60))]
        got = largest_rectangle(h)
        want = _brute(h)
        assert got == want, f"heights={h}: expected {want}, got {got}"
    h = [rng.randint(0, 1000) for _ in range(300)]
    assert largest_rectangle(h) == _brute(h), "a random 300-bar histogram gave the wrong area"
__t("Random histograms against brute force", t5, True)

def t6():
    n = 100_000
    h = list(range(1, n + 1))
    want = max(v * (n - v + 1) for v in range(1, n + 1))
    got = largest_rectangle(h)
    assert got == want, f"bars 1..{n}: expected {want}, got {got}"
    h = [50] * n
    assert largest_rectangle(h) == 50 * n, f"{n} bars of height 50: expected {50 * n}"
    h = list(range(n, 0, -1))
    assert largest_rectangle(h) == want, f"bars {n}..1 (falling): expected {want}"
__t("100,000 bars: rising, flat and falling", t6, True)
