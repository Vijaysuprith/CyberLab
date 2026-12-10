def real_host(url):
    """Return the host an HTTP client would actually connect to, in lowercase.

    url looks like scheme://[userinfo@]host[:port][/path][?query][#fragment]
    """
    # TODO: this keeps the userinfo and the port, and gets fooled by them.
    rest = url.split("//", 1)[1]
    return rest.split("/")[0].lower()


def bypass(trusted, evil):
    """Return a URL that passes the naive check url.startswith("https://" + trusted)
    but whose real host is evil."""
    # TODO: this points at evil, but the naive check rejects it.
    return f"https://{evil}/?from={trusted}"
