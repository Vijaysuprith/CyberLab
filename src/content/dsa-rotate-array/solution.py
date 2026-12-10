def _reverse(nums, lo, hi):
    """Reverse nums[lo..hi] in place by swapping from both ends."""
    while lo < hi:
        nums[lo], nums[hi] = nums[hi], nums[lo]
        lo += 1
        hi -= 1

def rotate_right(nums, k):
    n = len(nums)
    if n == 0:
        return
    k %= n
    if k == 0:
        return
    _reverse(nums, 0, n - 1)     # [1..7], k=3 -> 7 6 5 4 3 2 1
    _reverse(nums, 0, k - 1)     #             -> 5 6 7 4 3 2 1
    _reverse(nums, k, n - 1)     #             -> 5 6 7 1 2 3 4
