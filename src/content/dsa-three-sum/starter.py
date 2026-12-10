def three_sum(nums):
    """Return every distinct triple [a, b, c] of values taken from three different
    positions of nums with a + b + c == 0. Each triple is sorted (a <= b <= c),
    no triple appears twice, and the list of triples is sorted. Aim for O(n^2)."""
    # TODO: sort + two pointers is the right idea, but equal values make the
    # same triple show up more than once. Skip repeats.
    nums = sorted(nums)
    out = []
    n = len(nums)
    for i in range(n - 2):
        lo, hi = i + 1, n - 1
        while lo < hi:
            s = nums[i] + nums[lo] + nums[hi]
            if s < 0:
                lo += 1
            elif s > 0:
                hi -= 1
            else:
                out.append([nums[i], nums[lo], nums[hi]])
                lo += 1
                hi -= 1
    return out
