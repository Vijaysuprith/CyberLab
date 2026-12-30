from bisect import bisect_left


def longest_increasing(nums):
    tails = []
    tails_idx = []
    prev = [-1] * len(nums)
    for i, x in enumerate(nums):
        j = bisect_left(tails, x)
        if j == len(tails):
            tails.append(x)
            tails_idx.append(i)
        else:
            tails[j] = x
            tails_idx[j] = i
        prev[i] = tails_idx[j - 1] if j else -1
    out = []
    k = tails_idx[-1] if tails_idx else -1
    while k != -1:
        out.append(nums[k])
        k = prev[k]
    return out[::-1]
