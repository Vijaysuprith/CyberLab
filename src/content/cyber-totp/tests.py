_SEED = b"12345678901234567890"  # the test secret from RFC 4226 and RFC 6238 (SHA-1)

def t1():
    want = ["755224", "287082", "359152", "969429", "338314",
            "254676", "287922", "162583", "399871", "520489"]
    got = [hotp(_SEED, c) for c in range(10)]
    assert got == want, f"RFC 4226 Appendix D lists the HOTP codes for counters 0 to 9 as {want}, got {got}"
__t("HOTP matches the RFC 4226 test vectors", t1)

def t2():
    got = totp(_SEED, 59, digits=8)
    assert got == "94287082", f"RFC 6238 says the 8-digit TOTP at Unix time 59 is 94287082, got {got!r}"
    got = totp(_SEED, 1111111111, digits=8)
    assert got == "14050471", f"RFC 6238 says the 8-digit TOTP at time 1111111111 is 14050471, got {got!r}"
__t("TOTP matches RFC 6238 at time 59", t2)

def t3():
    got = totp(_SEED, 1111111109, digits=8)
    assert got == "07081804", (
        f"RFC 6238 says the code at time 1111111109 is 07081804. Codes must keep their leading zeros, got {got!r}")
    assert isinstance(got, str), "codes are strings, not numbers, so leading zeros survive"
__t("Codes keep their leading zeros", t3)

def t4():
    want = {1234567890: "89005924", 2000000000: "69279037", 20000000000: "65353130"}
    for t, code in want.items():
        got = totp(_SEED, t, digits=8)
        assert got == code, f"RFC 6238 says the code at time {t} is {code}, got {got!r}"
    assert totp(_SEED, 1111111109) == "081804", "a 6-digit code is the last 6 digits of the 8-digit one: 081804"
__t("More RFC 6238 vectors, 6 and 8 digits", t4, True)

def t5():
    now = 1796000015
    code_now = totp(_SEED, now)
    prev = totp(_SEED, now - 30)
    nxt = totp(_SEED, now + 30)
    assert verify_totp(_SEED, code_now, now) is True, "the current code must be accepted"
    assert verify_totp(_SEED, prev, now) is True, "with window=1, the code from one step earlier must be accepted"
    assert verify_totp(_SEED, nxt, now) is True, "with window=1, the code from one step later must be accepted"
__t("verify_totp allows one step of clock drift", t5)

def t6():
    now = 1796000015
    old = totp(_SEED, now - 90)
    if old not in (totp(_SEED, now), totp(_SEED, now - 30), totp(_SEED, now + 30)):
        assert verify_totp(_SEED, old, now) is False, "a code three steps old (90 s) is outside window=1 and must be refused"
    assert verify_totp(_SEED, old, now, window=3) is True, "with window=3 the same code must be accepted"
    assert verify_totp(_SEED, totp(_SEED, now), now, window=0) is True
    assert verify_totp(_SEED, totp(_SEED, now - 30), now, window=0) is False, "window=0 accepts only the current step"
__t("Codes outside the window are refused", t6, True)

def t7():
    now = 1796000015
    good = totp(_SEED, now)
    for bad in ("", "12345", "1234567", "abcdef", " " + good[1:], int(good) if good[0] != "0" else 123456):
        assert verify_totp(_SEED, bad, now) is False, f"{bad!r} is not a 6-digit string and must be refused, not crash"
    assert verify_totp(b"another-secret-key!!", good, now) is False, "a code made with a different secret must be refused"
__t("Malformed codes and wrong secrets are refused", t7, True)
