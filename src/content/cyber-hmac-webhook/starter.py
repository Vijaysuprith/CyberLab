import hashlib
import hmac


def sign_body(secret, body):
    """The header value GitHub would send: "sha256=" + HMAC-SHA256 hex digest.
    secret and body are bytes. This helper is already correct."""
    return "sha256=" + hmac.new(secret, body, hashlib.sha256).hexdigest()


def verify_github(secret, body, header):
    """Return True only if header (the X-Hub-Signature-256 value) is a valid
    signature of the raw request body made with secret.

    The header must look like "sha256=<64 lowercase hex characters>".
    Anything missing, malformed or wrong returns False (never raise).
    Compare with hmac.compare_digest, not ==.
    """
    # TODO: this trusts any header that merely contains the right digest,
    # crashes on None and compares with ==.
    digest = hmac.new(secret, body, hashlib.sha256).hexdigest()
    return digest in header


def verify_timestamped(secret, body, header, now, tolerance=300):
    """Payment-style webhook check. header looks like
    "t=1796000000,v1=<hex>" (there may be several v1= parts during a key
    change; any one matching is enough). The signed text is the timestamp,
    a dot, then the raw body: f"{t}.".encode() + body. Refuse it if the
    timestamp is more than `tolerance` seconds away from now.
    """
    parts = dict(p.split("=", 1) for p in header.split(","))
    expected = hmac.new(secret, parts["t"].encode() + b"." + body, hashlib.sha256).hexdigest()
    # TODO: an old, captured request can be replayed forever.
    return parts["v1"] == expected
