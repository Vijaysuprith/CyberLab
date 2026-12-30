def longest_palindrome(s):
    """Return the longest substring of s that reads the same both ways.
    On a tie return the leftmost one. Return "" for an empty string."""
    best = s[:1]
    for c in range(len(s)):
        # TODO: this only grows palindromes around a single middle character,
        # so even-length ones like "abba" are never found.
        lo, hi = c, c
        while lo >= 0 and hi < len(s) and s[lo] == s[hi]:
            lo -= 1
            hi += 1
        if hi - lo - 1 > len(best):
            best = s[lo + 1:hi]
    return best
