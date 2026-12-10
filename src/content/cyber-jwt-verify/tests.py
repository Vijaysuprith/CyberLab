import base64 as _b, hashlib as _hl, hmac as _hm, json as _js

_KEY = b"fest-portal-signing-key-2026-keep-me-secret"
_NOW = 1796000000

def _enc(obj):
    raw = obj if isinstance(obj, bytes) else _js.dumps(obj, separators=(",", ":")).encode()
    return _b.urlsafe_b64encode(raw).rstrip(b"=").decode()

def _sign(claims, key=_KEY, header=None, alg="HS256"):
    h = _enc(header if header is not None else {"alg": alg, "typ": "JWT"})
    p = _enc(claims)
    digest = {"HS256": _hl.sha256, "HS512": _hl.sha512}.get(alg, _hl.sha256)
    s = _enc(_hm.new(key, f"{h}.{p}".encode(), digest).digest())
    return f"{h}.{p}.{s}"

_CLAIMS = {"sub": "s101", "name": "Asha", "role": "volunteer", "exp": _NOW + 3600}

def _rejects(token, now=_NOW, key=_KEY):
    try:
        got = verify_jwt(token, key, now)
    except ValueError:
        return True
    return got

def t1():
    got = verify_jwt(_sign(_CLAIMS), _KEY, _NOW)
    assert got == _CLAIMS, f"a correctly signed, unexpired HS256 token should return its claims, got {got}"
__t("A valid HS256 token returns its claims", t1)

def t2():
    h = _enc({"alg": "none", "typ": "JWT"})
    p = _enc(dict(_CLAIMS, role="admin"))
    for token in (f"{h}.{p}.", f"{_enc({'alg': 'None'})}.{p}.", f"{_enc({'alg': 'NONE'})}.{p}."):
        got = _rejects(token)
        assert got is True, (
            "an unsigned token with alg none (any capitalisation) must raise ValueError; anyone can write one. "
            f"Got {got}")
__t("Refuses alg: none", t2)

def t3():
    good = _sign(_CLAIMS)
    h, p, s = good.split(".")
    forged = f"{h}.{_enc(dict(_CLAIMS, role='admin'))}.{s}"
    assert _rejects(forged) is True, "the payload was changed to role=admin but the signature was not; must raise"
    assert _rejects(_sign(_CLAIMS, key=b"guessed-key")) is True, "signed with the wrong key; must raise"
__t("Refuses a changed payload or the wrong key", t3)

def t4():
    assert _rejects(_sign(_CLAIMS), now=_NOW + 3600) is True, "exp is the first second the token is invalid (now >= exp)"
    assert _rejects(_sign(_CLAIMS), now=_NOW + 99999) is True, "a long-expired token must raise"
    early = dict(_CLAIMS, nbf=_NOW + 60)
    assert _rejects(_sign(early)) is True, "nbf is in the future; the token is not valid yet"
    assert verify_jwt(_sign(early), _KEY, _NOW + 60)["sub"] == "s101", "at now == nbf the token is valid"
__t("Checks exp and nbf", t4, True)

def t5():
    assert _rejects(_sign(_CLAIMS, alg="HS512")) is True, (
        "HS512 is a real algorithm, but this server only accepts HS256. Decide the algorithm on the server.")
    pem = b"-----BEGIN PUBLIC KEY-----\nMIIBIjANBgkqh...\n-----END PUBLIC KEY-----\n"
    assert _rejects(_sign(_CLAIMS, key=pem, header={"alg": "RS256"}), key=pem) is True, (
        "a token claiming RS256 must not be checked with HMAC at all (key-confusion attack)")
__t("Only HS256 is accepted", t5, True)

def t6():
    good = _sign(_CLAIMS)
    h, p, s = good.split(".")
    bad = [good + ".extra", f"{h}.{p}", "", "....", f"{h}.{p}.", f"{h}.{p}.{s}==",
           f"{_enc(b'not json')}.{p}.{s}", f"{_enc([1, 2])}.{p}.{s}", f"{h}.{p}.{s[:-2]}", f"{h}.{p}.!!{s}"]
    for token in bad:
        got = _rejects(token)
        assert got is True, f"malformed token {token[:40]!r}... must raise ValueError (not crash), got {got}"
    no_exp = {"sub": "s101"}
    assert verify_jwt(_sign(no_exp), _KEY, _NOW) == no_exp, "exp is optional; a token without it is valid"
__t("Malformed tokens raise ValueError", t6, True)

def t7():
    tokens = [_sign({"sub": f"s{i}", "exp": _NOW + i}) for i in range(1, 1501)]
    ok = sum(1 for t in tokens if isinstance(_rejects(t, now=_NOW + 750), dict))
    assert ok == 750, f"tokens with exp > now are valid: expected 750 of 1500, got {ok}"
__t("1,500 tokens with mixed expiry", t7, True)
