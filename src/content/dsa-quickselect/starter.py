def kth_smallest(nums, k):
    """Return the k-th smallest value in nums (k = 1 is the minimum,
    k = len(nums) is the maximum). Use quickselect: expected O(n) time.
    No sorting, no library heap and no stats helpers. Do not change nums.
    Raise ValueError if k is not between 1 and len(nums)."""
    if not 1 <= k <= len(nums):
        raise ValueError("k out of range")
    pivot = nums[0]
    lows = [x for x in nums if x < pivot]
    highs = [x for x in nums if x > pivot]
    if k <= len(lows):
        return kth_smallest(lows, k)
    # TODO: copies of the pivot value are dropped, so the counts below are
    # wrong when values repeat; and always taking nums[0] as the pivot is
    # O(n^2) on a list that is already sorted.
    if k == len(lows) + 1:
        return pivot
    return kth_smallest(highs, k - len(lows) - 1)
