import base64
import binascii
import hashlib
import hmac
import json
import re

_B64URL = re.compile(r"[A-Za-z0-9_-]*")


def b64url_decode(part):
    """Decode base64url text without padding (JWTs strip the '=')."""
    if not _B64URL.fullmatch(part) or len(part) % 4 == 1:
        raise ValueError("not base64url")
    try:
        return base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))
    except binascii.Error as e:
        raise ValueError("not base64url") from e


def _json_object(raw):
    try:
        value = json.loads(raw)
    except (UnicodeDecodeError, json.JSONDecodeError) as e:
        raise ValueError("not JSON") from e
    if not isinstance(value, dict):
        raise ValueError("not a JSON object")
    return value


def verify_jwt(token, key, now):
    """Return the claims of a valid HS256 JWT, else raise ValueError."""
    if not isinstance(token, str):
        raise ValueError("token must be a string")
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("a JWS has exactly three parts")
    header_b64, payload_b64, sig_b64 = parts
    header = _json_object(b64url_decode(header_b64))
    # the server decides the algorithm; the token only gets to agree with it
    if header.get("alg") != "HS256":
        raise ValueError("only HS256 is accepted")
    expected = hmac.new(key, f"{header_b64}.{payload_b64}".encode("ascii"), hashlib.sha256).digest()
    if not hmac.compare_digest(b64url_decode(sig_b64), expected):
        raise ValueError("bad signature")
    claims = _json_object(b64url_decode(payload_b64))
    for name in ("exp", "nbf"):
        if name in claims and (isinstance(claims[name], bool) or not isinstance(claims[name], (int, float))):
            raise ValueError(f"{name} must be a number")
    if "exp" in claims and now >= claims["exp"]:
        raise ValueError("token expired")
    if "nbf" in claims and now < claims["nbf"]:
        raise ValueError("token not valid yet")
    return claims
