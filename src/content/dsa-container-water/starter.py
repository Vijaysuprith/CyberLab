def max_water(heights):
    """heights[i] is the height of a wall at position i (walls are 1 unit apart).
    Pick two walls; the water between them is min(h[i], h[j]) * (j - i).
    Return the most water any pair can hold (0 if fewer than 2 walls). Aim for O(n)."""
    # TODO: two pointers from both ends is right, but which pointer should move?
    # Moving the taller wall can never help: the shorter one still caps the water.
    lo, hi = 0, len(heights) - 1
    best = 0
    while lo < hi:
        best = max(best, min(heights[lo], heights[hi]) * (hi - lo))
        if heights[lo] > heights[hi]:
            lo += 1
        else:
            hi -= 1
    return best
