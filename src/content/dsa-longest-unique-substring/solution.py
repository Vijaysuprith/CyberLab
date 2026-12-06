def longest_unique(s):
    last = {}       # character -> index where we last saw it
    left = 0        # the window is s[left : right + 1]
    best = 0
    for right, ch in enumerate(s):
        if ch in last and last[ch] >= left:
            left = last[ch] + 1     # jump past the earlier copy of ch
        last[ch] = right
        best = max(best, right - left + 1)
    return best
