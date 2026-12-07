from urllib.parse import urlsplit

DEFAULT = "/dashboard"
ALLOWED_HOSTS = {"portal.campus.edu", "results.campus.edu"}


def redirect_after_login(next_url):
    """Return next_url if it is a local path or https URL on an allowed host, else DEFAULT."""
    if not next_url or not isinstance(next_url, str):
        return DEFAULT
    # Browsers drop tabs/newlines from URLs and treat \ like /, so refuse them outright.
    if "\\" in next_url or any(ord(c) < 0x21 or ord(c) == 0x7F for c in next_url):
        return DEFAULT
    if next_url.startswith("/"):
        return DEFAULT if next_url.startswith("//") else next_url
    try:
        parts = urlsplit(next_url)
        port = parts.port
    except ValueError:
        return DEFAULT
    if (
        parts.scheme == "https"
        and parts.hostname in ALLOWED_HOSTS
        and parts.username is None
        and parts.password is None
        and port in (None, 443)
    ):
        return next_url
    return DEFAULT
