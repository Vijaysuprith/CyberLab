import secrets

# A Mersenne prime; every share and the secret live in the field GF(PRIME).
PRIME = 2 ** 127 - 1


def split_secret(secret, n, k, prime=PRIME):
    """Split `secret` (an int, 0 <= secret < prime) into n shares.

    Any k of the n shares can rebuild the secret; any k-1 reveal nothing.
    A share is a pair (x, y) with x from 1..n and y = f(x) mod prime, where
    f is a random degree k-1 polynomial whose constant term is the secret.

    Return a list of n (x, y) tuples.
    """
    coeffs = [secret] + [secrets.randbelow(prime) for _ in range(k - 1)]
    shares = []
    for x in range(1, n + 1):
        y = 0
        for power, a in enumerate(coeffs):
            y = (y + a * pow(x, power, prime)) % prime
        shares.append((x, y))
    return shares


def recover_secret(shares, prime=PRIME):
    """Rebuild the secret from k shares using Lagrange interpolation at x=0.

    The secret is f(0) = sum over each share j of
        y_j * product over m != j of  (-x_m) / (x_j - x_m)
    all done in the field GF(prime).
    """
    # TODO: in a prime field you cannot just divide with //. Every division
    # must be a multiply by the modular inverse, pow(den, -1, prime).
    secret = 0
    for j, (xj, yj) in enumerate(shares):
        num, den = 1, 1
        for m, (xm, ym) in enumerate(shares):
            if m == j:
                continue
            num = (num * (-xm)) % prime
            den = (den * (xj - xm)) % prime
        secret = (secret + yj * (num // den)) % prime
    return secret % prime
