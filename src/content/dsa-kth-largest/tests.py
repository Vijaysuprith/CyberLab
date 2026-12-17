def _adds(board, scores, wants, why):
    for s, want in zip(scores, wants):
        got = board.add(s)
        assert got == want, f"after add({s}): expected {want}, got {got} ({why})"


def t1():
    board = KthLargest(3, [4, 5, 8, 2])
    _adds(board, [3, 5, 10, 9, 4], [4, 5, 5, 8, 8], "k = 3, starting from [4, 5, 8, 2]")
__t("Example leaderboard", t1)


def t2():
    board = KthLargest(1, [])
    _adds(board, [30, 10, 50, 20], [30, 30, 50, 50], "k = 1 is just the top score")
__t("k = 1 tracks the maximum", t2)


def t3():
    board = KthLargest(2, [70, 70])
    _adds(board, [70, 60, 90, 90], [70, 70, 70, 90], "equal scores each count as a separate entry")
__t("Repeated scores", t3)


def t4():
    board = KthLargest(3, [])
    _adds(board, [5, 7, 6, 1], [None, None, 5, 5], "the cut-off only exists once 3 scores are in")
    board = KthLargest(2, [-3])
    _adds(board, [-8, -1], [-8, -3], "negative scores")
__t("Fewer than k scores, and negative scores", t4, True)


def t5():
    import random
    rng = random.Random(42)
    start = [rng.randint(0, 10 ** 6) for _ in range(10000)]
    board = KthLargest(100, start)
    pool = sorted(start, reverse=True)[:100]    # the reference top 100, kept by hand
    for i in range(50000):
        s = rng.randint(0, 10 ** 6)
        got = board.add(s)
        if s > pool[-1]:
            pool[-1] = s
            pool.sort(reverse=True)
        if i % 499 == 0 or i == 49999:
            assert got == pool[-1], f"add number {i + 1}: expected cut-off {pool[-1]}, got {got} (k = 100, 60,000 scores in all)"
__t("60,000 scores with k = 100", t5, True)
