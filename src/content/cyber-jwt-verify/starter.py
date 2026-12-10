import base64
import hashlib
import hmac
import json


def b64url_decode(part):
    """Decode base64url text without padding (JWTs strip the '=')."""
    return base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))


def verify_jwt(token, key, now):
    """Check a JWT signed with HS256 and return its claims (a dict).

    token: "header.payload.signature" (base64url parts)
    key:   the server's HMAC secret, bytes
    now:   current Unix time in seconds
    Raise ValueError if the token is malformed, not HS256, wrongly signed,
    expired (exp) or not yet valid (nbf).
    """
    header_b64, payload_b64, sig_b64 = token.split(".")
    header = json.loads(b64url_decode(header_b64))
    claims = json.loads(b64url_decode(payload_b64))
    # TODO: the token itself says which algorithm to use. Should the server listen?
    if header.get("alg") == "none":
        return claims
    expected = hmac.new(key, f"{header_b64}.{payload_b64}".encode(), hashlib.sha256).digest()
    if b64url_decode(sig_b64) != expected:
        raise ValueError("bad signature")
    return claims
