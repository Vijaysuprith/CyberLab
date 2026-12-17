import hashlib


def public_key(g, p, private):
    """A = g^a mod p."""
    return pow(g, private, p)


def shared_secret(their_public, private, p):
    """s = B^a mod p, after checking B is a sensible public key."""
    if not isinstance(their_public, int) or not 1 < their_public < p - 1:
        raise ValueError("public key must be between 2 and p - 2")
    return pow(their_public, private, p)


def derive_key(shared, p):
    """SHA-256 of the shared secret as a fixed-length big-endian byte string."""
    size = (p.bit_length() + 7) // 8
    return hashlib.sha256(shared.to_bytes(size, "big")).hexdigest()
