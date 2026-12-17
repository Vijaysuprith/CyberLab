import hashlib
import hmac
import struct


def hotp(key, counter, digits=6):
    """HMAC-based one-time password (RFC 4226).

    key:     the shared secret, bytes
    counter: a whole number, packed as 8 bytes big-endian before hashing
    digits:  how many digits the code has (6 or 8)
    Steps: HMAC-SHA1(key, counter) -> dynamic truncation (the low 4 bits of
    the last byte give an offset; read 4 bytes there, drop the top bit) ->
    take the number modulo 10**digits. Return the code as a string.
    """
    mac = hmac.new(key, struct.pack(">Q", counter), hashlib.sha1).digest()
    offset = mac[-1] & 0x0F
    code = struct.unpack(">I", mac[offset:offset + 4])[0] & 0x7FFFFFFF
    # TODO: what happens when the code starts with 0?
    return str(code % (10 ** digits))


def totp(key, now, step=30, digits=6):
    """Time-based one-time password (RFC 6238).

    now is Unix time in seconds. The counter is the number of whole
    steps (30 s by default) since the Unix epoch.
    """
    return hotp(key, int(now) // step, digits)


def verify_totp(key, code, now, window=1, step=30, digits=6):
    """Return True if code is right for now, or for up to `window` steps
    before or after (phone clocks drift). Compare in constant time.
    Codes of the wrong length or with non-digits are simply wrong.
    """
    # TODO: only the current step is checked, and == leaks timing.
    return totp(key, now, step, digits) == code
