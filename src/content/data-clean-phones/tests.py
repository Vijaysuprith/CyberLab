import pandas as _pd

def __norm(xs):
    return [None if (x is None or (not isinstance(x, str) and _pd.isna(x))) else x for x in xs]

def t1():
    got = __norm(clean_phones(["98765 43210", "+91-98765-43210", "(+91) 98765.43210", "09876543210", "919876543210"]))
    assert got == ["+919876543210"] * 5, f"all five are the same mobile number, got {got}"
__t("The same number written five ways", t1)

def t2():
    got = __norm(clean_phones(["6123456789", "7012345678", "8123456789", "5123456789", "1234567890"]))
    assert got == ["+916123456789", "+917012345678", "+918123456789", None, None], f"Indian mobile numbers start with 6, 7, 8 or 9; got {got}"
__t("Only 6, 7, 8 or 9 can start a mobile number", t2)

def t3():
    got = __norm(clean_phones(["98765 4321", "98765 432100", "+44 7911 123456", "+1 415 555 0123", "98765-abcde"]))
    assert got == [None] * 5, f"too short, too long, foreign numbers and letters are not valid; got {got}"
__t("Rejects wrong lengths, foreign numbers and letters", t3)

def t4():
    got = __norm(clean_phones([9876543210, 9876543210.0, None, float("nan"), ""]))
    assert got == ["+919876543210", "+919876543210", None, None, None], f"Excel gives numbers as int or float (9876543210.0); missing cells are None or NaN. Got {got}"
__t("Numbers from Excel and missing cells", t4, True)

def t5():
    got = __norm(clean_phones(["9198765432", "091987654321", "+91 0 98765 43210"]))
    assert got == ["+919198765432", None, None], (
        "9198765432 is already 10 digits starting with 9, so do not strip a '91' from it; "
        f"'0' and '91' together is not one of the accepted shapes. Got {got}")
__t("A number that happens to start with 91", t5, True)

def t6():
    import random
    rng = random.Random(9)
    vals, want = [], []
    for _ in range(3000):
        core = str(rng.choice("6789")) + "".join(str(rng.randrange(10)) for _ in range(9))
        shape = rng.randrange(5)
        if shape == 0:
            vals.append(core[:5] + " " + core[5:])
        elif shape == 1:
            vals.append("+91 " + core)
        elif shape == 2:
            vals.append("0" + core)
        elif shape == 3:
            vals.append(str(rng.randrange(1, 6)) + core[1:])
            want.append(None)
            continue
        else:
            vals.append(core[:9])
            want.append(None)
            continue
        want.append("+91" + core)
    got = __norm(clean_phones(vals))
    bad = [(v, g, w) for v, g, w in zip(vals, got, want) if g != w]
    assert not bad, f"{len(bad)} of 3000 wrong, e.g. {bad[:3]} (value, got, expected)"
__t("3,000 numbers from a fest registration sheet", t6, True)
