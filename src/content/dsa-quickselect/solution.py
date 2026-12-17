import random


def kth_smallest(nums, k):
    if not 1 <= k <= len(nums):
        raise ValueError("k out of range")
    rng = random.Random(0)
    items = nums
    while True:
        pivot = items[rng.randrange(len(items))]
        lows = [x for x in items if x < pivot]
        if k <= len(lows):
            items = lows
            continue
        equal = sum(1 for x in items if x == pivot)
        if k <= len(lows) + equal:
            return pivot
        k -= len(lows) + equal
        items = [x for x in items if x > pivot]
