def __check(header, want, **kw):
    got = harden_cookie(header, **kw)
    assert got == want, f"harden_cookie({header!r}{', ' + str(kw) if kw else ''})\nexpected {want!r}\ngot      {got!r}"

def t1():
    __check("sid=9f2c1ab7", "sid=9f2c1ab7; Secure; HttpOnly; SameSite=Lax")
__t("Adds all three flags to a bare cookie", t1)

def t2():
    __check("sid=abc; Path=/; Max-Age=3600", "sid=abc; Path=/; Max-Age=3600; Secure; HttpOnly; SameSite=Lax")
__t("Keeps Path and Max-Age in order", t2)

def t3():
    __check("sid=abc; secure; Path=/; HTTPONLY", "sid=abc; Path=/; Secure; HttpOnly; SameSite=Lax")
__t("No duplicates when flags are already there (any case)", t3)

def t4():
    __check("sid=abc; SameSite=Strict; Path=/", "sid=abc; Path=/; Secure; HttpOnly; SameSite=Strict")
    __check("sid=abc; samesite=strict", "sid=abc; Secure; HttpOnly; SameSite=Strict")
__t("Keeps the stricter SameSite=Strict", t4, True)

def t5():
    __check("widget=1; Path=/; SameSite=Lax", "widget=1; Path=/; Secure; HttpOnly; SameSite=None", cross_site=True)
    __check("sid=abc; SameSite=None", "sid=abc; Secure; HttpOnly; SameSite=None", cross_site=True)
__t("Cross-site cookies get SameSite=None with Secure", t5, True)

def t6():
    __check("sid=abc; SameSite=None; Secure", "sid=abc; Secure; HttpOnly; SameSite=Lax")
__t("SameSite=None is tightened to Lax when not cross-site", t6, True)

def t7():
    __check("sid=abc; Expires=Wed, 21 Oct 2026 07:28:00 GMT; Domain=campus.edu",
            "sid=abc; Expires=Wed, 21 Oct 2026 07:28:00 GMT; Domain=campus.edu; Secure; HttpOnly; SameSite=Lax")
    __check("token=a=b==", "token=a=b==; Secure; HttpOnly; SameSite=Lax")
__t("Commas in Expires and = in the value survive", t7, True)

def t8():
    __check("sid=1;Path=/ ;  HttpOnly;", "sid=1; Path=/; Secure; HttpOnly; SameSite=Lax")
__t("Messy spacing and a trailing semicolon", t8, True)
