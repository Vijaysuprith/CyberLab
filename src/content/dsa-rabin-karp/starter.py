def rolling_hashes(s, k, base=256, mod=1_000_000_007):
    """Return the hash of every window s[i:i + k], left to right, where
    hash(w) = (ord(w[0]) * base**(k-1) + ord(w[1]) * base**(k-2) + ... + ord(w[k-1])) % mod.
    Each new hash must come from the previous one in O(1).
    Return [] if k <= 0 or k > len(s)."""
    n = len(s)
    if k <= 0 or k > n:
        return []
    h = 0
    for ch in s[:k]:
        h = (h * base + ord(ch)) % mod
    out = [h]
    # TODO: the character leaving the window was multiplied by base**(k-1),
    # not base**k.
    top = pow(base, k, mod)
    for i in range(k, n):
        h = ((h - ord(s[i - k]) * top) * base + ord(s[i])) % mod
        out.append(h)
    return out


def rk_search(text, pattern, base=256, mod=1_000_000_007):
    """Return the start index of every (overlapping) match of pattern in text.
    Raise ValueError for an empty pattern."""
    if not pattern:
        raise ValueError("empty pattern")
    k = len(pattern)
    target = rolling_hashes(pattern, k, base, mod)[0]
    # TODO: equal hashes do not prove equal strings.
    return [i for i, h in enumerate(rolling_hashes(text, k, base, mod)) if h == target]
