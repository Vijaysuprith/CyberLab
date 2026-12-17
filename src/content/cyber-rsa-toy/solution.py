import math


def is_prime(n):
    """Trial division: fine for toy numbers."""
    if n < 2:
        return False
    if n % 2 == 0:
        return n == 2
    i = 3
    while i * i <= n:
        if n % i == 0:
            return False
        i += 2
    return True


def make_keys(p, q, e=65537):
    """Return ((n, e), (n, d)) for toy RSA."""
    if not (is_prime(p) and is_prime(q)) or p == q:
        raise ValueError("p and q must be two different primes")
    phi = (p - 1) * (q - 1)
    if e <= 1 or e >= phi or math.gcd(e, phi) != 1:
        raise ValueError("e must be between 1 and phi and share no factor with phi")
    d = pow(e, -1, phi)
    return (p * q, e), (p * q, d)


def encrypt(m, public):
    n, e = public
    if not 0 <= m < n:
        raise ValueError("message must be a number from 0 to n - 1")
    return pow(m, e, n)


def decrypt(c, private):
    n, d = private
    if not 0 <= c < n:
        raise ValueError("ciphertext must be a number from 0 to n - 1")
    return pow(c, d, n)
