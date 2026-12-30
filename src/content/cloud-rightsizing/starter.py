import math


def percentile(values, p):
    """Nearest-rank percentile: the value at rank ceil(p/100 * n) of the sorted values."""
    s = sorted(values)
    return s[min(len(s) - 1, int(p / 100 * len(s)))]     # TODO: check the rank against the definition


def recommend(fleet, sizes, p=95, headroom=0.2, hours=730):
    """Suggest a cheaper (or bigger) size for every server from its CPU history.

    fleet: list of {"name": "fest-api", "size": "gp.xlarge", "cpu": [CPU % samples]};
           a sample may be None when the agent missed a reading
    sizes: list of {"name": "gp.large", "vcpu": 8, "price": 12.0} (price per hour)

    need = current vCPUs * p-th percentile of CPU / 100 * (1 + headroom), with the
    nearest-rank percentile (sorted value at rank ceil(p/100 * n)). Recommend the cheapest
    size with vcpu >= need (ties: fewer vCPUs, then name); if none is big enough, the
    biggest size (ties: cheaper, then name). With no samples, keep the current size.

    Return a list of (name, current_size, recommended_size, monthly_saving), where
    monthly_saving = round((current price - new price) * hours, 2), sorted by saving
    from largest to smallest, ties by name.
    """
    by_name = {s["name"]: s for s in sizes}
    out = []
    for server in fleet:
        cur = by_name[server["size"]]
        # TODO: the mean hides the peaks; use the percentile, headroom and missing data
        avg = sum(server["cpu"]) / len(server["cpu"])
        need = cur["vcpu"] * avg / 100
        best = min((s for s in sizes if s["vcpu"] >= need), key=lambda s: s["price"])
        out.append((server["name"], cur["name"], best["name"],
                    round((cur["price"] - best["price"]) * hours, 2)))
    return out
