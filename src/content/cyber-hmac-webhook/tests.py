import hashlib as _hl, hmac as _hm

_GH_SECRET = b"It's a Secret to Everybody"
_GH_BODY = b"Hello, World!"
_GH_SIG = "sha256=757107ea0eb2509fc211221cce984b8a37570b6d7586c22c46f4379c8b043e17"
_KEY = b"whsec_canteen_demo_key_2026"
_BODY = b'{"order":"MESS-4471","amount":12000,"status":"paid"}'
_NOW = 1796000000

def _stamp(t, body=_BODY, key=_KEY):
    return _hm.new(key, f"{t}.".encode() + body, _hl.sha256).hexdigest()

def _safe(fn, *a):
    try:
        return fn(*a)
    except Exception as e:
        return f"raised {type(e).__name__}"

def t1():
    got = verify_github(_GH_SECRET, _GH_BODY, _GH_SIG)
    assert got is True, f"this is GitHub's own documented test signature and must be accepted, got {got!r}"
__t("Accepts GitHub's documented example signature", t1)

def t2():
    got = verify_github(_GH_SECRET, b"Hello, World?", _GH_SIG)
    assert got is False, "the body changed by one character, so the signature must be refused"
    got = verify_github(b"wrong secret", _GH_BODY, _GH_SIG)
    assert got is False, "a signature made with a different secret must be refused"
__t("Refuses a changed body or wrong secret", t2)

def t3():
    hexpart = _GH_SIG[len("sha256="):]
    for bad in (hexpart, "sha1=" + hexpart, "xx" + _GH_SIG, _GH_SIG + "00", "sha256=", ""):
        got = _safe(verify_github, _GH_SECRET, _GH_BODY, bad)
        assert got is False, f"header {bad!r} is not exactly 'sha256=<digest>' and must be refused, got {got!r}"
__t("Header must be exactly sha256=<digest>", t3)

def t4():
    got = _safe(verify_github, _GH_SECRET, _GH_BODY, None)
    assert got is False, f"a request with no signature header must return False, not crash. Got {got!r}"
__t("A missing header returns False", t4, True)

def t5():
    h = f"t={_NOW},v1={_stamp(_NOW)}"
    assert _safe(verify_timestamped, _KEY, _BODY, h, _NOW + 10) is True, "a fresh, correctly signed request must be accepted"
    tampered = _BODY.replace(b"12000", b"1")
    assert _safe(verify_timestamped, _KEY, tampered, h, _NOW + 10) is False, "the amount was changed, so the signature must fail"
__t("Timestamped header: valid and tampered", t5)

def t6():
    h = f"t={_NOW},v1={_stamp(_NOW)}"
    got = _safe(verify_timestamped, _KEY, _BODY, h, _NOW + 301)
    assert got is False, f"a request signed 301 s ago is outside the 300 s tolerance: it could be a replay. Got {got!r}"
    assert _safe(verify_timestamped, _KEY, _BODY, h, _NOW + 300) is True, "exactly 300 s old is still inside the tolerance"
    assert _safe(verify_timestamped, _KEY, _BODY, h, _NOW - 400) is False, "a timestamp far in the future must also be refused"
    moved = f"t={_NOW + 1000},v1={_stamp(_NOW)}"
    assert _safe(verify_timestamped, _KEY, _BODY, moved, _NOW + 1000) is False, (
        "the timestamp is part of the signed text, so changing t breaks the signature")
__t("Old requests are refused (replay protection)", t6, True)

def t7():
    h = f"t={_NOW},v1={'0' * 64},v1={_stamp(_NOW)}"
    assert _safe(verify_timestamped, _KEY, _BODY, h, _NOW) is True, "with two v1 signatures, one valid one is enough"
    for bad in ("", "v1=" + _stamp(_NOW), f"t={_NOW}", f"t=abc,v1={_stamp(_NOW)}", "garbage", None):
        got = _safe(verify_timestamped, _KEY, _BODY, bad, _NOW)
        assert got is False, f"malformed header {bad!r} must return False, got {got!r}"
__t("Several v1 parts and malformed headers", t7, True)
