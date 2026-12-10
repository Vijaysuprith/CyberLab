import ipaddress
import re

_LABEL = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?")


def _valid_host(host):
    try:
        ipaddress.ip_address(host)
        return True
    except ValueError:
        pass
    name = host[:-1] if host.endswith(".") else host
    if not name or len(name) > 253:
        return False
    return all(_LABEL.fullmatch(label) for label in name.lower().split("."))


def ping_command(host, count="4"):
    """Return ["ping", "-c", N, host] for subprocess.run without a shell, or raise ValueError."""
    if not isinstance(host, str) or not _valid_host(host):
        raise ValueError("not a host name or IP address")
    text = str(count)
    if not text.isascii() or not text.isdigit() or not 1 <= int(text) <= 10:
        raise ValueError("count must be a whole number from 1 to 10")
    return ["ping", "-c", str(int(text)), host]
