def min_coins(coins, amount):
    """Return the fewest coins (from denominations in coins, each usable any
    number of times) that add up to amount, or -1 if it cannot be done.
    min_coins(anything, 0) is 0."""
    # TODO: greedy (always take the biggest coin that fits) is not always
    # optimal, and it gives up instead of backtracking.
    count = 0
    for c in sorted(coins, reverse=True):
        count += amount // c
        amount %= c
    return count if amount == 0 else -1
