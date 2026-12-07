def t1():
    grid = ["LL~~~",
            "LL~~~",
            "~~L~~",
            "~~~LL"]
    got = count_islands(grid)
    assert got == 3, f"three dry patches (diagonal touching does not join them): expected 3, got {got}"
__t("Three dry patches", t1)

def t2():
    grid = ["~L",
            "LL"]
    got = count_islands(grid)
    assert got == 1, f"all three land cells touch: expected 1 island, got {got}"
__t("An L-shaped island counts once", t2)

def t3():
    grid = ["L~L",
            "L~L",
            "LLL"]
    got = count_islands(grid)
    assert got == 1, f"the U shape is one island joined along the bottom row: expected 1, got {got}"
__t("U-shaped island", t3)

def t4():
    grid = ["~~~",
            "~~~"]
    got = count_islands(grid)
    assert got == 0, f"all water: expected 0, got {got}"
__t("Fully flooded", t4)

def t5():
    got = count_islands([])
    assert got == 0, f"an empty survey has no islands: expected 0, got {got}"
    got = count_islands(["L"])
    assert got == 1, f"a single land cell is one island: expected 1, got {got}"
__t("Empty and one-cell maps", t5, True)

def t6():
    n = 150
    grid = ["".join("L" if (r + c) % 2 == 0 else "~" for c in range(n)) for r in range(n)]
    got = count_islands(grid)
    assert got == n * n // 2, f"a 150 x 150 checkerboard has {n * n // 2} one-cell islands (diagonals do not join), got {got}"
__t("150 x 150 checkerboard", t6, True)

def t7():
    n = 150
    rows = []
    for r in range(n):
        if r % 2 == 0:
            rows.append("L" * n)
        elif r % 4 == 1:
            rows.append("~" * (n - 1) + "L")
        else:
            rows.append("L" + "~" * (n - 1))
    got = count_islands(rows)
    assert got == 1, (f"one long snake of land winding through a 150 x 150 map: expected 1, got {got}. "
                      "Recursive flood fill goes over 11,000 calls deep here.")
__t("150 x 150 winding snake", t7, True)
