def min_speed(sets, hours):
    if hours < len(sets):
        return -1
    if not sets:
        return 1                      # nothing to do: any speed works, the slowest is 1

    def hours_at(k):
        return sum((p + k - 1) // k for p in sets)   # ceil(p / k) without floats

    # Speed max(sets) always works (one hour per set); speed 1 is the floor.
    lo, hi = 1, max(sets)
    while lo < hi:                    # find the first k where hours_at(k) <= hours
        k = (lo + hi) // 2
        if hours_at(k) <= hours:
            hi = k
        else:
            lo = k + 1
    return lo
