def rotate_right(nums, k):
    """Rotate the list nums k steps to the right, IN PLACE (change nums itself,
    return None). The last k items move to the front, in order. k can be 0 or
    larger than len(nums). Aim for O(n) time and O(1) extra memory."""
    # TODO: this works for small k, but what happens when k is bigger than the
    # roster? Rotating 7 people by 9 steps is the same as rotating them by 2.
    if k == 0:
        return
    nums[:] = nums[-k:] + nums[:-k]
