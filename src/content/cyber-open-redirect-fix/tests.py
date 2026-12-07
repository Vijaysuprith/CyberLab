def __is_default(u):
    return redirect_after_login(u) == "/dashboard"

def t1():
    for u in ["/results/sem5", "/fees?term=odd", "/"]:
        got = redirect_after_login(u)
        assert got == u, f"a local path {u!r} must be kept, got {got!r}"
    assert __is_default("") and __is_default(None), "no next means /dashboard"
__t("Local paths are kept, empty goes to /dashboard", t1)

def t2():
    for u in ["https://evil.example/login", "http://evil.example", "javascript:alert(document.cookie)"]:
        assert __is_default(u), f"{u!r} is not on our site and must go to /dashboard, got {redirect_after_login(u)!r}"
__t("Other sites and javascript: are refused", t2)

def t3():
    got = redirect_after_login("//evil.example/login")
    assert got == "/dashboard", (
        f"//evil.example is a protocol-relative URL: the browser keeps https: and goes to evil.example. got {got!r}")
__t("Blocks protocol-relative //evil.example", t3)

def t4():
    got = redirect_after_login("https://portal.campus.edu/attendance")
    assert got == "https://portal.campus.edu/attendance", f"an https URL on an allowed host is fine, got {got!r}"
    got = redirect_after_login("https://results.campus.edu:443/sem5")
    assert got == "https://results.campus.edu:443/sem5", f"the default port 443 is fine, got {got!r}"
__t("Allowed hosts still work", t4, True)

def t5():
    for u in ["https://portal.campus.edu.evil.example/", "https://portal.campus.edu@evil.example/",
              "https://evil.example/?https://portal.campus.edu", "http://portal.campus.edu/x",
              "https://portal.campus.edu:8443/"]:
        assert __is_default(u), f"{u!r} looks like ours but is not (prefix match, userinfo or wrong scheme/port), got {redirect_after_login(u)!r}"
__t("Look-alike hosts, userinfo and http are refused", t5, True)

def t6():
    for u in ["/\\evil.example", "\\\\evil.example", "/\t/evil.example", "/\n/evil.example", " //evil.example"]:
        assert __is_default(u), (
            f"{u!r}: browsers treat \\ like / and strip tabs/newlines, so this becomes //evil.example. got {redirect_after_login(u)!r}")
__t("Backslash and whitespace tricks are refused", t6, True)

def t7():
    assert __is_default("https://portal.campus.edu:99999/"), "an invalid port must not crash; send to /dashboard"
    long_ok = "/notes/" + "a" * 5000
    assert redirect_after_login(long_ok) == long_ok, "long local paths are fine"
__t("Bad ports and long paths", t7, True)
