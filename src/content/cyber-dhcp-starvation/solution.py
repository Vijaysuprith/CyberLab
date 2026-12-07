from collections import defaultdict


def _norm_mac(mac):
    return mac.strip().lower().replace("-", ":")


def find_starvation(events, threshold=20, window=60):
    """Return a sorted list of switch ports where at least `threshold` distinct
    client MACs sent DHCPDISCOVER inside one `window`-second bucket."""
    seen = defaultdict(set)  # (port, bucket) -> set of MACs
    flagged = set()
    for t, port, msg, mac in events:
        if msg.upper() != "DHCPDISCOVER":
            continue
        key = (port, int(t // window))
        seen[key].add(_norm_mac(mac))
        if len(seen[key]) >= threshold:
            flagged.add(port)
    return sorted(flagged)
