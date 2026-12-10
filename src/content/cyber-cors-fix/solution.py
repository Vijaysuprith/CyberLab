from urllib.parse import urlsplit


def _matches(origin, entry):
    if "://*." not in entry:
        return origin == entry.lower()
    scheme, base = entry.lower().split("://*.", 1)
    try:
        parts = urlsplit(origin)
        port = parts.port
    except ValueError:
        return False
    host = parts.hostname or ""
    return (
        parts.scheme == scheme
        and port is None
        and parts.username is None
        and parts.path == "" and not parts.query and not parts.fragment
        and origin == f"{scheme}://{host}"
        and host.endswith("." + base)
        and len(host) > len(base) + 1
    )


def cors_headers(origin, allowed):
    """Return CORS headers that trust only the listed origins."""
    headers = {"Vary": "Origin"}  # the answer depends on Origin, so caches must key on it
    if not isinstance(origin, str) or origin == "null":
        return headers
    if any(_matches(origin, entry) for entry in allowed):
        headers["Access-Control-Allow-Origin"] = origin
        headers["Access-Control-Allow-Credentials"] = "true"
    return headers
