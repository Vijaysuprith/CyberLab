import hashlib
import hmac
import os

ITERATIONS = 100_000


def hash_password(password: str) -> str:
    # TODO: make a random 16-byte salt with os.urandom,
    # derive the key with hashlib.pbkdf2_hmac("sha256", ...),
    # and return "pbkdf2_sha256$<iterations>$<salt hex>$<hash hex>"
    return hashlib.sha256(password.encode()).hexdigest()  # insecure: no salt, one fast round


def verify_password(password: str, stored: str) -> bool:
    # TODO: split the stored string, recompute with the SAME salt
    # and iterations, then compare in constant time
    return hash_password(password) == stored
