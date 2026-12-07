def harden_cookie(header, cross_site=False):
    """Return a hardened copy of a Set-Cookie header value.

    Keep name=value and every other attribute (Path, Domain, Max-Age, Expires...)
    in their original order, then end with: Secure; HttpOnly; SameSite=<mode>
    where mode is None if cross_site, otherwise Strict if the header already
    said Strict, otherwise Lax.
    """
    # TODO: this adds duplicates and ignores cross_site
    return header + "; Secure; HttpOnly; SameSite=Lax"
