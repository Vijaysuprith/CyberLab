P = 2 ** 127 - 1

# Fixed shares from f(x) = 987654321 + 111111111*x + 222222222*x^2 (mod P),
# so recover_secret can be tested on its own without any randomness.
SECRET = 987654321
FIXED = [(1, 1320987654), (2, 2098765431), (3, 3320987652), (4, 4987654317)]


def t1():
    got = recover_secret(FIXED[:3])
    assert got == SECRET, (
        f"any 3 of these degree-2 shares must rebuild the secret {SECRET}, got {got}")
__t("Recovers a secret from a fixed set of shares", t1)


def t2():
    # A different subset of 3 shares must give the same secret.
    subset = [FIXED[0], FIXED[2], FIXED[3]]
    got = recover_secret(subset)
    assert got == SECRET, f"a different 3-share subset must give the same secret, got {got}"
__t("Any k-subset recovers the same secret", t2)


def t3():
    shares = split_secret(42424242, n=6, k=4)
    assert len(shares) == 6, f"splitting into n=6 must give 6 shares, got {len(shares)}"
    xs = [x for x, _ in shares]
    assert xs == [1, 2, 3, 4, 5, 6], f"share x-coordinates should be 1..n, got {xs}"
    assert all(0 <= y < P for _, y in shares), "every y must be a field element in [0, prime)"
__t("split_secret produces n shares with x = 1..n", t3)


def t4():
    secret = 31415926535897932384
    shares = split_secret(secret, n=5, k=3)
    assert recover_secret(shares[:3]) == secret, "any 3 of 5 shares must rebuild the secret"
    assert recover_secret(shares[2:5]) == secret, "a different 3 shares must rebuild the same secret"
__t("split then recover round-trips", t4)


def t5():
    # k-1 shares must not reveal the secret (information-theoretic security).
    secret = 777777777777
    shares = split_secret(secret, n=5, k=3)
    assert recover_secret(shares[:2]) != secret, (
        "with only k-1 = 2 shares the interpolated value must not be the secret")
__t("Fewer than k shares do not reveal the secret", t5, True)


def t6():
    # The threshold k can equal n.
    secret = 100000007
    shares = split_secret(secret, n=3, k=3)
    assert recover_secret(shares) == secret, "all 3 of 3 shares must rebuild the secret"
__t("Works when k equals n", t6, True)


def t7():
    # A tiny secret like 0 or 1 must still round-trip.
    for secret in (0, 1, 2):
        shares = split_secret(secret, n=4, k=2)
        assert recover_secret(shares[:2]) == secret, f"secret {secret} must round-trip"
__t("Small secrets round-trip", t7, True)
