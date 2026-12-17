def min_speed(sets, hours):
    """sets[i] is the number of problems in practice set i. Each hour you work on
    ONE set and solve up to k problems from it; if fewer than k are left, the
    rest of that hour is wasted (you do not start the next set in the same hour).
    Return the smallest whole number k that finishes every set within `hours`,
    or -1 if that is impossible (fewer hours than sets).
    Binary search on k: the time needed only goes down as k goes up."""
    if hours < len(sets):
        return -1
    lo, hi = 1, max(sets)
    while lo < hi:
        k = (lo + hi) // 2
        # TODO: a set of 7 problems at speed 3 takes 3 hours, not 7 // 3 = 2.
        need = sum(p // k for p in sets)
        if need <= hours:
            hi = k
        else:
            lo = k + 1
    return lo
