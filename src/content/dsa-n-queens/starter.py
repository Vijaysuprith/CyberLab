def count_queens(n):
    """Return how many ways n queens can sit on an n x n board with no two
    in the same row, column or diagonal."""
    cols, d1, d2 = set(), set(), set()

    def place(r):
        if r == n:
            return 1
        total = 0
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2:
                continue
            cols.add(c); d1.add(r - c); d2.add(r + c)
            total += place(r + 1)
            # TODO: the queen is never taken back off the board, so later
            # branches see squares as attacked that are free.
        return total

    return place(0)


def first_queens(n):
    """Return the first solution in dictionary order as a list: board[r] is
    the column of the queen in row r. Return [] if there is none."""
    # TODO
    return []
