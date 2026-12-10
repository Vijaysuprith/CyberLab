def cors_headers(origin, allowed):
    """Return the CORS response headers for the fest wallet API.

    origin:  the request's Origin header (a string, or None if absent)
    allowed: list of trusted origins, e.g. ["https://collegefest.in", "https://*.collegefest.in"]
             "https://*.collegefest.in" means any subdomain of collegefest.in over https.
    Return a dict of headers. The API uses cookies, so trusted origins get
    Access-Control-Allow-Credentials: true.
    """
    # TODO: this trusts every website on the internet, with cookies.
    if origin:
        return {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "true",
        }
    return {}
