def longest_palindrome(s):
    best_l, best_r = 0, 0
    n = len(s)
    for c in range(n):
        for lo, hi in ((c, c), (c, c + 1)):
            while lo >= 0 and hi < n and s[lo] == s[hi]:
                lo -= 1
                hi += 1
            lo += 1
            if hi - lo > best_r - best_l or (hi - lo == best_r - best_l and lo < best_l):
                best_l, best_r = lo, hi
    return s[best_l:best_r]
