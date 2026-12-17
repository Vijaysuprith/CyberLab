def search_rotated(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        m = nums[mid]
        if m == target:
            return mid
        left = nums[lo]
        if left <= m:                       # lo..mid is the sorted half
            if left <= target < m:
                hi = mid - 1
            else:
                lo = mid + 1
        else:                               # mid..hi is the sorted half
            right = nums[hi]
            if m < target <= right:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1
