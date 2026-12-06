def t1():
    for s in ["()", "()[]{}", "{[()]}"]:
        got = is_balanced(s)
        assert got is True, f"is_balanced({s!r}): expected True, got {got!r}"
__t("Simple balanced strings", t1)

def t2():
    got = is_balanced("([)]")
    assert got is False, f"is_balanced('([)]'): expected False (the ( is closed by ] ), got {got!r}"
__t("Interleaved brackets are invalid", t2)

def t3():
    s = 'config = {"ports": [22, 80], "fn": f(x)}'
    got = is_balanced(s)
    assert got is True, f"other characters must be ignored: expected True for {s!r}, got {got!r}"
__t("Ignores everything that is not a bracket", t3)

def t4():
    got = is_balanced("")
    assert got is True, f"an empty string has nothing unbalanced: expected True, got {got!r}"
__t("Empty input", t4)

def t5():
    for s in ["((", "{[", "(()"]:
        got = is_balanced(s)
        assert got is False, f"is_balanced({s!r}): expected False (left open), got {got!r}"
__t("Unclosed openers", t5, True)

def t6():
    for s in [")(", "])", "a}b{"]:
        got = is_balanced(s)
        assert got is False, f"is_balanced({s!r}): expected False (closer before its opener), got {got!r}"
__t("Closer arrives first", t6, True)

def t7():
    s = "(" * 50000 + "[]" + ")" * 50000
    got = is_balanced(s)
    assert got is True, f"expected True for 50,000 nested pairs, got {got!r}"
__t("Deep nesting (100,002 characters)", t7, True)
