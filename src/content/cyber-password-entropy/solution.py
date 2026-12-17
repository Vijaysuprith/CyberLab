import math


def estimate_entropy(password, common=()):
    """Estimate password guessability in bits from character-class size."""
    if password.lower() in set(p.lower() for p in common):
        return 0.0
    if not password:
        return 0.0
    charset = 0
    if any(c.islower() for c in password):
        charset += 26
    if any(c.isupper() for c in password):
        charset += 26
    if any(c.isdigit() for c in password):
        charset += 10
    if any(not (c.islower() or c.isupper() or c.isdigit()) for c in password):
        charset += 33
    bits = len(password) * math.log2(charset)
    return round(bits, 1)
