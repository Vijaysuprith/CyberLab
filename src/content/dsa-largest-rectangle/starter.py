def largest_rectangle(heights):
    """heights[i] is the height of bar i in a histogram; every bar is 1 wide.
    Return the area of the largest rectangle that fits entirely inside the
    bars (it spans consecutive bars and is as tall as the shortest of them).
    An empty list gives 0."""
    best = 0
    for h in heights:
        # TODO: this only tries rectangles one bar wide. A wider rectangle
        # that uses several shorter bars can be bigger.
        best = max(best, h)
    return best
