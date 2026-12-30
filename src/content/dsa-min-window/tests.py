import random as _random
from collections import Counter as _C


def _ref(s, t):
    need, missing, left, best = _C(t), len(t), 0, (float("inf"), 0)
    for r, ch in enumerate(s):
        missing -= need[ch] > 0
        need[ch] -= 1
        if not missing:
            while need[s[left]] < 0:
                need[s[left]] += 1
                left += 1
            best = min(best, (r - left + 1, left))
            need[s[left]] += 1
            missing += 1
            left += 1
    return "" if best[0] == float("inf") else s[best[1]:best[1] + best[0]]


def t1():
    got = min_window("ADOBECODEBANC", "ABC")
    assert got == "BANC", f"'BANC' is the shortest window holding A, B and C; got {got!r}"
__t("Classic example", t1)


def t2():
    got = min_window("aaflslflsldkalskaaa", "aaa")
    assert got == "aaa", f"t = 'aaa' needs three 'a's: the window is 'aaa' at the end; got {got!r}"
    got = min_window("abcabdebac", "aab")
    assert got == "abca", f"t = 'aab' needs two 'a's and a 'b': 'abca' (index 0) is the shortest; got {got!r}"
__t("Repeated characters in t count", t2)


def t3():
    got = min_window("xyzxyz", "zx")
    assert got == "zx", f"'zx' starts at index 2 and is only 2 characters long; got {got!r}"
    got = min_window("abab", "ab")
    assert got == "ab", f"'ab' at 0, 'ba' at 1 and 'ab' at 2 all have length 2: return the leftmost, 'ab'; got {got!r}"
__t("Shortest, then leftmost", t3)


def t4():
    assert min_window("a", "aa") == "", "s has one 'a', t needs two: return ''"
    assert min_window("abc", "") == "", "empty t: return ''"
    assert min_window("", "a") == "", "empty s: return ''"
    assert min_window("a", "a") == "a", "s == t is its own window"
__t("Impossible and empty cases", t4)


def t5():
    got = min_window("Hello World", "lo W")
    assert got == "lo W", f"case and spaces matter: expected 'lo W', got {got!r}"
__t("Case and spaces are characters too", t5, True)


def t6():
    rng = _random.Random(49)
    s = "".join(rng.choice("abcdefghijklmnopqrstuvwxyz") for _ in range(150_000))
    t = "".join(rng.choice("abcdefghij") for _ in range(60))
    want = _ref(s, t)
    got = min_window(s, t)
    assert len(got) == len(want) and got == want, f"150,000 letters, t of 60: expected a window of length {len(want)}, got length {len(got)}"
__t("150,000 letters (needs one pass)", t6, True)


def t7():
    s = "b" * 100_000 + "a" + "b" * 50_000 + "a"
    got = min_window(s, "aa")
    assert got == s[100_000:], f"the only window with two 'a's is the last 50,002 characters; got length {len(got)}"
__t("A window 50,002 characters long", t7, True)
