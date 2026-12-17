def top_k_frequent(items, k):
    """items is a list of strings (for example UPI merchant IDs from a day of
    payments). Return the k items that appear most often, most frequent
    first. When two items appear equally often, the one that comes first
    alphabetically goes first. If there are fewer than k distinct items,
    return all of them. k = 0 or an empty list returns []."""
    counts = {}
    for item in items:
        counts[item] = counts.get(item, 0) + 1
    # TODO: sorts only by count, so equal counts come out in the order the
    # items were first seen instead of alphabetical order.
    ranked = sorted(counts, key=lambda item: counts[item], reverse=True)
    return ranked[:k]
