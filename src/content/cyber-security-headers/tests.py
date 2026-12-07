def __good():
    return {
        "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
        "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Content-Type": "text/html; charset=utf-8",
    }

def __want(got, score, grade, issues):
    assert got == {"score": score, "grade": grade, "issues": issues}, (
        f"expected score {score}, grade {grade}, issues {issues}\ngot {got}")

def t1():
    __want(grade_headers(__good()), 100, "A", [])
__t("A well-configured site gets 100 and A", t1)

def t2():
    __want(grade_headers({"Content-Type": "text/html"}), 25, "F",
           ["clickjacking", "csp", "hsts", "nosniff", "referrer"])
__t("A site with no security headers gets F", t2)

def t3():
    lower = {k.lower(): v for k, v in __good().items()}
    __want(grade_headers(lower), 100, "A", [])
    upper = {k.upper(): v for k, v in __good().items()}
    __want(grade_headers(upper), 100, "A", [])
__t("Header names are case-insensitive", t3)

def t4():
    h = __good(); h["Strict-Transport-Security"] = "max-age=86400"
    __want(grade_headers(h), 80, "B", ["hsts"])
    h["Strict-Transport-Security"] = 'max-age="31536000"; includeSubDomains'
    __want(grade_headers(h), 100, "A", [])
__t("HSTS needs max-age of at least one year", t4, True)

def t5():
    h = __good(); del h["X-Frame-Options"]
    __want(grade_headers(h), 100, "A", [])
    h["Content-Security-Policy"] = "default-src 'self'"
    __want(grade_headers(h), 80, "B", ["clickjacking"])
    h["X-Frame-Options"] = "ALLOW-FROM https://evil.example"
    __want(grade_headers(h), 80, "B", ["clickjacking"])
    h["X-Frame-Options"] = "sameorigin"
    __want(grade_headers(h), 100, "A", [])
__t("Clickjacking: X-Frame-Options or frame-ancestors", t5, True)

def t6():
    h = __good(); h["Content-Security-Policy"] = "script-src 'self' 'unsafe-inline'; frame-ancestors 'self'"
    __want(grade_headers(h), 90, "A", ["csp-unsafe-inline"])
__t("CSP with 'unsafe-inline' loses points", t6, True)

def t7():
    h = __good()
    h["X-Content-Type-Options"] = "sniff-please"
    h["Referrer-Policy"] = "unsafe-url"
    h["X-Powered-By"] = "PHP/7.2.1"
    __want(grade_headers(h), 85, "B", ["nosniff", "referrer", "x-powered-by"])
__t("Bad values count as missing; X-Powered-By leaks", t7, True)

def t8():
    h = {"X-Powered-By": "Express", "Content-Security-Policy": "script-src * 'unsafe-inline'", "X-Frame-Options": "ALLOWALL"}
    __want(grade_headers(h), 35, "D", ["clickjacking", "csp-unsafe-inline", "hsts", "nosniff", "referrer", "x-powered-by"])
__t("Several problems add up", t8, True)
