import random as _random


def _direct(w, base, mod):
    h = 0
    for ch in w:
        h = (h * base + ord(ch)) % mod
    return h


def _expected(text, pattern):
    out, i = [], text.find(pattern)
    while i != -1:
        out.append(i)
        i = text.find(pattern, i + 1)
    return out


def t0():
    for bad in (".find(", ".index(", ".count(", "import re"):
        assert bad not in __src, f"no {bad.strip('.(')} this time: compare rolling hashes"
__t("Searches with hashes (no find, index or re)", t0)


def t1():
    got = rolling_hashes("abcd", 2, base=10, mod=10**9)
    want = [97 * 10 + 98, 98 * 10 + 99, 99 * 10 + 100]
    assert got == want, f"with base 10 the hash of 'ab' is 97*10 + 98 = 1068, then 'bc', 'cd': expected {want}, got {got}"
__t("Hashes of every window, small base", t1)


def t2():
    s = "the quick brown fox jumps over the lazy dog"
    for k in (1, 3, 7, len(s)):
        got = rolling_hashes(s, k)
        want = [_direct(s[i:i + k], 256, 1_000_000_007) for i in range(len(s) - k + 1)]
        assert got == want, f"k = {k}: every rolled hash must equal the hash computed from scratch"
    assert rolling_hashes("abc", 4) == [] and rolling_hashes("abc", 0) == [], "k > len(s) or k <= 0 gives []"
__t("Rolled hashes match hashes from scratch", t2)


def t3():
    got = rk_search("our UPI ref 4412 and UPI ref 9981", "UPI ref")
    assert got == [4, 21], f"'UPI ref' starts at 4 and 21; got {got}"
    assert rk_search("aaaa", "aa") == [0, 1, 2], "overlapping matches count"
    try:
        rk_search("abc", "")
    except ValueError:
        pass
    else:
        raise AssertionError("an empty pattern should raise ValueError")
__t("Find every match", t3)


def t4():
    text = "abcdefghij" * 20
    got = rk_search(text, "cde", mod=7)
    want = _expected(text, "cde")
    assert got == want, f"with mod = 7 many windows share a hash with 'cde'; check the characters on a hash hit. Expected {want[:4]}..., got {got[:6]}..."
__t("Hash collisions are not matches", t4, True)


def t5():
    rng = _random.Random(1987)
    s = "".join(rng.choice("ACGT") for _ in range(100_000))
    got = rolling_hashes(s, 2_000)
    assert len(got) == 98_001, f"100,000 characters, k = 2,000: expected 98,001 hashes, got {len(got)}"
    for i in (0, 1, 50_000, 98_000):
        assert got[i] == _direct(s[i:i + 2_000], 256, 1_000_000_007), f"hash {i} does not match the hash of s[{i}:{i} + 2000]"
__t("100,000 characters, window 2,000 (must roll in O(1))", t5, True)


def t6():
    rng = _random.Random(7)
    text = "".join(rng.choice("ab") for _ in range(80_000))
    for p in ("abba", "babab", "aaaaaaa"):
        got = rk_search(text, p, mod=1_009)
        want = _expected(text, p)
        assert got == want, f"80,000 random characters, pattern {p!r}, mod 1009: expected {len(want)} matches, got {len(got)}"
__t("80,000 characters with a small modulus", t6, True)
