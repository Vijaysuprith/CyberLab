def two_sum(prices, budget):
    seen = {}  # price -> index where we saw it
    for j, price in enumerate(prices):
        need = budget - price
        if need in seen:          # average O(1) dict lookup
            return [seen[need], j]
        seen[price] = j           # store after checking, so an item never pairs with itself
    return []
