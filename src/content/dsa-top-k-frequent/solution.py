import heapq
from collections import Counter


def top_k_frequent(items, k):
    if k <= 0:
        return []
    counts = Counter(items)                       # O(n) to count
    # Smallest (-count, item) pairs = highest count, then alphabetical.
    # nsmallest keeps a heap of only k entries while it scans the counts.
    best = heapq.nsmallest(k, ((-c, item) for item, c in counts.items()))
    return [item for _, item in best]
