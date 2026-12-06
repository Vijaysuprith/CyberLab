def first_index(sorted_nums, target):
    lo, hi = 0, len(sorted_nums)        # answer lies in [lo, hi)
    while lo < hi:
        mid = (lo + hi) // 2
        if sorted_nums[mid] < target:
            lo = mid + 1                # first match is to the right of mid
        else:
            hi = mid                    # mid could be the first match; keep it
    if lo < len(sorted_nums) and sorted_nums[lo] == target:
        return lo
    return -1
