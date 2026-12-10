import math
from collections import Counter, defaultdict

# Two-label public suffixes: under these, the registered domain has three labels.
MULTI_SUFFIXES = {"co.in", "ac.in", "gov.in", "org.in", "net.in", "co.uk", "ac.uk"}
# Reverse-lookup zones are grouped as a whole.
REVERSE_ZONES = ("in-addr.arpa", "ip6.arpa")


def split_name(qname):
    """Return (subdomain_text, base_domain) for a query name.

    "a1b2.c3d4.t.tunnel.example." -> ("a1b2c3d4t", "tunnel.example")
    "results.vtu.ac.in"           -> ("results", "vtu.ac.in")
    Dots inside the subdomain are removed. This helper is correct; use it.
    """
    name = qname.strip().rstrip(".").lower()
    for zone in REVERSE_ZONES:
        if name.endswith("." + zone):
            return name[: -len(zone) - 1].replace(".", ""), zone
    labels = name.split(".")
    keep = 3 if ".".join(labels[-2:]) in MULTI_SUFFIXES else 2
    return "".join(labels[:-keep]), ".".join(labels[-keep:])


def entropy(s):
    """Shannon entropy of the characters of s, in bits per character."""
    if not s:
        return 0.0
    n = len(s)
    return -sum(c / n * math.log2(c / n) for c in Counter(s).values())


def detect_dns_tunnels(queries, min_unique=30, min_len=24, min_entropy=3.4):
    """queries: list of (client_ip, qname).

    Return a sorted list of (client_ip, base_domain, unique_subdomains) for every
    client/domain pair that looks like a DNS tunnel."""
    seen = defaultdict(int)
    for client, qname in queries:
        sub, base = split_name(qname)
        if len(sub) >= min_len:
            seen[(client, base)] += 1
    # TODO: this counts every long query, so a long but normal name asked 50 times
    # is flagged. A tunnel sends *different* data each time, and that data looks random.
    return sorted((c, b, n) for (c, b), n in seen.items() if n >= min_unique)
