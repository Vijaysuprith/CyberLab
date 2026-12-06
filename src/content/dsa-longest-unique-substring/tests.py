def t1():
    got = longest_unique("abcabcbb")
    assert got == 3, f"longest without repeats is 'abc': expected 3, got {got}"
__t("Classic example", t1)

def t2():
    got = longest_unique("bbbbb")
    assert got == 1, f"only 'b' fits: expected 1, got {got}"
__t("All the same character", t2)

def t3():
    got = longest_unique("pwwkew")
    assert got == 3, f"'wke' is the answer; 'pwke' is not contiguous. Expected 3, got {got}"
__t("Must be contiguous", t3)

def t4():
    got = longest_unique("")
    assert got == 0, f"empty string: expected 0, got {got}"
    got = longest_unique("x")
    assert got == 1, f"one character: expected 1, got {got}"
__t("Empty and one character", t4, True)

def t5():
    got = longest_unique("abba")
    assert got == 2, f"expected 2 ('ab' or 'ba'), got {got}. Never move the left edge backwards."
__t("Left edge never moves back", t5, True)

def t6():
    got = longest_unique("BengaluruFest 2026!")
    assert got == 9, f"case, spaces and digits are characters too: expected 9 ('ruFest 20'), got {got}"
__t("Spaces, digits and capitals count", t6, True)

def t7():
    block = "".join(chr(0x4E00 + i) for i in range(5000))
    got = longest_unique(block + block)
    assert got == 5000, f"expected 5000, got {got}"
__t("10,000 characters (needs O(n))", t7, True)
