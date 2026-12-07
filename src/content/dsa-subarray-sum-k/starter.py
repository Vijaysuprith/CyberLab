def count_stretches(nets, k):
    """nets[d] is the mess fund's net cash on day d (collections minus spending,
    so it can be negative or zero). Return how many stretches of consecutive
    days (contiguous, non-empty) have a total of exactly k. Aim for O(n) with
    prefix sums and a dict."""
    # TODO: a sliding window (grow on the right, shrink on the left while the
    # total is too big) only works when every number is positive. With negative
    # or zero days, shrinking can skip stretches that would have hit k.
    count = 0
    left = 0
    total = 0
    for right in range(len(nets)):
        total += nets[right]
        while total > k and left <= right:
            total -= nets[left]
            left += 1
        if total == k:
            count += 1
    return count
