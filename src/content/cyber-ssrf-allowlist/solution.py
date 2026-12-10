import ipaddress
from urllib.parse import urlsplit


def _public(ip_text):
    try:
        ip = ipaddress.ip_address(ip_text)
    except ValueError:
        return False
    if ip.version == 6 and ip.ipv4_mapped is not None:
        ip = ip.ipv4_mapped  # ::ffff:127.0.0.1 is really 127.0.0.1
    return ip.is_global and not ip.is_multicast


def is_safe_url(url, allowed_hosts, resolve):
    """Return True only if `url` is https, on an allowed host and port, and every
    address the host resolves to is a public one."""
    try:
        if not isinstance(url, str) or "\\" in url or any(ord(c) < 33 for c in url):
            return False
        parts = urlsplit(url)
        if parts.scheme != "https":
            return False
        if parts.username is not None or parts.password is not None:
            return False
        host = (parts.hostname or "").rstrip(".")
        if host not in {h.lower().rstrip(".") for h in allowed_hosts}:
            return False
        if parts.port not in (None, 443):
            return False
        ips = resolve(host)
    except Exception:
        return False
    return bool(ips) and all(_public(ip) for ip in ips)
