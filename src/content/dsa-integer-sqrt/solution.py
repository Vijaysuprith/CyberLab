def int_sqrt(n):
    if n < 0:
        raise ValueError("square root of a negative number")
    lo, hi = 0, 1
    while hi * hi <= n:          # grow an upper bound by doubling: O(log n) steps
        hi *= 2
    # Invariant: lo * lo <= n < hi * hi
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if mid * mid <= n:
            lo = mid
        else:
            hi = mid
    return lo
