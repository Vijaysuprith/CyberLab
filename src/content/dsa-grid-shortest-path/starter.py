def shortest_path(grid):
    """grid is a list of equal-length strings. 'S' is the robot's start,
    'G' the goal, '#' a shelf (wall) and '.' open floor. The robot moves one
    cell up, down, left or right per step. Return the fewest steps from S
    to G, or -1 if G cannot be reached."""
    # TODO: straight-line (Manhattan) distance ignores the shelves.
    for r, row in enumerate(grid):
        for c, ch in enumerate(row):
            if ch == "S":
                sr, sc = r, c
            elif ch == "G":
                gr, gc = r, c
    return abs(sr - gr) + abs(sc - gc)
