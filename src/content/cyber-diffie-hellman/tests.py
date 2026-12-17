import hashlib as _hl

def _raises(fn, *a):
    try:
        fn(*a)
    except ValueError:
        return True
    except Exception as e:
        return f"raised {type(e).__name__} instead of ValueError"
    return False

def t1():
    A = public_key(5, 23, 6)
    B = public_key(5, 23, 15)
    assert (A, B) == (8, 19), f"with p=23, g=5: 5^6 mod 23 = 8 and 5^15 mod 23 = 19, got {(A, B)}"
__t("Public keys for the small textbook example", t1)

def t2():
    s1 = shared_secret(19, 6, 23)
    s2 = shared_secret(8, 15, 23)
    assert s1 == 2 and s2 == 2, f"both sides must reach the same secret: 19^6 mod 23 = 8^15 mod 23 = 2, got {s1} and {s2}"
__t("Both sides agree on the same secret", t2)

def t3():
    p = 2 ** 127 - 1  # a Mersenne prime
    g = 3
    a, b = 0x1D2C3B4A59687766554433221100FFEE, 0x0123456789ABCDEF0FEDCBA987654321
    A, B = public_key(g, p, a), public_key(g, p, b)
    assert shared_secret(B, a, p) == shared_secret(A, b, p), "with big numbers both sides must still agree"
__t("Big numbers still agree", t3)

def t4():
    for bad in (0, 1, 22, 23, 50, -4):
        got = _raises(shared_secret, bad, 6, 23)
        assert got is True, (
            f"public key {bad} is not between 2 and p - 2 = 21. A man in the middle could send it to force "
            f"a guessable secret, so raise ValueError. Got {got}")
__t("Rejects 0, 1, p - 1 and out-of-range public keys", t4)

def t5():
    p = 2 ** 127 - 1
    k = derive_key(2, p)
    want = _hl.sha256(b"\x00" * 15 + b"\x02").hexdigest()
    assert k == want, "p has 127 bits, so the secret is written as 16 big-endian bytes: 15 zero bytes then 0x02"
    assert len(k) == 64, "a SHA-256 hex digest is 64 characters"
__t("derive_key uses fixed-length big-endian bytes", t5, True)

def t6():
    p = 2 ** 127 - 1
    a, b = 987654321987654321, 123456789123456789
    A, B = public_key(3, p, a), public_key(3, p, b)
    ka = derive_key(shared_secret(B, a, p), p)
    kb = derive_key(shared_secret(A, b, p), p)
    assert ka == kb, "both sides must derive the same key"
    assert derive_key(shared_secret(B, a + 1, p), p) != ka, "a different private number must give a different key"
__t("Full exchange gives matching keys", t6, True)
