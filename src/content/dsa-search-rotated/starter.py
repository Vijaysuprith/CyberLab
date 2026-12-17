def search_rotated(nums, target):
    """nums is a list of DISTINCT ints that was sorted ascending and then
    rotated at some unknown point, e.g. [40, 50, 60, 10, 20, 30].
    Return the index of target in nums, or -1 if it is not there.
    Use O(log n) reads: no scanning the whole list."""
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        # TODO: this is plain binary search. After a rotation only ONE half of
        # [lo, hi] is sorted; check which one before deciding where to go.
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
