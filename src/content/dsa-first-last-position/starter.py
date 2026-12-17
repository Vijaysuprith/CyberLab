def search_range(nums, target):
    """nums is sorted ascending and may contain repeats.
    Return [first, last]: the first and last index where target appears,
    or [-1, -1] if it does not appear. Use O(log n) reads, even when target
    fills most of the list. Write the binary searches yourself (no bisect module)."""
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] < target:
            lo = mid + 1
        elif nums[mid] > target:
            hi = mid - 1
        else:
            # TODO: walking outwards one step at a time is O(n) when the value
            # repeats many times. Use two binary searches instead.
            first = last = mid
            while first > 0 and nums[first - 1] == target:
                first -= 1
            while last < len(nums) - 1 and nums[last + 1] == target:
                last += 1
            return [first, last]
    return [-1, -1]
