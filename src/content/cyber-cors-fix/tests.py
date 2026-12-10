_ALLOWED = ["https://collegefest.in", "https://*.collegefest.in", "http://localhost:5173"]
_DENY = {"Vary": "Origin"}

def _ok(origin):
    return {"Vary": "Origin", "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Credentials": "true"}

def t1():
    for origin in ("https://collegefest.in", "https://wallet.collegefest.in", "http://localhost:5173"):
        got = cors_headers(origin, _ALLOWED)
        assert got == _ok(origin), f"{origin} is trusted: expected {_ok(origin)}, got {got}"
__t("Trusted origins get credentials", t1)

def t2():
    got = cors_headers("https://evil.example", _ALLOWED)
    assert got == _DENY, (
        "an unknown site must get no Access-Control-Allow-Origin at all (only Vary: Origin), "
        f"otherwise its JavaScript can read the wallet API with the user's cookies. Got {got}")
__t("An unknown site is not trusted", t2)

def t3():
    for origin in ("https://evilcollegefest.in", "https://collegefest.in.evil.example", "https://collegefest.in.evil.example:443"):
        got = cors_headers(origin, _ALLOWED)
        assert got == _DENY, f"{origin} only looks like collegefest.in (suffix/prefix trick); got {got}"
__t("Look-alike domains are refused", t3)

def t4():
    for origin in ("null", None, "", "http://wallet.collegefest.in", "https://wallet.collegefest.in:8443",
                   "https://.collegefest.in", "http://localhost:3000", "https://user@wallet.collegefest.in",
                   "https://wallet.collegefest.in/", "https://wallet.collegefest.in:abc"):
        got = cors_headers(origin, _ALLOWED)
        assert got == _DENY, f"Origin {origin!r} must not be trusted (null origin, wrong scheme or port, malformed). Got {got}"
__t("null, wrong scheme, wrong port and malformed origins", t4, True)

def t5():
    got = cors_headers("https://evil.example", _ALLOWED)
    assert got.get("Vary") == "Origin", "always send Vary: Origin so a CDN does not serve one site's answer to another"
    got = cors_headers("https://a.b.collegefest.in", _ALLOWED)
    assert got == _ok("https://a.b.collegefest.in"), f"deeper subdomains are subdomains too, got {got}"
    assert cors_headers("https://collegefest.in", []) == _DENY, "with an empty list nothing is trusted"
__t("Vary header, nested subdomains, empty list", t5, True)

def t6():
    for i in range(5000):
        o = f"https://team{i}.collegefest.in" if i % 2 else f"https://team{i}.collegefest.in.attacker.example"
        got = cors_headers(o, _ALLOWED)
        assert ("Access-Control-Allow-Origin" in got) == bool(i % 2), f"wrong answer for {o}: {got}"
        assert "*" not in got.values(), "never answer with * when credentials are involved"
__t("5,000 origins checked quickly", t6, True)
