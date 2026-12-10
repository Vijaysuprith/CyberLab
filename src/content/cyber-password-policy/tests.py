__BL = {"123456", "password", "iloveyou", "qwertyuiop", "password12345678", "123456789012345",
        "iloveyou1234567", "welcome@college1", "abcdefghijklmnop"}

def t1():
    got = check_password("correct horse battery staple", __BL)
    assert got == [], (
        f"a long passphrase with only lowercase letters and spaces must be accepted (NIST: no composition rules), got {got}")
    got = check_password("chai at the canteen", __BL)
    assert got == [], f"19 characters, not on the blocklist: accept it. got {got}"
__t("Long passphrases are accepted without composition rules", t1)

def t2():
    assert check_password("Tr0ub4dor&3", __BL) == ["too_short"], (
        "11 characters is below the 15-character minimum for a password used on its own, symbols or not")
    assert check_password("Tr0ub4dor&3", __BL, mfa=True) == [], (
        "with a second factor the minimum is 8, so 11 characters is enough")
    assert check_password("abc1234", __BL, mfa=True) == ["too_short"], "7 characters is below 8 even with MFA"
__t("Minimum length: 15 alone, 8 with MFA", t2)

def t3():
    assert check_password("Password12345678", __BL) == ["blocklisted"], (
        "the whole password, compared in lowercase, is on the blocklist")
    assert check_password("123456", __BL) == ["too_short", "blocklisted"], (
        "report both problems, in the order too_short then blocklisted")
__t("Blocklisted passwords are rejected", t3)

def t4():
    long_pw = "the quick brown fox jumps over the lazy dog near the bmtc stop 42!"
    assert len(long_pw) > 64
    assert check_password(long_pw, __BL) == [], (
        "NIST says verifiers should allow at least 64 characters; do not reject long passwords")
__t("Long passwords (over 64 characters) are allowed", t4)

def t5():
    pw = "my password is not password"
    assert check_password(pw, __BL) == [], (
        "only the WHOLE password is compared with the blocklist, not words inside it")
__t("Blocklist matches the whole password, not substrings", t5, True)

def t6():
    ctx = ("ananya.r", "SkillDeckPortal")
    assert check_password("SKILLDECKPORTAL", __BL, mfa=True, context=ctx) == ["blocklisted"], (
        "the name of the service is a context-specific word and must be rejected")
    assert check_password("Ananya.R", __BL, mfa=True, context=ctx) == ["blocklisted"], "the username must be rejected too"
    assert check_password("skilldeckportal is where i practise", __BL, context=ctx) == []
__t("Context words (username, service name) are rejected", t6, True)

def t7():
    decomposed = "café au lait, s'il vous plaît"  # e + combining accent
    assert check_password(decomposed, __BL) == [], "spaces, punctuation and accented letters are allowed"
    pw = "é" * 14 + "x"  # 29 code points before NFC, 15 after
    assert check_password(pw, __BL) == [], "after NFC the password is 15 characters"
    pw2 = "é" * 10  # 20 code points before NFC, only 10 after
    assert check_password(pw2, __BL) == ["too_short"], (
        "normalise with NFC first, then count code points: this is 10 characters, not 20")
    assert check_password("नमस्ते दोस्तों मेरा पासवर्ड", __BL) == [], "Unicode (here Hindi) passwords are allowed"
__t("Unicode is allowed and counted after NFC", t7, True)
