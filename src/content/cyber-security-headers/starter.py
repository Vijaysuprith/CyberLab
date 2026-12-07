def grade_headers(headers):
    """Grade a site from its HTTP response headers.

    headers is a dict {header name: value}. Return
    {"score": int, "grade": str, "issues": sorted list of issue codes}.
    Start at 100 and subtract (see the task for the exact rules):
      hsts 20, csp 25, csp-unsafe-inline 10, clickjacking 20,
      nosniff 5, referrer 5, x-powered-by 5
    Grade: A >= 90, B >= 70, C >= 50, D >= 30, else F.
    """
    issues = []
    # TODO: header names are case-insensitive, and the values matter too
    if "Strict-Transport-Security" not in headers:
        issues.append("hsts")
    if "Content-Security-Policy" not in headers:
        issues.append("csp")
    if "X-Frame-Options" not in headers:
        issues.append("clickjacking")
    if "X-Content-Type-Options" not in headers:
        issues.append("nosniff")
    if "Referrer-Policy" not in headers:
        issues.append("referrer")
    cost = {"hsts": 20, "csp": 25, "csp-unsafe-inline": 10, "clickjacking": 20,
            "nosniff": 5, "referrer": 5, "x-powered-by": 5}
    score = max(0, 100 - sum(cost[i] for i in issues))
    grade = "A" if score >= 90 else "B" if score >= 70 else "C" if score >= 50 else "D" if score >= 30 else "F"
    return {"score": score, "grade": grade, "issues": sorted(issues)}
