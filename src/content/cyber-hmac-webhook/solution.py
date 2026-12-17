import hashlib
import hmac


def sign_body(secret, body):
    """The header value GitHub would send: "sha256=" + HMAC-SHA256 hex digest."""
    return "sha256=" + hmac.new(secret, body, hashlib.sha256).hexdigest()


def verify_github(secret, body, header):
    """Check an X-Hub-Signature-256 header against the raw body."""
    if not isinstance(header, str) or not header.startswith("sha256="):
        return False
    expected = sign_body(secret, body)
    return hmac.compare_digest(expected.encode(), header.encode())


def verify_timestamped(secret, body, header, now, tolerance=300):
    """Check a "t=<unix>,v1=<hex>" header where the signed text is f"{t}." + body."""
    if not isinstance(header, str):
        return False
    t = None
    sigs = []
    for part in header.split(","):
        key, sep, value = part.strip().partition("=")
        if not sep:
            continue
        if key == "t":
            t = value
        elif key == "v1":
            sigs.append(value)
    if t is None or not t.isdigit() or not sigs:
        return False
    if abs(now - int(t)) > tolerance:
        return False
    expected = hmac.new(secret, t.encode() + b"." + body, hashlib.sha256).hexdigest()
    ok = False
    for s in sigs:
        if hmac.compare_digest(expected.encode(), s.encode()):
            ok = True
    return ok
