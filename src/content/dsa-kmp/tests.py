import random as _random


def _expected(text, pattern):
    out, i = [], text.find(pattern)
    while i != -1:
        out.append(i)
        i = text.find(pattern, i + 1)
    return out


def t0():
    for bad in (".find(", ".index(", ".count(", "startswith", "import re"):
        assert bad not in __src, f"no {bad.strip('.(')} this time: match the characters yourself with the prefix table"
__t("Searches by hand (no find, index or re)", t0)


def t1():
    for p, want in (("aabaaab", [0, 1, 0, 1, 2, 2, 3]), ("abcabcd", [0, 0, 0, 1, 2, 3, 0]), ("aaaa", [0, 1, 2, 3]), ("abacabab", [0, 0, 1, 0, 1, 2, 3, 2])):
        got = prefix_table(p)
        assert got == want, f"prefix_table({p!r}) should be {want}: each entry is the longest proper prefix that is also a suffix ending there; got {got}"
__t("Prefix table for four patterns", t1)


def t2():
    got = kmp_search("abxabcabcaby", "abcaby")
    assert got == [6], f"'abcaby' starts at index 6 of 'abxabcabcaby'; got {got}"
    got = kmp_search("GET /index.php?id=1 UNION SELECT", "UNION")
    assert got == [20], f"'UNION' starts at index 20; got {got}"
__t("Find a pattern in a line", t2)


def t3():
    got = kmp_search("aaaaa", "aa")
    assert got == [0, 1, 2, 3], f"overlapping matches count: 'aa' starts at 0, 1, 2 and 3 in 'aaaaa'; got {got}"
    got = kmp_search("abababab", "abab")
    assert got == [0, 2, 4], f"'abab' starts at 0, 2 and 4; got {got}"
__t("Overlapping matches", t3)


def t4():
    assert kmp_search("abc", "abcd") == [], "a pattern longer than the text cannot match"
    assert kmp_search("hello", "z") == [], "no match gives []"
    try:
        kmp_search("abc", "")
    except ValueError:
        pass
    else:
        raise AssertionError("an empty pattern should raise ValueError")
__t("No match, long pattern, empty pattern", t4)


def t5():
    chunks = ["USER root\n", "PASS x\n", "USER admin\n", "PASS y\n"] * 3
    stream = (ch for line in chunks for ch in line)
    got = kmp_search(stream, "PASS")
    want = _expected("".join(chunks), "PASS")
    assert got == want, f"text can be a generator read once (a live stream): expected {want}, got {got}"
__t("Works on a one-pass stream", t5, True)


def t6():
    text = "a" * 300_000
    got = kmp_search(text, "a" * 999 + "b")
    assert got == [], f"300,000 'a's never contain a 'b'; got {len(got)} matches"
    text = "ab" * 100_000
    got = kmp_search(iter(text), "abababababab")
    want = _expected(text, "abababababab")
    assert got == want, f"'ab' * 100,000: expected {len(want)} matches every 2 characters, got {len(got)}"
__t("300,000 characters of worst-case input", t6, True)


def t7():
    rng = _random.Random(1977)
    text = "".join(rng.choice("ab") for _ in range(120_000))
    for p in ("abaab", "aabaabaa", "bbbabb"):
        got = kmp_search(text, p)
        want = _expected(text, p)
        assert got == want, f"random 'ab' text, pattern {p!r}: expected {len(want)} matches, got {len(got)}"
__t("120,000 random characters, three patterns", t7, True)
