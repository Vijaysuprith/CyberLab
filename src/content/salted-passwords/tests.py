def t_format():
    h = hash_password("hunter2")
    parts = h.split("$")
    assert len(parts) == 4 and parts[0] == "pbkdf2_sha256", "expected 'pbkdf2_sha256$iterations$salt$hash', got '" + h[:40] + "'"
__t("Returns pbkdf2_sha256$iterations$salt$hash", t_format)

def t_verify():
    h = hash_password("correct horse")
    assert verify_password("correct horse", h) is True, "the correct password was rejected"
__t("Correct password verifies", t_verify)

def t_wrong():
    h = hash_password("correct horse")
    assert verify_password("Correct horse", h) is False, "a wrong password was accepted"
__t("Wrong password is rejected", t_wrong)

def t_salt():
    a = hash_password("same-password")
    b = hash_password("same-password")
    assert a != b, "the same password gave the same hash, so the salt is missing or fixed"
__t("Same password gives different hashes", t_salt, True)

def t_iter():
    it = int(hash_password("x").split("$")[1])
    assert it >= 100000, f"only {it} iterations; use at least 100,000"
__t("Uses at least 100,000 iterations", t_iter, True)

def t_salt_len():
    salt = bytes.fromhex(hash_password("x").split("$")[2])
    assert len(salt) >= 16, f"salt is {len(salt)} bytes; use 16 or more"
__t("Salt is at least 16 bytes", t_salt_len, True)

def t_known():
    import hashlib as _h
    salt = bytes(16)
    dk = _h.pbkdf2_hmac("sha256", b"pw", salt, 100000)
    stored = "pbkdf2_sha256$100000$" + salt.hex() + "$" + dk.hex()
    assert verify_password("pw", stored) is True, "verify_password must read the iterations and salt from the stored string"
__t("Verifies a hash made by another server", t_known, True)

def t_ct():
    assert "compare_digest" in __src, "compare hashes with hmac.compare_digest so timing does not leak how many bytes matched"
__t("Compares in constant time", t_ct, True)
