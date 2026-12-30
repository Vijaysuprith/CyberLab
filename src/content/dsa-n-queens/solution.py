def count_queens(n):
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
            cols.remove(c); d1.remove(r - c); d2.remove(r + c)
        return total

    return place(0)


def first_queens(n):
    cols, d1, d2, board = set(), set(), set(), []

    def place(r):
        if r == n:
            return True
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2:
                continue
            cols.add(c); d1.add(r - c); d2.add(r + c); board.append(c)
            if place(r + 1):
                return True
            cols.remove(c); d1.remove(r - c); d2.remove(r + c); board.pop()
        return False

    return board if place(0) else []
