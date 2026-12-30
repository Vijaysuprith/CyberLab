import random as _random


def t1():
    got = longest_palindrome("babad")
    assert got == "bab", f"'bab' and 'aba' both have length 3: return the leftmost, 'bab'; got {got!r}"
    got = longest_palindrome("forgeeksskeegfor")
    assert got == "geeksskeeg", f"expected 'geeksskeeg' (even length 10), got {got!r}"
__t("Odd and even palindromes", t1)


def t2():
    got = longest_palindrome("cbbd")
    assert got == "bb", f"the longest is 'bb', centred between two characters; got {got!r}"
__t("Even centre between two characters", t2)


def t3():
    assert longest_palindrome("") == "", "empty string gives ''"
    assert longest_palindrome("x") == "x", "one character is a palindrome"
    got = longest_palindrome("abcd")
    assert got == "a", f"no repeats: every single character ties, return the leftmost 'a'; got {got!r}"
__t("Empty, single and no-repeat strings", t3)


def t4():
    got = longest_palindrome("Malayalam")
    assert got == "alayala", f"case matters: 'M' != 'm', so the answer is 'alayala'; got {got!r}"
    got = longest_palindrome("nitin and malayalam")
    assert got == "malayalam", f"expected 'malayalam', got {got!r}"
__t("Case-sensitive, longest wins", t4)


def t5():
    s = "a" * 1_200
    assert longest_palindrome(s) == s, "a string of one repeated letter is its own longest palindrome"
    s = "ab" * 300
    got = longest_palindrome(s)
    assert got == s[:599], f"'abab...ab' (600 letters): 'abab...a' at index 0 and 'baba...b' at index 1 both have length 599; return the leftmost; got length {len(got)} starting {got[:3]!r}"


__t("1,200 equal letters, 600 alternating letters", t5, True)


def t6():
    rng = _random.Random(1975)
    core = "".join(rng.choice("ab") for _ in range(400))
    pal = core + core[::-1]
    s = "".join(rng.choice("abc") for _ in range(1_500)) + pal + "".join(rng.choice("abc") for _ in range(1_500))
    got = longest_palindrome(s)
    assert len(got) >= 800 and got == got[::-1] and got in s, f"a planted 800-character palindrome is in 3,800 random letters; got length {len(got)}"
__t("3,800 characters with a planted palindrome (O(n^3) is too slow)", t6, True)
