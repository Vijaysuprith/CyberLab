import math
from collections import Counter, defaultdict

MULTI_SUFFIXES = {"co.in", "ac.in", "gov.in", "org.in", "net.in", "co.uk", "ac.uk"}
REVERSE_ZONES = ("in-addr.arpa", "ip6.arpa")


def split_name(qname):
    """Return (subdomain_text, base_domain) for a query name."""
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
    """Return a sorted list of (client_ip, base_domain, unique_subdomains)."""
    subs = defaultdict(set)
    for client, qname in queries:
        sub, base = split_name(qname)
        if sub:
            subs[(client, base)].add(sub)
    found = []
    for (client, base), names in subs.items():
        if len(names) < min_unique:
            continue
        avg_len = sum(len(s) for s in names) / len(names)
        avg_ent = sum(entropy(s) for s in names) / len(names)
        if avg_len >= min_len and avg_ent >= min_entropy:
            found.append((client, base, len(names)))
    return sorted(found)
