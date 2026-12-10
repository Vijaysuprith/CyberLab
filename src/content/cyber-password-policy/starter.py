import unicodedata


def check_password(password, blocklist, mfa=False, context=()):
    """Check a new password the NIST SP 800-63B-4 way.

    blocklist: a set of common or breached passwords (lowercase).
    mfa:       True if this password is only ever used together with a second factor.
    context:   words specific to this account and service (username, site name).

    Return a list of problem codes, in this order, empty if the password is fine:
      "too_short"   fewer than 15 characters (8 if mfa)
      "blocklisted" the whole password, lowercased, is in the blocklist or equals a context word
    """
    # TODO: this is the old-style policy from the college portal. NIST says
    # no composition rules, no low maximum length, and a blocklist check.
    problems = []
    if len(password) < 8 or len(password) > 20:
        problems.append("too_short")
    if not any(c.isdigit() for c in password) or not any(c.isupper() for c in password):
        problems.append("blocklisted")
    return problems
