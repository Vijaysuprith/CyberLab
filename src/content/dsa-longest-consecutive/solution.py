def longest_streak(days):
    have = set(days)
    best = 0
    for d in have:
        if d - 1 in have:          # not the start of a run; its start will count it
            continue
        end = d
        while end + 1 in have:
            end += 1
        best = max(best, end - d + 1)
    return best
