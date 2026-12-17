import math


def is_prime(n):
    """Trial division: fine for toy numbers. This helper is already correct."""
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
    """Build a toy RSA key pair from two primes p and q.

    n   = p * q
    phi = (p - 1) * (q - 1)
    d   = the inverse of e modulo phi (e * d % phi == 1)
    Return ((n, e), (n, d)): the public key and the private key.
    Raise ValueError if p or q is not prime, if p == q, or if e is not
    between 1 and phi or shares a factor with phi (then no d exists).
    """
    n = p * q
    # TODO: is this really phi? And nothing is checked.
    phi = n - 1
    d = pow(e, -1, phi) if math.gcd(e, phi) == 1 else 1
    return (n, e), (n, d)


def encrypt(m, public):
    """c = m^e mod n. m must be a whole number with 0 <= m < n, else ValueError."""
    n, e = public
    return pow(m, e, n)


def decrypt(c, private):
    """m = c^d mod n. c must satisfy 0 <= c < n, else ValueError."""
    n, d = private
    return pow(c, d, n)
