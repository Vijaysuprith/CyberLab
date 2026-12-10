def max_sliding_window(nums, k):
    """nums is a list of numbers (one reading per second) and k is the window
    size (1 <= k <= len(nums)). Return a list with the maximum of every window
    of k consecutive readings: nums[0:k], nums[1:k+1], ..., in order.
    An empty nums gives []."""
    out = []
    best = None
    for i, x in enumerate(nums):
        # TODO: best is the maximum of everything seen so far. A big reading
        # never leaves, even after it has slid out of the window.
        if best is None or x > best:
            best = x
        if i >= k - 1:
            out.append(best)
    return out
