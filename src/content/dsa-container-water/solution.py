def max_water(heights):
    lo, hi = 0, len(heights) - 1
    best = 0
    while lo < hi:
        a, b = heights[lo], heights[hi]
        if a < b:
            best = max(best, a * (hi - lo))
            lo += 1          # a capped this pair; with less width it can only do worse
        else:
            best = max(best, b * (hi - lo))
            hi -= 1
    return best
