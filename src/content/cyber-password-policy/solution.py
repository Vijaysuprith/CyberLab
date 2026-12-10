import unicodedata


def check_password(password, blocklist, mfa=False, context=()):
    pw = unicodedata.normalize("NFC", password)
    problems = []
    minimum = 8 if mfa else 15
    if len(pw) < minimum:  # len() counts Unicode code points
        problems.append("too_short")
    low = pw.lower()
    banned = {w.lower() for w in context if w}
    if low in blocklist or low in banned:
        problems.append("blocklisted")
    return problems
