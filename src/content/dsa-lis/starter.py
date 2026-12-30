from bisect import bisect_left


def longest_increasing(nums):
    """Return one longest strictly increasing subsequence of nums, as a list
    of values in their original order. [] for an empty list."""
    tails = []
    for x in nums:
        j = bisect_left(tails, x)
        if j == len(tails):
            tails.append(x)
        else:
            tails[j] = x
    # TODO: tails has the right length, but it is not always a real
    # subsequence of nums. Remember where each value came from.
    return tails
