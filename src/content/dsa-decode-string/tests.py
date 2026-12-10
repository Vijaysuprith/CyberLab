def _check(s, want):
    got = decode(s)
    assert got == want, f"decode({s!r}): expected {want!r}, got {got!r}"

def t1():
    _check("3[a]2[bc]", "aaabcbc")
__t("Two groups side by side", t1)

def t2():
    _check("3[a2[c]]", "accaccacc")
__t("A group inside a group", t2)

def t3():
    _check("2[abc]3[cd]ef", "abcabccdcdcdef")
    _check("dj2[na]", "djnana")
__t("Plain letters before and after", t3)

def t4():
    _check("10[a]", "a" * 10)
    _check("12[ab]", "ab" * 12)
    _check("100[z]", "z" * 100)
__t("Counts with more than one digit", t4, True)

def t5():
    _check("", "")
    _check("hello", "hello")
    _check("1[x]", "x")
    _check("2[]a", "a")
__t("No groups, count 1 and empty brackets", t5, True)

def t6():
    _check("2[a2[b3[c]]d]", "abcccbcccd" * 2)
    _check("x" + "1[" * 200 + "y" + "]" * 200 + "z", "xyz")
__t("Deep nesting (200 levels)", t6, True)

def t7():
    got = decode("2[3[4[5[6[ab]]]]]")
    assert got == "ab" * 720, f"2*3*4*5*6 = 720 copies of 'ab' expected, got a string of length {len(got)}"
    big = decode("1000[" + "abc" * 30 + "]")
    assert big == "abc" * 30_000, "1000 copies of a 90-letter block expected"
__t("Big outputs", t7, True)
