import ipaddress
from urllib.parse import urlsplit


def is_safe_url(url, allowed_hosts, resolve):
    """Decide whether the poster-preview service may fetch `url`.

    allowed_hosts: set of host names the service may fetch from, e.g. {"cdn.collegefest.in"}.
    resolve(host): returns the list of IP address strings the host resolves to
                   ([] if it does not resolve).
    Return True only if fetching the URL is safe, else False. Never raise.
    """
    # TODO: a prefix check on the raw string is easy to fool, and it never
    # looks at where the name actually points.
    return any(url.startswith("https://" + host) for host in allowed_hosts)
