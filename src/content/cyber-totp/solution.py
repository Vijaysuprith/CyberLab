import hashlib
import hmac
import struct


def hotp(key, counter, digits=6):
    """HMAC-based one-time password (RFC 4226)."""
    mac = hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    code = struct.unpack(">I", mac[offset:offset + 4])[0] & 0x7FFFFFFF
    return str(code % (10 ** digits)).zfill(digits)


def totp(key, now, step=30, digits=6):
    """Time-based one-time password (RFC 6238) with T0 = 0."""
    return hotp(key, int(now) // step, digits)


def verify_totp(key, code, now, window=1, step=30, digits=6):
    """True if code matches the time step for now, or up to window steps either side."""
    if not isinstance(code, str) or len(code) != digits or not code.isdigit():
        return False
    current = int(now) // step
    ok = False
    for c in range(current - window, current + window + 1):
        if c < 0:
            continue
        if hmac.compare_digest(hotp(key, c, digits), code):
            ok = True
    return ok
