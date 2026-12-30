def best_pack(items, capacity):
    n = len(items)
    dp = [0] * (capacity + 1)
    keep = []
    for w, v in items:
        row = bytearray(capacity + 1)
        for c in range(capacity, w - 1, -1):
            if dp[c - w] + v > dp[c]:
                dp[c] = dp[c - w] + v
                row[c] = 1
        keep.append(row)
    chosen = []
    c = capacity
    for i in range(n - 1, -1, -1):
        if keep[i][c]:
            chosen.append(i)
            c -= items[i][0]
    return dp[capacity], sorted(chosen)
