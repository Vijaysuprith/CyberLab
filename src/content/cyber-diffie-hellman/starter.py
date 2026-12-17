import hashlib


def public_key(g, p, private):
    """Your public key: A = g^a mod p (a is your private number).
    Use pow(g, a, p): g ** a is far too slow for real-sized numbers."""
    return pow(g, private, p)


def shared_secret(their_public, private, p):
    """The shared secret: s = B^a mod p, where B is the other side's public key.

    Before using B, check it: it must be an int with 1 < B < p - 1.
    B = 0, 1 or p - 1 (or anything outside the range) would force the
    secret to a value an attacker can guess, so raise ValueError.
    """
    # TODO: B is used without any check.
    return pow(their_public, private, p)


def derive_key(shared, p):
    """Turn the shared number into a 256-bit key, as a hex string.

    Write shared as big-endian bytes, always (p.bit_length() + 7) // 8
    bytes long (pad with zero bytes at the front), then return the
    SHA-256 hex digest of those bytes.
    """
    # TODO: str(shared) is text, not the fixed-length bytes described above.
    return hashlib.sha256(str(shared).encode()).hexdigest()
