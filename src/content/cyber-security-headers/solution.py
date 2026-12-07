import re

COST = {"hsts": 20, "csp": 25, "csp-unsafe-inline": 10, "clickjacking": 20,
        "nosniff": 5, "referrer": 5, "x-powered-by": 5}
YEAR = 31536000


def grade_headers(headers):
    """Grade a site from its HTTP response headers."""
    h = {k.strip().lower(): str(v).strip() for k, v in headers.items()}
    issues = []

    m = re.search(r'max-age\s*=\s*"?(\d+)"?', h.get("strict-transport-security", ""), re.I)
    if not m or int(m.group(1)) < YEAR:
        issues.append("hsts")

    csp = h.get("content-security-policy", "")
    if not csp:
        issues.append("csp")
    elif "'unsafe-inline'" in csp.lower():
        issues.append("csp-unsafe-inline")

    xfo = h.get("x-frame-options", "").upper()
    if xfo not in ("DENY", "SAMEORIGIN") and "frame-ancestors" not in csp.lower():
        issues.append("clickjacking")

    if h.get("x-content-type-options", "").lower() != "nosniff":
        issues.append("nosniff")

    rp = h.get("referrer-policy", "").lower()
    if not rp or rp == "unsafe-url":
        issues.append("referrer")

    if "x-powered-by" in h:
        issues.append("x-powered-by")

    score = 100 - sum(COST[i] for i in issues)
    grade = "A" if score >= 90 else "B" if score >= 70 else "C" if score >= 50 else "D" if score >= 30 else "F"
    return {"score": score, "grade": grade, "issues": sorted(issues)}
