def _raises(fn, *a):
    try:
        fn(*a)
    except ValueError:
        return True
    except Exception as e:
        return f"raised {type(e).__name__} instead of ValueError"
    return False

def t1():
    pub, priv = make_keys(61, 53, 17)
    assert pub == (3233, 17), f"n = 61 * 53 = 3233, so the public key is (3233, 17), got {pub}"
    assert priv == (3233, 2753), f"phi = 60 * 52 = 3120 and 17 * 2753 = 46801 = 15 * 3120 + 1, so d = 2753. Got {priv}"
__t("The classic textbook key: p=61, q=53, e=17", t1)

def t2():
    pub, priv = make_keys(61, 53, 17)
    c = encrypt(65, pub)
    assert c == 2790, f"65^17 mod 3233 = 2790, got {c}"
    m = decrypt(2790, priv)
    assert m == 65, f"2790^2753 mod 3233 must give back 65, got {m}"
__t("Encrypt 65 and decrypt it again", t2)

def t3():
    pub, priv = make_keys(1009, 1013)
    for m in (0, 1, 2, 42, 123456, 1009 * 1013 - 1):
        got = decrypt(encrypt(m, pub), priv)
        assert got == m, f"decrypt(encrypt(m)) must give m back for every 0 <= m < n. m={m} came back as {got}"
__t("Round trip with e = 65537", t3)

def t4():
    assert _raises(make_keys, 61, 61, 17) is True, "p and q must be different, or n is a perfect square and easy to factor"
    assert _raises(make_keys, 61, 55, 17) is True, "55 is not prime, so make_keys must raise ValueError"
    assert _raises(make_keys, 61, 53, 3) is True, "gcd(3, 3120) = 3, so no d exists and make_keys must raise ValueError"
    assert _raises(make_keys, 61, 53, 1) is True, "e = 1 means c = m: no encryption at all, so it must be refused"
__t("Bad primes or a bad e are refused", t4, True)

def t5():
    pub, priv = make_keys(61, 53, 17)
    assert _raises(encrypt, 3233, pub) is True, "m = n would wrap round to 0, so messages must be smaller than n"
    assert _raises(encrypt, -5, pub) is True, "negative messages must raise ValueError"
    assert _raises(decrypt, 5000, priv) is True, "a ciphertext of n or more cannot have come from this key"
__t("Messages must be between 0 and n - 1", t5, True)

def t6():
    p, q = 2147483647, 2305843009213693951  # Mersenne primes 2^31-1 and 2^61-1
    n = p * q
    phi = (p - 1) * (q - 1)
    d = pow(65537, -1, phi)
    m = int.from_bytes(b"hostel", "big")
    c = encrypt(m, (n, 65537))
    assert decrypt(c, (n, d)) == m, "encrypt and decrypt must work for big numbers too (use pow(x, y, n), not x ** y)"
__t("Big numbers work (three-argument pow)", t6, True)
