def harden_cookie(header, cross_site=False):
    """Return a hardened copy of a Set-Cookie header value."""
    parts = [p.strip() for p in header.split(";")]
    pair, attrs = parts[0], [p for p in parts[1:] if p]
    keep = []
    old_samesite = None
    for a in attrs:
        key = a.split("=", 1)[0].strip().lower()
        if key in ("secure", "httponly"):
            continue
        if key == "samesite":
            old_samesite = a.split("=", 1)[1].strip().lower() if "=" in a else ""
            continue
        keep.append(a)
    if cross_site:
        mode = "None"
    elif old_samesite == "strict":
        mode = "Strict"
    else:
        mode = "Lax"
    return "; ".join([pair] + keep + ["Secure", "HttpOnly", f"SameSite={mode}"])
