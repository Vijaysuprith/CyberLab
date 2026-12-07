from urllib.parse import urlsplit

DEFAULT = "/dashboard"
ALLOWED_HOSTS = {"portal.campus.edu", "results.campus.edu"}


def redirect_after_login(next_url):
    """After a student logs in, send them back to ?next=... if it is safe.

    Return next_url when it is a path on this site (like /results/sem5)
    or an https:// URL on one of ALLOWED_HOSTS. Otherwise return DEFAULT.
    """
    if not next_url:
        return DEFAULT
    # TODO: "starts with /" looked safe in code review...
    if next_url.startswith("/"):
        return next_url
    if next_url.startswith("https://portal.campus.edu") or next_url.startswith("https://results.campus.edu"):
        return next_url
    return DEFAULT
