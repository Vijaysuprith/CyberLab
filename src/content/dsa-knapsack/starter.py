def best_pack(items, capacity):
    """items is a list of (weight, value) pairs with positive int weights.
    Each item can be packed at most once. Return (best_value, chosen) where
    chosen is the sorted list of item indices that reaches best_value
    without the total weight going over capacity."""
    dp = [0] * (capacity + 1)
    for w, v in items:
        # TODO: going up through the capacities lets dp[c - w] already
        # include this same item, so one item can be packed many times.
        for c in range(w, capacity + 1):
            dp[c] = max(dp[c], dp[c - w] + v)
    # TODO: also work out which items were chosen.
    return dp[capacity], []
