def t1():
    grid = ["S..",
            "...",
            "..G"]
    got = shortest_path(grid)
    assert got == 4, f"open floor, expected 4 steps, got {got}"
__t("Open floor", t1)

def t2():
    grid = ["S.#.G",
            "..#..",
            "....."]
    got = shortest_path(grid)
    assert got == 8, f"the robot must go around the shelf: expected 8, got {got}"
__t("Walks around a shelf", t2)

def t3():
    grid = ["S#.",
            "##.",
            "..G"]
    got = shortest_path(grid)
    assert got == -1, f"S is boxed in: expected -1, got {got}"
__t("Unreachable goal gives -1", t3)

def t4():
    grid = ["SG"]
    got = shortest_path(grid)
    assert got == 1, f"goal next to start: expected 1, got {got}"
__t("Goal right next to the start", t4, True)

def t5():
    grid = ["S.........",
            "########.#",
            "..........",
            ".#########",
            ".........G"]
    got = shortest_path(grid)
    assert got == 29, f"a winding aisle: expected 29, got {got}"
__t("Winding aisle", t5, True)

def t6():
    n = 150
    grid = ["S" + "." * (n - 1)] + ["." * n] * (n - 2) + ["." * (n - 1) + "G"]
    got = shortest_path(grid)
    assert got == 2 * (n - 1), f"150 x 150 open warehouse: expected {2 * (n - 1)}, got {got}"
__t("150 x 150 open warehouse", t6, True)
