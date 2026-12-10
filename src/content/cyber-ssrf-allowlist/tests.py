_ALLOWED = {"cdn.collegefest.in", "images.unsplash.example"}
_DNS = {
    "cdn.collegefest.in": ["13.235.1.20", "2406:da1a:8e8:e800::10"],
    "images.unsplash.example": ["151.101.2.217"],
    "internal.collegefest.in": ["10.0.3.7"],
}

def _resolve(dns):
    return lambda host: list(dns.get(host, []))

def _ok(url, dns=_DNS, allowed=_ALLOWED):
    return is_safe_url(url, allowed, _resolve(dns))

def t1():
    for url in ("https://cdn.collegefest.in/posters/day1.png", "https://images.unsplash.example/photo.jpg?w=800"):
        assert _ok(url) is True, f"{url} is an allowed host with public addresses, it should be fetched"
__t("Allowed hosts are fetched", t1)

def t2():
    for url in ("http://169.254.169.254/latest/meta-data/", "https://169.254.169.254/latest/meta-data/",
                "https://internal.collegefest.in/admin", "https://evil.example/x.png"):
        assert _ok(url) is False, f"{url} is not on the allow list and must be refused"
__t("Hosts not on the list are refused", t2)

def t3():
    for url in ("https://cdn.collegefest.in@169.254.169.254/latest/meta-data/",
                "https://cdn.collegefest.in.evil.example/x.png",
                "https://cdn.collegefest.in:8443/x.png",
                "http://cdn.collegefest.in/x.png"):
        assert _ok(url) is False, (
            f"{url} starts with an allowed name but the real host, port or scheme is different. "
            "Parse the URL (urllib.parse.urlsplit) and compare the hostname exactly.")
__t("Prefix tricks: userinfo, longer host, other port, http", t3)

def t4():
    dns = dict(_DNS)
    dns["cdn.collegefest.in"] = ["169.254.169.254"]
    assert _ok("https://cdn.collegefest.in/x.png", dns) is False, (
        "the allowed name now resolves to the cloud metadata address (DNS hijack or a stale record). "
        "Check every resolved IP is public.")
    for bad in ("127.0.0.1", "10.1.2.3", "192.168.0.1", "0.0.0.0", "::1", "fd00:ec2::254", "::ffff:127.0.0.1", "100.64.0.1"):
        dns["cdn.collegefest.in"] = ["13.235.1.20", bad]
        assert _ok("https://cdn.collegefest.in/x.png", dns) is False, (
            f"one of the addresses is {bad}, which is not public; refuse if ANY address is internal")
__t("Allowed name pointing at internal addresses", t4, True)

def t5():
    assert _ok("https://CDN.CollegeFest.in./x.png") is True, "host names are case-insensitive and may end with a dot"
    assert _ok("https://cdn.collegefest.in:443/x.png") is True, "an explicit :443 is the same as no port"
    assert _ok("https://cdn.collegefest.in/x.png", {}) is False, "a host that does not resolve cannot be checked; refuse"
__t("Case, trailing dot, explicit 443, no DNS answer", t5, True)

def t6():
    for url in ("https://cdn.collegefest.in:abc/x", "https://cdn.collegefest.in\\@evil.example/", "", "https:///x.png",
                "file:///etc/passwd", "gopher://cdn.collegefest.in/_x", "https://cdn.collegefest.in /x", None):
        assert _ok(url) is False, f"{url!r} is malformed or uses another scheme; refuse without raising"
__t("Malformed URLs and other schemes never raise", t6, True)

def t7():
    def resolve(host):
        return ["13.235.1.20"]
    assert is_safe_url("https://evil.example/", _ALLOWED, resolve) is False, "evil.example is not allowed"
    for i in range(3000):
        assert is_safe_url(f"https://cdn.collegefest.in/p/{i}.png", _ALLOWED, resolve) is True
__t("Thousands of checks stay fast", t7, True)
