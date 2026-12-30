def prefix_table(pattern):
    """pi[i] = length of the longest proper prefix of pattern[:i + 1]
    that is also a suffix of it."""
    pi = [0] * len(pattern)
    k = 0
    for i in range(1, len(pattern)):
        if pattern[i] != pattern[k]:
            # TODO: dropping straight to 0 loses shorter borders that
            # still match; fall back through pi instead.
            k = 0
        if pattern[i] == pattern[k]:
            k += 1
        pi[i] = k
    return pi


def kmp_search(text, pattern):
    """Return the start index of every match of pattern in text,
    overlapping matches included. text can be any iterable of characters
    (a str or a generator that can be read only once).
    Raise ValueError for an empty pattern."""
    if not pattern:
        raise ValueError("empty pattern")
    pi = prefix_table(pattern)
    m = len(pattern)
    out = []
    k = 0
    for i, ch in enumerate(text):
        while k and ch != pattern[k]:
            k = pi[k - 1]
        if ch == pattern[k]:
            k += 1
        if k == m:
            out.append(i - m + 1)
            k = pi[k - 1]
    return out
