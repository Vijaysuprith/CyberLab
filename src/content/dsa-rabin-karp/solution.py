def rolling_hashes(s, k, base=256, mod=1_000_000_007):
    n = len(s)
    if k <= 0 or k > n:
        return []
    h = 0
    for ch in s[:k]:
        h = (h * base + ord(ch)) % mod
    out = [h]
    top = pow(base, k - 1, mod)
    for i in range(k, n):
        h = ((h - ord(s[i - k]) * top) * base + ord(s[i])) % mod
        out.append(h)
    return out


def rk_search(text, pattern, base=256, mod=1_000_000_007):
    if not pattern:
        raise ValueError("empty pattern")
    k = len(pattern)
    target = rolling_hashes(pattern, k, base, mod)[0]
    out = []
    for i, h in enumerate(rolling_hashes(text, k, base, mod)):
        if h == target and text[i:i + k] == pattern:
            out.append(i)
    return out
