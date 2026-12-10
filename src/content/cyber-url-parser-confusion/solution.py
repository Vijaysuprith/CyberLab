def real_host(url):
    """Return the host an HTTP client would actually connect to, in lowercase."""
    rest = url.split("://", 1)[1] if "://" in url else url
    # the authority ends at the first /, ? or #
    end = len(rest)
    for ch in "/?#":
        i = rest.find(ch)
        if i != -1 and i < end:
            end = i
    authority = rest[:end]
    # everything up to the last @ is userinfo, not the host
    hostport = authority.rpartition("@")[2]
    if hostport.startswith("["):  # IPv6 literal like [::1]:8080
        return hostport[1:hostport.index("]")].lower()
    return hostport.partition(":")[0].lower()


def bypass(trusted, evil):
    """The trusted name becomes userinfo; the host after @ is evil."""
    return f"https://{trusted}@{evil}/"
