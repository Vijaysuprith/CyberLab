def count_stretches(nets, k):
    seen = {0: 1}        # prefix total -> how many times it has appeared (the empty prefix counts once)
    total = 0
    count = 0
    for x in nets:
        total += x
        count += seen.get(total - k, 0)   # every earlier prefix of total - k starts a stretch summing to k
        seen[total] = seen.get(total, 0) + 1
    return count
