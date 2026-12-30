import math


def percentile(values, p):
    """Nearest-rank percentile: the value at rank ceil(p/100 * n) in sorted order."""
    s = sorted(values)
    rank = max(1, math.ceil(round(p / 100 * len(s), 9)))
    return s[rank - 1]


def recommend(fleet, sizes, p=95, headroom=0.2, hours=730):
    by_name = {s["name"]: s for s in sizes}
    biggest = min(sizes, key=lambda s: (-s["vcpu"], s["price"], s["name"]))
    out = []
    for server in fleet:
        cur = by_name[server["size"]]
        samples = [x for x in server["cpu"] if x is not None]
        if not samples:
            out.append((server["name"], cur["name"], cur["name"], 0.0))   # no data: change nothing
            continue
        need = cur["vcpu"] * percentile(samples, p) / 100 * (1 + headroom)
        fits = [s for s in sizes if s["vcpu"] >= need - 1e-9]
        best = min(fits, key=lambda s: (s["price"], s["vcpu"], s["name"])) if fits else biggest
        saving = round((cur["price"] - best["price"]) * hours, 2)
        out.append((server["name"], cur["name"], best["name"], saving))
    out.sort(key=lambda r: (-r[3], r[0]))
    return out
