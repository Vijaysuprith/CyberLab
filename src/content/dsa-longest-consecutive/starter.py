def longest_streak(days):
    """days is a list of day numbers (ints, any order, repeats allowed) on which
    you solved at least one problem. Return the length of the longest run of
    consecutive day numbers (d, d+1, d+2, ...), or 0 for an empty list. Aim for O(n)."""
    # TODO: sorting and counting neighbours is close, but a repeated day
    # (you solved two problems on day 5) breaks the run here when it should not.
    if not days:
        return 0
    days = sorted(days)
    best = cur = 1
    for i in range(1, len(days)):
        if days[i] == days[i - 1] + 1:
            cur += 1
        else:
            cur = 1
        best = max(best, cur)
    return best
