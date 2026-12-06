def min_coins(coins, amount):
    INF = amount + 1                      # more coins than could ever be needed
    best = [0] + [INF] * amount           # best[x] = fewest coins that make x
    for x in range(1, amount + 1):
        for c in coins:
            if c <= x and best[x - c] + 1 < best[x]:
                best[x] = best[x - c] + 1
    return best[amount] if best[amount] != INF else -1
