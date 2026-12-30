def _valid(board, n):
    if len(board) != n or sorted(board) != list(range(n)):
        return False
    return all(abs(board[i] - board[j]) != j - i for i in range(n) for j in range(i + 1, n))


def t1():
    got = count_queens(4)
    assert got == 2, f"4 queens on a 4 x 4 board have exactly 2 solutions; got {got}"
    got = count_queens(8)
    assert got == 92, f"the eight queens puzzle has 92 solutions; got {got}"
__t("4 and 8 queens", t1)


def t2():
    got = [count_queens(n) for n in (1, 2, 3)]
    assert got == [1, 0, 0], f"n = 1 has 1 solution, n = 2 and 3 have none: expected [1, 0, 0], got {got}"
__t("Tiny boards", t2)


def t3():
    got = first_queens(8)
    assert got == [0, 4, 7, 5, 2, 6, 1, 3], f"trying columns left to right, the first 8-queens board is [0, 4, 7, 5, 2, 6, 1, 3]; got {got}"
    assert first_queens(4) == [1, 3, 0, 2], "the first 4-queens board is [1, 3, 0, 2]"
__t("First solution in order", t3)


def t4():
    assert first_queens(3) == [], "no 3-queens board exists: []"
    assert first_queens(1) == [0], "one queen on one square: [0]"
__t("No solution, one square", t4)


def t5():
    got = [count_queens(n) for n in (5, 6, 7)]
    assert got == [10, 4, 40], f"5, 6 and 7 queens have 10, 4 and 40 solutions; got {got}"
__t("5, 6 and 7 queens", t5, True)


def t6():
    got = count_queens(10)
    assert got == 724, f"10 queens have 724 solutions (10! = 3,628,800 permutations is too many to try); got {got}"
    b = first_queens(14)
    assert _valid(b, 14), f"first_queens(14) must be a valid 14-queens board, got {b}"
__t("10 queens, and a board for 14", t6, True)
