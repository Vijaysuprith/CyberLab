def count_islands(grid):
    """grid is a list of equal-length strings from a drone survey of a
    flooded campus: "L" is dry land and "~" is water. Land cells that touch
    up, down, left or right belong to the same island (diagonals do not
    count). Return the number of separate islands."""
    # TODO: this counts land cells with water (or the edge) above and to
    # the left, guessing each one is the top-left corner of a new island.
    # Shapes like a "J" or a "U" get counted more than once.
    count = 0
    for r, row in enumerate(grid):
        for c, ch in enumerate(row):
            if ch != "L":
                continue
            up = r > 0 and grid[r - 1][c] == "L"
            left = c > 0 and row[c - 1] == "L"
            if not up and not left:
                count += 1
    return count
