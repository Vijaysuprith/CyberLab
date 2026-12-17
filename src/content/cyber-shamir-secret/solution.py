import secrets

PRIME = 2 ** 127 - 1


def split_secret(secret, n, k, prime=PRIME):
    """Split a secret into n shares, any k of which rebuild it."""
    coeffs = [secret] + [secrets.randbelow(prime) for _ in range(k - 1)]
    shares = []
    for x in range(1, n + 1):
        y = 0
        for power, a in enumerate(coeffs):
            y = (y + a * pow(x, power, prime)) % prime
        shares.append((x, y))
    return shares


def recover_secret(shares, prime=PRIME):
    """Lagrange interpolation at x=0 over GF(prime)."""
    secret = 0
    for j, (xj, yj) in enumerate(shares):
        num, den = 1, 1
        for m, (xm, ym) in enumerate(shares):
            if m == j:
                continue
            num = (num * (-xm)) % prime
            den = (den * (xj - xm)) % prime
        term = yj * num % prime * pow(den, -1, prime) % prime
        secret = (secret + term) % prime
    return secret % prime
