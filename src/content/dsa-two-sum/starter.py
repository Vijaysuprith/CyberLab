def two_sum(prices, budget):
    """Return [i, j] (i < j) such that prices[i] + prices[j] == budget.
    Exactly one such pair exists. Aim for one pass with a dict: O(n)."""
    # TODO: this checks every pair, which is O(n^2), and it also lets an
    # item pair with itself. Replace it with a dict of value -> index.
    for i in range(len(prices)):
        for j in range(len(prices)):
            if prices[i] + prices[j] == budget:
                return [i, j]
    return []
