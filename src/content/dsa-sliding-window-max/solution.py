from collections import deque


def max_sliding_window(nums, k):
    dq = deque()          # indices; their values strictly decrease from front to back
    out = []
    for i, x in enumerate(nums):
        while dq and nums[dq[-1]] <= x:
            dq.pop()      # x is newer and at least as big: they can never be the max again
        dq.append(i)
        if dq[0] <= i - k:
            dq.popleft()  # the front has slid out of the window
        if i >= k - 1:
            out.append(nums[dq[0]])
    return out
